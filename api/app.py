# Importamos la función que permite conectar con MySQL.
from database import conectar_mysql

# Permite identificar errores específicos de MySQL.
from mysql.connector import IntegrityError, Error

#Importamos Flask para crear la aplicación web
# request nos permite leer los datos que envía el cliente.
# jsonify convierte diccionarios/listas de Python en JSON.
# session nos permite recordar qué usuario ha iniciado sesión.
from flask import Flask, request, jsonify, session

# generate_password_hash transforma una contraseña en un hash seguro.
# check_password_hash permite comprobar si una contraseña coincide con ese hash.
from werkzeug.security import generate_password_hash, check_password_hash

# Lo usamos para guardar la fecha y hora de creación/modificación de los tickets.
from datetime import datetime, timezone

# Creamos la aplicación con Flask
app = Flask(
    __name__,
    static_folder="../frontend",
    static_url_path=""
)


# Flask necesita una clave para firmar las cookies de sesión.
# DE MOMENTO es temporal


# Clave temporal para las sesiones.
# Más adelante se moverá a una variable de entorno.
app.secret_key = "dev-secret-key"



# -------------------------------------------------------------------
# DATOS TEMPORALES
# -------------------------------------------------------------------

# Todavía no estamos usando MYSQL.
# Por eso guardamos los usuarios temporalmente en un diccionario.

#Ejemplo:

# usuarios = {
#     "victor": "hash_de_la_contraseña"
# }

usuarios = {}

# Los tickets también se guardan temporalmente en memoria.

# Cada ticket será un diccionario dentro de esta lista.

# Ejemplo:
#
# tickets = [
#     {
#         "id": 1,
#         "owner": "victor",
#         "title": "Problema VPN",
#         ...
#     }
# ]
tickets = []


# Simulamos un ID autoincremental de base de datos.
#
# Primer ticket  -> ID 1
# Segundo ticket -> ID 2
# Tercer ticket  -> ID 3

siguiente_ticket_id = 1



# Ruta principal de la aplicación.
# Al entrar en http://127.0.0.1:8080/
# Flask mostrará directamente el login.
@app.get("/")
def inicio():
    return app.send_static_file("login.html")

# -------------------------------------------------------------------
# HEALTH CHECK
# -------------------------------------------------------------------
# Esta ruta sirve simplemente para comprobar que la API está funcionando.
#
# Si hacemos:
#
# GET /api/health
#
# Flask ejecuta esta función.

@app.get("/api/health")
def health():

    # Devolvemos JSON y código HTTP 200.
    return jsonify({
        "status": "ok",
        "app": "NoVa"
    }), 200


# -------------------------------------------------------------------
# REGISTRO DE USUARIOS
# -------------------------------------------------------------------
#Esta función se ejecuta cuando recibimos:
#
# POST /api/register

@app.post("/api/register")
def register():

    # Intentamos leer el JSON recibido.
    #
    # Ejemplo esperado:
    #
    # {
    #     "username": "victor",
    #     "password": "Clave-1234"
    # }
    #
    # Si no llega JSON válido, usamos {}.
    datos = request.get_json(silent=True) or {}

    # Sacamos los dos valores del JSON
    username = datos.get("username")
    password = datos.get("password")

    # Comprobamos que el usuario y la contraseña sean cadenas de texto.
    if not isinstance(username, str) or not isinstance(password, str):
        return jsonify({
            "error": "el usuario y la contraseña deben ser texto"
        }), 400

    # Eliminamos espacios al principio y al final del nombre.
    username = username.strip()

    # Comprobamos que no estén vacíos.
    if not username or not password:
        return jsonify({
            "error": "el usuario y la contraseña son obligatorios"
        }), 400

    # La columna nombre_usuario de MySQL permite 50 caracteres.
    if len(username) > 50:
        return jsonify({
            "error": "el usuario no puede superar los 50 caracteres"
        }), 400

    # ----------------------------------------------------
    # REGISTRO DE USUARIOS EN MYSQL
    # ----------------------------------------------------

    # Generamos un hash seguro de la contraseña.
    # Nunca almacenamos la contraseña original.
    password_hash = generate_password_hash(password)

    conexion = None
    cursor = None

    try:
        # Abrimos la conexión con la base de datos nova.
        conexion = conectar_mysql()

        # El cursor permite ejecutar instrucciones SQL.
        cursor = conexion.cursor()

        # Insertamos el nuevo usuario en MySQL.
        # Los valores se pasan mediante parámetros (%s)
        # para evitar inyecciones SQL.
        consulta = """
            INSERT INTO usuario
                (nombre_usuario, password_hash)
            VALUES (%s, %s)
        """

        cursor.execute(consulta, (username, password_hash))

        # Confirmamos la inserción para guardar los datos.
        conexion.commit()

        # Devolvemos el mismo formato que antes.
        return jsonify({
            "username": username
        }), 201

    except IntegrityError:
        # La columna nombre_usuario tiene una restricción UNIQUE.
        # Si alguien intenta registrarse dos veces, MySQL
        # rechaza el segundo registro.
        if conexion:
            conexion.rollback()

        return jsonify({
            "error": "el usuario ya existe"
        }), 409

    except Error:
        # Si hay un problema con MySQL, no mostramos
        # información interna de la base de datos al cliente.
        if conexion:
            conexion.rollback()

        return jsonify({
            "error": "error interno al registrar el usuario"
        }), 500

    finally:
        # Cerramos los recursos aunque se produzca un error.
        if cursor:
            cursor.close()

        if conexion and conexion.is_connected():
            conexion.close()


# -------------------------------------------------------------------
# LOGIN
# -------------------------------------------------------------------

# Esta función se ejecuta con:
#
# POST /api/login
#


# -------------------------------------------------------------------
# LOGIN DE USUARIOS CON MYSQL
# -------------------------------------------------------------------

@app.post("/api/login")
def login():

    # Recibimos los datos enviados desde el formulario.
    datos = request.get_json(silent=True) or {}

    username = datos.get("username")
    password = datos.get("password")

    # Comprobamos que ambos datos sean textos
    # y que no estén vacíos.
    if (
        not isinstance(username, str)
        or not isinstance(password, str)
        or not username.strip()
        or not password
    ):
        return jsonify({
            "error": "datos no válidos"
        }), 400

    # Aplicamos el mismo criterio al nombre que en el registro.
    username = username.strip()

    conexion = None
    cursor = None

    try:
        # Abrimos la conexión con la base de datos nova.
        conexion = conectar_mysql()

        # Consultamos el usuario por su nombre.
        # dictionary=True devuelve los campos con su nombre.
        cursor = conexion.cursor(dictionary=True)

        consulta = """
            SELECT id, nombre_usuario, password_hash, activo
            FROM usuario
            WHERE nombre_usuario = %s
        """

        # Utilizamos parámetros para evitar inyecciones SQL.
        cursor.execute(consulta, (username,))

        # Recuperamos el resultado de la consulta.
        usuario = cursor.fetchone()

        # Si no existe o está desactivado,
        # rechazamos el inicio de sesión.
        if usuario is None or not usuario["activo"]:
            return jsonify({
                "error": "usuario o contraseña incorrectos"
            }), 401

        # Comparamos la contraseña introducida con
        # el hash almacenado en MySQL.
        if not check_password_hash(
            usuario["password_hash"], password
        ):
            return jsonify({
                "error": "usuario o contraseña incorrectos"
            }), 401

        # Las credenciales son correctas.
        # Limpiamos cualquier sesión anterior.
        session.clear()

        # Guardamos el nombre y el ID del usuario.
        session["username"] = usuario["nombre_usuario"]
        session["user_id"] = usuario["id"]

        # Mantenemos el mismo formato de respuesta
        # que utiliza nuestro frontend JavaScript.
        return jsonify({
            "message": "sesión iniciada correctamente",
            "username": usuario["nombre_usuario"]
        }), 200

    except Error:
        # No mostramos errores internos de MySQL al navegador.
        return jsonify({
            "error": "error interno al iniciar sesión"
        }), 500

    finally:
        # Cerramos cursor y conexión.
        if cursor:
            cursor.close()

        if conexion and conexion.is_connected():
            conexion.close()


# -------------------------------------------------------------------
# LISTAR TICKETS
# -------------------------------------------------------------------

# Esta ruta devuelve los tickets del usuario conectado.
#
# GET /api/items
#

# -------------------------------------------------------------------
# LISTAR INCIDENCIAS DESDE MYSQL
# -------------------------------------------------------------------

@app.get("/api/items")
def get_items():

    # Comprobamos que el usuario haya iniciado sesión.
    if "user_id" not in session:
        return jsonify({
            "error": "usuario no autenticado"
        }), 401

    conexion = None
    cursor = None

    try:
        # Abrimos la conexión con MySQL.
        conexion = conectar_mysql()

        # dictionary=True nos permite acceder a las columnas
        # mediante su nombre en vez de mediante su posición.
        cursor = conexion.cursor(dictionary=True)

        # Recuperamos únicamente las incidencias del usuario.
        # JOIN permite obtener los nombres de las categorías,
        # prioridades y estados a partir de sus identificadores.
        consulta = """
            SELECT
                i.id,
                i.titulo AS title,
                i.descripcion AS text,
                c.nombre AS category,
                p.nombre AS priority,
                e.nombre AS status,
                i.fecha_creacion AS created_at,
                i.fecha_modificacion AS updated_at

            FROM incidencia AS i

            INNER JOIN categoria AS c
                ON i.categoria_id = c.id

            INNER JOIN prioridad AS p
                ON i.prioridad_id = p.id

            INNER JOIN estado AS e
                ON i.estado_id = e.id

            WHERE i.usuario_id = %s

            ORDER BY i.fecha_creacion DESC, i.id DESC
        """

        # El ID del usuario se obtiene de la sesión,
        # nunca de un parámetro enviado desde JavaScript.
        cursor.execute(consulta, (session["user_id"],))

        # Recuperamos todas las incidencias encontradas.
        incidencias = cursor.fetchall()

        # Convertimos las fechas de MySQL a texto ISO 8601
        # para que puedan enviarse correctamente como JSON.
        for incidencia in incidencias:

            if incidencia["created_at"] is not None:
                incidencia["created_at"] = (
                    incidencia["created_at"].isoformat()
                )

            if incidencia["updated_at"] is not None:
                incidencia["updated_at"] = (
                    incidencia["updated_at"].isoformat()
                )

        # Devolvemos un listado con las incidencias del usuario.
        return jsonify(incidencias), 200

    except Error:
        # No mostramos información interna de la base de datos.
        return jsonify({
            "error": "error interno al consultar las incidencias"
        }), 500

    finally:
        # Cerramos los recursos utilizados.
        if cursor:
            cursor.close()

        if conexion and conexion.is_connected():
            conexion.close()


# -------------------------------------------------------------------
# CREAR TICKET
# -------------------------------------------------------------------
# Esta ruta crea un ticket nuevo.
#
# POST /api/items
#

# -------------------------------------------------------------------
# CREAR INCIDENCIA EN MYSQL
# -------------------------------------------------------------------

@app.post("/api/items")
def create_item():

    # Solo los usuarios autenticados pueden crear incidencias.
    # El ID se obtiene de la sesión, nunca del formulario.
    if "user_id" not in session:
        return jsonify({
            "error": "usuario no autenticado"
        }), 401

    # Recibimos los datos enviados desde JavaScript.
    datos = request.get_json(silent=True)

    # Comprobamos que hayamos recibido un objeto JSON.
    if not isinstance(datos, dict):
        return jsonify({
            "error": "datos no válidos"
        }), 400

    title = datos.get("title")
    text = datos.get("text")
    category = datos.get("category")
    priority = datos.get("priority")

    # Comprobamos que todos los campos sean de tipo texto.
    campos = [title, text, category, priority]

    if not all(isinstance(campo, str) for campo in campos):
        return jsonify({
            "error": "todos los campos deben ser texto"
        }), 400

    # Eliminamos espacios innecesarios.
    title = title.strip()
    text = text.strip()
    category = category.strip()
    priority = priority.strip()

    # No permitimos campos vacíos.
    if not all([title, text, category, priority]):
        return jsonify({
            "error": "todos los campos son obligatorios"
        }), 400

    # El esquema MySQL limita el título a 120 caracteres.
    if len(title) > 120:
        return jsonify({
            "error": "el título no puede superar los 120 caracteres"
        }), 400

    # Limitamos también la descripción a 2000 caracteres.
    if len(text) > 2000:
        return jsonify({
            "error": "la descripción no puede superar los 2000 caracteres"
        }), 400

    conexion = None
    cursor = None

    try:
        # Conectamos con MySQL.
        conexion = conectar_mysql()
        cursor = conexion.cursor()

        # Buscamos el ID de la categoría seleccionada.
        cursor.execute(
            "SELECT id FROM categoria WHERE nombre = %s",
            (category,)
        )
        fila_categoria = cursor.fetchone()

        if fila_categoria is None:
            return jsonify({
                "error": "categoría no válida"
            }), 400

        categoria_id = fila_categoria[0]

        # Buscamos el ID de la prioridad seleccionada.
        cursor.execute(
            "SELECT id FROM prioridad WHERE nombre = %s",
            (priority,)
        )
        fila_prioridad = cursor.fetchone()

        if fila_prioridad is None:
            return jsonify({
                "error": "prioridad no válida"
            }), 400

        prioridad_id = fila_prioridad[0]

        # Toda incidencia nueva comienza en estado Abierta.
        cursor.execute(
            "SELECT id FROM estado WHERE nombre = %s",
            ("Abierta",)
        )
        fila_estado = cursor.fetchone()

        if fila_estado is None:
            return jsonify({
                "error": "no existe el estado inicial"
            }), 500

        estado_id = fila_estado[0]

        # Insertamos la incidencia y sus relaciones.
        consulta = """
            INSERT INTO incidencia (
                titulo,
                descripcion,
                categoria_id,
                prioridad_id,
                usuario_id,
                estado_id
            )
            VALUES (%s, %s, %s, %s, %s, %s)
        """

        cursor.execute(consulta, (
            title,
            text,
            categoria_id,
            prioridad_id,
            session["user_id"],
            estado_id
        ))

        # Recuperamos el identificador generado por MySQL.
        ticket_id = cursor.lastrowid

        # Confirmamos la inserción.
        conexion.commit()

        # Recuperamos las fechas guardadas en MySQL.
        cursor.execute("""
            SELECT fecha_creacion, fecha_modificacion
            FROM incidencia
            WHERE id = %s
        """, (ticket_id,))

        fechas = cursor.fetchone()

        # Mantenemos el mismo formato JSON de la API anterior.
        respuesta = {
            "id": ticket_id,
            "title": title,
            "text": text,
            "category": category,
            "priority": priority,
            "status": "Abierta",
            "created_at": fechas[0].isoformat(),
            "updated_at": (
                fechas[1].isoformat()
                if fechas[1] is not None
                else None
            )
        }

        return jsonify(respuesta), 201

    except Error:
        # Evitamos dejar una inserción sin confirmar.
        if conexion:
            conexion.rollback()

        # No exponemos información interna de MySQL.
        return jsonify({
            "error": "error interno al crear la incidencia"
        }), 500

    finally:
        # Liberamos los recursos utilizados.
        if cursor:
            cursor.close()

        if conexion and conexion.is_connected():
            conexion.close()




# -------------------------------------------------------------------
# MODIFICAR TICKET
# -------------------------------------------------------------------
# Esta ruta permite modificar un ticket existente.

# Ejemplo:
#
# PUT /api/items/1
#
# El número que aparece al final de la URL corresponde al ID del ticket.
#
# Flask recoge automáticamente ese número gracias a:
#
# <int:ticket_id>
#
# Si hacemos:
#
# PUT /api/items/3
#
# entonces:
#
# ticket_id = 3
#


# -------------------------------------------------------------------
# MODIFICAR INCIDENCIA EN MYSQL
# -------------------------------------------------------------------

@app.put("/api/items/<int:ticket_id>")
def update_item(ticket_id):

    # Solo los usuarios autenticados pueden editar incidencias.
    if "user_id" not in session:
        return jsonify({
            "error": "usuario no autenticado"
        }), 401

    # Recibimos los datos enviados desde el formulario.
    datos = request.get_json(silent=True)

    # Comprobamos que el contenido sea un objeto JSON.
    if not isinstance(datos, dict):
        return jsonify({
            "error": "datos no válidos"
        }), 400

    title = datos.get("title")
    text = datos.get("text")
    category = datos.get("category")
    priority = datos.get("priority")
    status = datos.get("status")

    # Todos los campos deben ser cadenas de texto.
    campos = [title, text, category, priority, status]

    if not all(isinstance(campo, str) for campo in campos):
        return jsonify({
            "error": "todos los campos deben ser texto"
        }), 400

    # Eliminamos espacios innecesarios.
    title = title.strip()
    text = text.strip()
    category = category.strip()
    priority = priority.strip()
    status = status.strip()

    # No permitimos campos vacíos.
    if not all([title, text, category, priority, status]):
        return jsonify({
            "error": "todos los campos son obligatorios"
        }), 400

    # Respetamos los límites establecidos para la API.
    if len(title) > 120:
        return jsonify({
            "error": "el título no puede superar los 120 caracteres"
        }), 400

    if len(text) > 2000:
        return jsonify({
            "error": "la descripción no puede superar los 2000 caracteres"
        }), 400

    conexion = None
    cursor = None

    try:
        # Abrimos la conexión con la base de datos.
        conexion = conectar_mysql()
        cursor = conexion.cursor(dictionary=True)

        # Buscamos la incidencia, pero únicamente si pertenece
        # al usuario que ha iniciado sesión.
        cursor.execute("""
            SELECT id
            FROM incidencia
            WHERE id = %s AND usuario_id = %s
        """, (ticket_id, session["user_id"]))

        if cursor.fetchone() is None:
            return jsonify({
                "error": "ticket no encontrado"
            }), 404

        # Buscamos el identificador de la categoría.
        cursor.execute(
            "SELECT id FROM categoria WHERE nombre = %s",
            (category,)
        )
        fila_categoria = cursor.fetchone()

        if fila_categoria is None:
            return jsonify({
                "error": "categoría no válida"
            }), 400

        # Buscamos el identificador de la prioridad.
        cursor.execute(
            "SELECT id FROM prioridad WHERE nombre = %s",
            (priority,)
        )
        fila_prioridad = cursor.fetchone()

        if fila_prioridad is None:
            return jsonify({
                "error": "prioridad no válida"
            }), 400

        # Buscamos el identificador del estado.
        cursor.execute(
            "SELECT id FROM estado WHERE nombre = %s",
            (status,)
        )
        fila_estado = cursor.fetchone()

        if fila_estado is None:
            return jsonify({
                "error": "estado no válido"
            }), 400

        # Actualizamos los datos de la incidencia en MySQL.
        # Incluimos usuario_id en el WHERE como protección
        # adicional para impedir cambios sobre tickets ajenos.
        cursor.execute("""
            UPDATE incidencia
            SET
                titulo = %s,
                descripcion = %s,
                categoria_id = %s,
                prioridad_id = %s,
                estado_id = %s,
                fecha_modificacion = UTC_TIMESTAMP()
            WHERE id = %s AND usuario_id = %s
        """, (
            title,
            text,
            fila_categoria["id"],
            fila_prioridad["id"],
            fila_estado["id"],
            ticket_id,
            session["user_id"]
        ))

        # Confirmamos los cambios.
        conexion.commit()

        # Recuperamos las fechas almacenadas en MySQL.
        cursor.execute("""
            SELECT fecha_creacion, fecha_modificacion
            FROM incidencia
            WHERE id = %s AND usuario_id = %s
        """, (ticket_id, session["user_id"]))

        fechas = cursor.fetchone()

        if fechas is None:
            return jsonify({
                "error": "ticket no encontrado"
            }), 404

        # Respondemos con el formato que espera JavaScript.
        respuesta = {
            "id": ticket_id,
            "title": title,
            "text": text,
            "category": category,
            "priority": priority,
            "status": status,
            "created_at": fechas["fecha_creacion"].isoformat(),
            "updated_at": fechas["fecha_modificacion"].isoformat()
        }

        return jsonify(respuesta), 200

    except Error:
        # Deshacemos los cambios pendientes si MySQL falla.
        if conexion:
            conexion.rollback()

        return jsonify({
            "error": "error interno al modificar la incidencia"
        }), 500

    finally:
        # Cerramos los recursos utilizados.
        if cursor:
            cursor.close()

        if conexion and conexion.is_connected():
            conexion.close()




# -------------------------------------------------------------------
# ELIMINAR TICKET
# -------------------------------------------------------------------

# Esta ruta permite eliminar un ticket existente.
#
# Ejemplo:
#
# DELETE /api/items/1
#
# El número final corresponde al ID del ticket que queremos borrar.

# -------------------------------------------------------------------
# ELIMINAR INCIDENCIA DE MYSQL
# -------------------------------------------------------------------

@app.delete("/api/items/<int:ticket_id>")
def delete_item(ticket_id):

    # ----------------------------------------------------
    # COMPROBAR AUTENTICACIÓN
    # ----------------------------------------------------

    # Comprobamos que el usuario haya iniciado sesión.
    # El ID del usuario se obtiene de la sesión de Flask,
    # nunca de los datos enviados desde el navegador.
    if "user_id" not in session:
        return jsonify({
            "error": "usuario no autenticado"
        }), 401

    # Inicializamos las variables de conexión.
    conexion = None
    cursor = None

    try:

        # ----------------------------------------------------
        # CONECTAR CON MYSQL
        # ----------------------------------------------------

        # Abrimos la conexión utilizando database.py.
        conexion = conectar_mysql()

        # Creamos un cursor para ejecutar consultas SQL.
        cursor = conexion.cursor()

        # ----------------------------------------------------
        # ELIMINAR LA INCIDENCIA
        # ----------------------------------------------------

        # Eliminamos únicamente la incidencia que tenga:
        #
        # 1. El ID recibido en la URL.
        # 2. El usuario propietario igual al de la sesión.
        #
        # Por ejemplo:
        #
        # DELETE /api/items/3
        #
        # Si el usuario conectado tiene ID 1,
        # MySQL ejecutará una consulta equivalente a:
        #
        # DELETE FROM incidencia
        # WHERE id = 3 AND usuario_id = 1;
        #
        # Utilizamos %s para evitar inyecciones SQL.

        consulta = """
            DELETE FROM incidencia
            WHERE id = %s AND usuario_id = %s
        """

        cursor.execute(consulta, (
            ticket_id,
            session["user_id"]
        ))

        # ----------------------------------------------------
        # COMPROBAR SI SE HA ELIMINADO
        # ----------------------------------------------------

        # rowcount indica cuántas filas ha eliminado MySQL.
        #
        # Si es 0, puede significar:
        # - Que la incidencia no existe.
        # - Que pertenece a otro usuario.
        #
        # En ambos casos devolvemos 404 para no revelar
        # información sobre incidencias de otros usuarios.

        if cursor.rowcount == 0:

            conexion.rollback()

            return jsonify({
                "error": "ticket no encontrado"
            }), 404

        # ----------------------------------------------------
        # CONFIRMAR EL BORRADO
        # ----------------------------------------------------

        # Confirmamos la operación para que MySQL
        # guarde definitivamente la eliminación.
        conexion.commit()

        # HTTP 204 significa que la operación se ha
        # realizado correctamente y no hay contenido
        # que devolver.
        return "", 204

    except Error:

        # Si ocurre un error de MySQL, deshacemos
        # cualquier cambio que no se haya confirmado.
        if conexion:
            conexion.rollback()

        # No mostramos información interna de la base
        # de datos al navegador.
        return jsonify({
            "error": "error interno al eliminar la incidencia"
        }), 500

    finally:

        # Cerramos el cursor si se ha creado.
        if cursor:
            cursor.close()

        # Cerramos la conexión con MySQL.
        if conexion and conexion.is_connected():
            conexion.close()



# -------------------------------------------------------------------
# LOGOUT
# -------------------------------------------------------------------

# Esta ruta permite cerrar la sesión del usuario.
#
# POST /api/logout
#
@app.post("/api/logout")
def logout():

    # Borramos todos los datos de sesión, incluido user_id.
    session.clear()

    # 204 significa que la operación se ha realizado
    # correctamente pero no devolvemos contenido.
    return "", 204

# Arranque de la aplicación
if __name__ == "__main__":
    app.run(
        host="0.0.0.0",
        port=8080,
        debug=False
    )
