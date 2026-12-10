// ======================================================
// NoVa - JavaScript del frontend
// ======================================================
//
// Este archivo se carga desde varias páginas HTML:
//
// - registro.html
// - login.html
// - tickets.html
// - tickets-formulario.html
//
// La idea es tener un único archivo JavaScript común
// para toda la aplicación.
//
// De momento SOLO vamos a programar:
//
// 1. Registro de usuarios.
// 2. Inicio de sesión.
//
// Más adelante añadiremos:
// - Logout.
// - Listado de tickets.
// - Crear tickets.
// - Editar tickets.
// - Eliminar tickets.
//
// ======================================================


// ======================================================
// 1. REGISTRO DE USUARIO
// ======================================================
//
// Endpoint del backend:
//
// POST /api/register
//
// Flask espera recibir un JSON parecido a:
//
// {
//     "username": "victor",
//     "password": "1234"
// }
//
// ======================================================


// Buscamos en la página un elemento con id="form-registro".
//
// Ese formulario solamente existe en registro.html.
//
// Si estamos, por ejemplo, en login.html:
//
// document.getElementById("form-registro")
//
// devolverá null porque ese elemento no existe en esa página.
console.log("app.js cargado correctamente");
const formRegistro = document.getElementById("form-registro");


// Comprobamos que el formulario realmente exista.
//
// Esto es importante porque app.js se carga desde varias páginas.
//
// Si estamos en registro.html, formRegistro tendrá el formulario.
//
// Si estamos en otra página, será null y este bloque simplemente
// no se ejecutará.
if (formRegistro) {

    // addEventListener sirve para "escuchar" eventos.
    //
    // En este caso estamos escuchando el evento "submit",
    // es decir, cuando el usuario pulsa el botón Registrarse.
    formRegistro.addEventListener("submit", async function (evento) {

        // Por defecto, cuando se envía un formulario HTML,
        // el navegador intenta recargar o cambiar de página.
        //
        // Nosotros NO queremos eso porque vamos a enviar los datos
        // mediante JavaScript usando fetch().
        //
        // preventDefault() evita el comportamiento normal del formulario.
        evento.preventDefault();


        // --------------------------------------------------
        // Recoger los datos escritos por el usuario
        // --------------------------------------------------

        // Buscamos el input cuyo id es "usuario".
        //
        // .value obtiene el texto que el usuario ha escrito.
        const username = document.getElementById("usuario").value;


        // Hacemos lo mismo con la contraseña.
        const password = document.getElementById("contrasena").value;


        // Buscamos la caja HTML donde mostraremos los mensajes
        // de error si el registro falla.
        const mensajeError = document.getElementById("mensaje-error");


        // La ocultamos al empezar.
        //
        // Esto sirve por si anteriormente apareció un error.
        mensajeError.classList.add("oculto");


        // --------------------------------------------------
        // Comunicación con Flask
        // --------------------------------------------------

        try {

            // fetch() sirve para hacer peticiones HTTP desde JavaScript.
            //
            // Es parecido a cuando nosotros probábamos la API con
            // Invoke-RestMethod o curl, pero ahora lo hace el navegador.
            //
            // Aquí estamos llamando a:
            //
            // POST /api/register
            //
            const respuesta = await fetch("/api/register", {

                // Indicamos que queremos hacer una petición POST.
                method: "POST",


                // Indicamos al backend que estamos enviando JSON.
                headers: {
                    "Content-Type": "application/json"
                },


                // body contiene los datos que vamos a enviar.
                //
                // JavaScript trabaja con objetos como:
                //
                // {
                //     username: username,
                //     password: password
                // }
                //
                // Pero HTTP necesita enviarlo como texto JSON.
                //
                // JSON.stringify() convierte el objeto JavaScript
                // en una cadena JSON.
                body: JSON.stringify({
                    username: username,
                    password: password
                })
            });


            // --------------------------------------------------
            // Registro correcto
            // --------------------------------------------------

            // Nuestro backend devuelve HTTP 201 cuando crea
            // correctamente un usuario.
            if (respuesta.status === 201) {

                // Si el registro funciona, enviamos al usuario
                // a la pantalla de login.
                window.location.href = "login.html";


                // return termina aquí la ejecución de esta función.
                //
                // Así evitamos continuar con el código de errores
                // que aparece debajo.
                return;
            }


            // --------------------------------------------------
            // Registro incorrecto
            // --------------------------------------------------

            // Si Flask ha respondido con un error como:
            //
            // 400 Bad Request
            // 409 Conflict
            //
            // nuestro backend devuelve normalmente un JSON parecido a:
            //
            // {
            //     "error": "el usuario ya existe"
            // }
            //
            // .json() convierte la respuesta HTTP en un objeto
            // JavaScript que podamos utilizar.
            const datos = await respuesta.json();


            // Cambiamos el texto de la caja de error.
            //
            // Si Flask ha enviado datos.error, mostramos ese mensaje.
            //
            // Si por algún motivo no existe datos.error,
            // mostramos nuestro mensaje genérico.
            mensajeError.textContent =
                datos.error || "No se ha podido registrar el usuario.";


            // Quitamos la clase "oculto".
            //
            // Al quitarla, el mensaje aparece en pantalla.
            mensajeError.classList.remove("oculto");

        } catch (error) {

            // --------------------------------------------------
            // Error de conexión
            // --------------------------------------------------
            //
            // Este bloque no se ejecuta porque el usuario haya
            // escrito mal la contraseña.
            //
            // Se ejecutaría, por ejemplo, si:
            //
            // - Flask está apagado.
            // - No podemos conectar con el servidor.
            // - Existe algún problema de red.
            //

            mensajeError.textContent =
                "No se ha podido conectar con el servidor.";


            // Mostramos el mensaje en pantalla.
            mensajeError.classList.remove("oculto");


            // console.error() muestra información del error
            // en la consola del navegador.
            //
            // Es útil para nosotros durante el desarrollo.
            console.error("Error durante el registro:", error);
        }

    });
}


// ======================================================
// 2. INICIO DE SESIÓN
// ======================================================
//
// Endpoint del backend:
//
// POST /api/login
//
// Flask espera:
//
// {
//     "username": "victor",
//     "password": "1234"
// }
//
// Si las credenciales son correctas:
//
// Flask guarda el usuario en la sesión.
//
// Después podremos acceder a:
//
// GET /api/items
//
// usando esa misma sesión.
//
// ======================================================


// Buscamos el formulario del login.
//
// Este elemento solamente existe en login.html.
const formLogin = document.getElementById("form-login");


// Solo ejecutamos este código si estamos realmente
// en la página de login.
if (formLogin) {

    // Escuchamos el envío del formulario.
    formLogin.addEventListener("submit", async function (evento) {

        // Evitamos que el formulario haga su comportamiento
        // tradicional y recargue la página.
        evento.preventDefault();


        // --------------------------------------------------
        // Recoger credenciales
        // --------------------------------------------------

        // Obtenemos el usuario escrito en el formulario.
        const username = document.getElementById("usuario").value;


        // Obtenemos la contraseña.
        const password = document.getElementById("contrasena").value;


        // Obtenemos la caja donde se mostrarán errores.
        const mensajeError = document.getElementById("mensaje-error");


        // Ocultamos posibles errores anteriores.
        mensajeError.classList.add("oculto");


        // --------------------------------------------------
        // Enviar login a Flask
        // --------------------------------------------------

        try {

            // Enviamos una petición HTTP al endpoint de login.
            const respuesta = await fetch("/api/login", {

                // Nuestra API define el login como POST.
                method: "POST",


                // Informamos de que enviamos JSON.
                headers: {
                    "Content-Type": "application/json"
                },


                // Convertimos usuario y contraseña a JSON.
                body: JSON.stringify({
                    username: username,
                    password: password
                })
            });


            // --------------------------------------------------
            // Login correcto
            // --------------------------------------------------

            // respuesta.ok significa que Flask ha respondido
            // con un código HTTP correcto, normalmente 200-299.
            //
            // En nuestro caso el login correcto devuelve 200.
            if (respuesta.ok) {

                // En este momento Flask ya habrá creado
                // la sesión del usuario.
                //
                // Ahora podemos mandarlo a la página de tickets.
                window.location.href = "tickets.html";


                // Terminamos aquí la función.
                return;
            }


            // --------------------------------------------------
            // Login incorrecto
            // --------------------------------------------------

            // Si llegamos aquí significa que Flask ha respondido
            // con algún error.
            //
            // Por ejemplo:
            //
            // 400 -> faltan datos.
            // 401 -> usuario o contraseña incorrectos.
            //
            const datos = await respuesta.json();


            // Mostramos el mensaje enviado por el backend.
            mensajeError.textContent =
                datos.error || "Nombre de usuario o contraseña incorrectos.";


            // Hacemos visible la caja de error.
            mensajeError.classList.remove("oculto");

        } catch (error) {

            // --------------------------------------------------
            // Error comunicándose con Flask
            // --------------------------------------------------

            mensajeError.textContent =
                "No se ha podido conectar con el servidor.";


            mensajeError.classList.remove("oculto");


            // Mostramos el error técnico en la consola
            // para poder depurarlo nosotros.
            console.error("Error durante el login:", error);
        }

    });
}

// ======================================================
// 3. CERRAR SESIÓN
// ======================================================
//
// Endpoint:
// POST /api/logout
//
// Flask elimina el usuario de la sesión.
// Después volvemos al login.
// ======================================================


// Buscamos el botón de cerrar sesión.
//
// Este botón existe en:
// - tickets.html
// - tickets-formulario.html
//
// En login.html y registro.html no existe,
// por eso comprobamos primero si se ha encontrado.
const botonLogout = document.getElementById("boton-logout");


// Solo ejecutamos este código si el botón existe.
if (botonLogout) {

    // Escuchamos el clic sobre "Cerrar sesión".
    botonLogout.addEventListener("click", async function () {

        try {

            // Llamamos al endpoint del backend encargado
            // de eliminar la sesión del usuario.
            const respuesta = await fetch("/api/logout", {
                method: "POST"
            });


            // Nuestro backend devuelve 204 cuando
            // el logout se realiza correctamente.
            if (respuesta.ok) {

                // Una vez cerrada la sesión,
                // volvemos a la pantalla de login.
                window.location.href = "login.html";

                return;
            }


            // Si Flask responde con algún error inesperado,
            // lo mostramos en la consola.
            console.error(
                "No se ha podido cerrar la sesión."
            );

        } catch (error) {

            // Si no podemos comunicarnos con Flask,
            // mostramos el error técnico en la consola.
            console.error(
                "Error al cerrar sesión:",
                error
            );
        }

    });
}

// ======================================================
// 4. CARGAR Y MOSTRAR LOS TICKETS DEL USUARIO
// ======================================================
//
// Endpoint:
// GET /api/items
//
// El backend devuelve solamente los tickets que pertenecen
// al usuario que tiene la sesión iniciada.
//
// Ejemplo de respuesta:
//
// [
//     {
//         "id": 1,
//         "title": "Problema con la VPN",
//         "text": "No puedo conectarme",
//         "category": "Red",
//         "priority": "Alta",
//         "status": "Abierta"
//     }
// ]
//
// ======================================================


// Buscamos el contenedor de tickets.
//
// Este elemento solamente existe en tickets.html:
//
// <section id="lista-incidencias">
//
const listaIncidencias = document.getElementById("lista-incidencias");


// Si existe, significa que estamos en tickets.html.
if (listaIncidencias) {

    // Llamamos a la función que carga los tickets.
    cargarTickets();
}



// ======================================================
// FUNCIÓN cargarTickets()
// ======================================================
//
// Esta función:
// 1. Hace GET /api/items.
// 2. Comprueba que el usuario tenga sesión.
// 3. Recibe los tickets.
// 4. Los muestra en la página.
//
async function cargarTickets() {

    try {

        // Pedimos al backend los tickets del usuario conectado.
        const respuesta = await fetch("/api/items");


        // --------------------------------------------------
        // USUARIO SIN SESIÓN
        // --------------------------------------------------

        // Si Flask devuelve 401 significa que el usuario
        // no ha iniciado sesión.
        if (respuesta.status === 401) {

            // Lo enviamos al login.
            window.location.href = "login.html";

            return;
        }


        // --------------------------------------------------
        // OTRO ERROR
        // --------------------------------------------------

        // Si ocurre cualquier otro error HTTP:
        if (!respuesta.ok) {

            console.error(
                "Error al obtener las incidencias."
            );

            return;
        }


        // --------------------------------------------------
        // CONVERTIR RESPUESTA JSON
        // --------------------------------------------------

        // Flask devuelve una lista JSON.
        //
        // Con .json() la convertimos en un array JavaScript.
        const tickets = await respuesta.json();


        // Limpiamos el listado antes de introducir los tickets.
        listaIncidencias.innerHTML = "";


        // --------------------------------------------------
        // USUARIO SIN TICKETS
        // --------------------------------------------------

        if (tickets.length === 0) {

            const mensaje = document.createElement("p");

            mensaje.textContent =
                "Todavía no tienes ninguna incidencia.";

            listaIncidencias.appendChild(mensaje);

            return;
        }


        // --------------------------------------------------
        // MOSTRAR CADA TICKET
        // --------------------------------------------------

        // Recorremos todos los tickets recibidos.
        tickets.forEach(function (ticket) {

            // Creamos la tarjeta principal.
            const tarjeta = document.createElement("article");

            tarjeta.className = "tarjeta-incidencia";


            // ----------------------------------------------
            // ZONA DE DATOS
            // ----------------------------------------------

            const datos = document.createElement("div");

            datos.className = "datos-incidencia";


            // Título del ticket.
            const titulo = document.createElement("h2");

            titulo.className = "titulo-incidencia";

            // Usamos textContent en lugar de meter HTML directamente.
            //
            // Así el texto introducido por el usuario se trata como
            // texto y no como código HTML.
            titulo.textContent = ticket.title;


            // Contenedor de las etiquetas.
            const etiquetas = document.createElement("div");

            etiquetas.className = "etiquetas-incidencia";


            // ----------------------------------------------
            // ESTADO
            // ----------------------------------------------

            const estado = document.createElement("span");

            estado.className =
                "etiqueta " + obtenerClaseEstado(ticket.status);

            estado.textContent =
                "Estado: " + ticket.status;


            // ----------------------------------------------
            // PRIORIDAD
            // ----------------------------------------------

            const prioridad = document.createElement("span");

            prioridad.className =
                "etiqueta " + obtenerClasePrioridad(ticket.priority);

            prioridad.textContent =
                "Prioridad: " + ticket.priority;


            // ----------------------------------------------
            // CATEGORÍA
            // ----------------------------------------------

            const categoria = document.createElement("span");

            categoria.className =
                "etiqueta categoria-incidencia";

            categoria.textContent =
                "Categoría: " + ticket.category;


            // Metemos las etiquetas dentro de su contenedor.
            etiquetas.appendChild(estado);

            etiquetas.appendChild(prioridad);

            etiquetas.appendChild(categoria);


            // Metemos título y etiquetas en la zona de datos.
            datos.appendChild(titulo);

            datos.appendChild(etiquetas);


            // ----------------------------------------------
            // BOTONES
            // ----------------------------------------------

            const acciones = document.createElement("div");

            acciones.className = "acciones-incidencia";


            // Botón Editar.
            const botonEditar = document.createElement("a");

            botonEditar.className =
                "boton boton-secundario boton-pequeno";

            botonEditar.textContent = "Editar";

            // Ejemplo:
            //
            // tickets-formulario.html?id=3
            //
            botonEditar.href =
                "tickets-formulario.html?id=" + ticket.id;


            // Botón Eliminar.
            //
            // Todavía NO vamos a programar su funcionamiento.
            const botonEliminar = document.createElement("button");

            botonEliminar.type = "button";

            botonEliminar.className =
                "boton boton-peligro boton-pequeno";

            botonEliminar.textContent = "Eliminar";

            // --------------------------------------------------
            // ELIMINAR INCIDENCIA DESDE EL FRONTEND
            // --------------------------------------------------

            // Escuchamos cuando el usuario pulsa Eliminar.
            botonEliminar.addEventListener("click", async function () {

                // Pedimos confirmación para evitar borrados
                // accidentales.
                const confirmado = window.confirm(
                    "¿Seguro que quieres eliminar esta incidencia?"
                );

                // Si pulsa Cancelar, no hacemos nada.
                if (!confirmado) {
                    return;
                }

                // Desactivamos el botón para evitar que el
                // usuario pulse varias veces mientras se borra.
                botonEliminar.disabled = true;

                try {

                    // Enviamos a Flask una petición DELETE
                    // con el ID de la incidencia seleccionada.
                    const respuesta = await fetch(
                        "/api/items/" + ticket.id,
                        {
                            method: "DELETE"
                        }
                    );

                    // Si la sesión ha caducado,
                    // volvemos al login.
                    if (respuesta.status === 401) {
                        window.location.href = "login.html";
                        return;
                    }

                    // HTTP 204 indica que MySQL ha eliminado
                    // correctamente la incidencia.
                    if (respuesta.status === 204) {

                        // Recargamos la página para consultar
                        // de nuevo las incidencias en MySQL.
                        window.location.reload();

                        return;
                    }

                    // Si Flask devuelve un error, intentamos
                    // obtener su descripción.
                    const datos = await respuesta.json();

                    alert(
                        datos.error ||
                        "No se ha podido eliminar la incidencia."
                    );

                } catch (error) {

                    // Error de conexión con Flask.
                    alert(
                        "No se ha podido conectar con el servidor."
                    );

                    console.error(
                        "Error al eliminar la incidencia:",
                        error
                    );

                } finally {

                    // Volvemos a activar el botón si seguimos
                    // en la página.
                    botonEliminar.disabled = false;
                }

            });



            // Añadimos los botones.
            acciones.appendChild(botonEditar);

            acciones.appendChild(botonEliminar);


            // ----------------------------------------------
            // CONSTRUIR TARJETA COMPLETA
            // ----------------------------------------------

            tarjeta.appendChild(datos);

            tarjeta.appendChild(acciones);


            // Finalmente metemos la tarjeta dentro
            // del listado de incidencias.
            listaIncidencias.appendChild(tarjeta);

        });

    } catch (error) {

        console.error(
            "Error al cargar las incidencias:",
            error
        );
    }
}



// ======================================================
// CLASE CSS SEGÚN ESTADO
// ======================================================

function obtenerClaseEstado(estado) {

    if (estado === "Abierta") {
        return "estado-abierta";
    }

    if (estado === "En progreso") {
        return "estado-en-progreso";
    }

    if (estado === "Resuelta") {
        return "estado-resuelta";
    }

    if (estado === "Cerrada") {
        return "estado-cerrada";
    }

    return "";
}



// ======================================================
// CLASE CSS SEGÚN PRIORIDAD
// ======================================================

function obtenerClasePrioridad(prioridad) {

    if (prioridad === "Baja") {
        return "prioridad-baja";
    }

    if (prioridad === "Media") {
        return "prioridad-media";
    }

    if (prioridad === "Alta") {
        return "prioridad-alta";
    }

    if (prioridad === "Crítica") {
        return "prioridad-critica";
    }

    return "";
}

// ======================================================
// 5. CREAR UNA INCIDENCIA
// ======================================================
//
// Este código trabaja con el formulario que existe en:
//
// tickets-formulario.html
//
// Cuando estamos creando un ticket nuevo utilizaremos:
//
// POST /api/items
//
// Flask espera recibir:
//
// {
//     "title": "...",
//     "text": "...",
//     "category": "...",
//     "priority": "..."
// }
//
// El estado NO lo enviamos al crear el ticket porque
// nuestro backend establece automáticamente:
//
// status = "Abierta"
//
// ======================================================


// Buscamos el formulario de creación/edición de tickets.
//
// Si estamos en otra página, como tickets.html,
// este elemento no existe y formTicket será null.

const formTicket = document.getElementById("form-ticket");

// Este código solamente se ejecuta en la página
// tickets-formulario.html.
if (formTicket) {

    // --------------------------------------------------
    // IDENTIFICAR SI CREAMOS O EDITAMOS
    // --------------------------------------------------

    // Leemos los parámetros que aparecen en la URL.
    // Por ejemplo: tickets-formulario.html?id=3
    const parametros = new URLSearchParams(window.location.search);

    // Recuperamos el identificador de la incidencia.
    const idTexto = parametros.get("id");

    // Si hay ID, estamos editando.
    // Si no hay ID, estamos creando una incidencia.
    const modoEdicion = idTexto !== null;

    // Convertimos el ID a número.
    const ticketId = Number(idTexto);

    // Referencias a los campos del formulario.
    const campoTitulo = document.getElementById("titulo");
    const campoDescripcion = document.getElementById("descripcion");
    const campoCategoria = document.getElementById("categoria");
    const campoPrioridad = document.getElementById("prioridad");
    const campoEstado = document.getElementById("estado");
    const mensajeError = document.getElementById("mensaje-error");

    // Función para mostrar errores al usuario.
    function mostrarError(mensaje) {
        mensajeError.textContent = mensaje;
        mensajeError.classList.remove("oculto");
    }

    // --------------------------------------------------
    // CARGAR DATOS DE LA INCIDENCIA QUE VAMOS A EDITAR
    // --------------------------------------------------

    async function cargarIncidencia() {

        // Comprobamos que el ID recibido sea válido.
        if (!Number.isInteger(ticketId) || ticketId <= 0) {
            mostrarError("El identificador de la incidencia no es válido.");
            return;
        }

        try {

            // Pedimos a Flask las incidencias del usuario conectado.
            const respuesta = await fetch("/api/items");

            // Si no hay sesión, volvemos al login.
            if (respuesta.status === 401) {
                window.location.href = "login.html";
                return;
            }

            // Comprobamos que la consulta haya funcionado.
            if (!respuesta.ok) {
                mostrarError("No se han podido cargar las incidencias.");
                return;
            }

            // Convertimos la respuesta JSON a un array.
            const incidencias = await respuesta.json();

            // Buscamos la incidencia cuyo ID coincide
            // con el que aparece en la URL.
            const incidencia = incidencias.find(function (ticket) {
                return ticket.id === ticketId;
            });

            // Si no encontramos la incidencia,
            // no permitimos modificarla.
            if (!incidencia) {
                mostrarError("La incidencia no existe o no tienes acceso.");
                return;
            }

            // --------------------------------------------------
            // RELLENAR EL FORMULARIO
            // --------------------------------------------------

            campoTitulo.value = incidencia.title;
            campoDescripcion.value = incidencia.text;
            campoCategoria.value = incidencia.category;
            campoPrioridad.value = incidencia.priority;
            campoEstado.value = incidencia.status;

        } catch (error) {

            mostrarError("No se ha podido conectar con el servidor.");

            console.error("Error al cargar la incidencia:", error);
        }
    }

    // --------------------------------------------------
    // PREPARAR FORMULARIO SEGÚN EL MODO
    // --------------------------------------------------

    if (modoEdicion) {

        // Estamos editando una incidencia existente.
        cargarIncidencia();

    } else {

        // Estamos creando una nueva incidencia.
        // El estado inicial siempre será Abierta.
        campoEstado.value = "Abierta";

        // No permitimos seleccionar otro estado al crear.
        campoEstado.disabled = true;
    }

    // --------------------------------------------------
    // GUARDAR INCIDENCIA
    // --------------------------------------------------

    formTicket.addEventListener("submit", async function (evento) {

        // Evitamos el envío tradicional del formulario.
        evento.preventDefault();

        // Ocultamos errores anteriores.
        mensajeError.classList.add("oculto");

        // Recogemos los valores del formulario.
        const title = campoTitulo.value.trim();
        const text = campoDescripcion.value.trim();
        const category = campoCategoria.value;
        const priority = campoPrioridad.value;
        const status = campoEstado.value;

        // --------------------------------------------------
        // COMPROBAR CAMPOS
        // --------------------------------------------------

        if (!title || !text || !category || !priority) {
            mostrarError("Todos los campos son obligatorios.");
            return;
        }

        if (title.length > 120) {
            mostrarError("El título no puede superar los 120 caracteres.");
            return;
        }

        if (text.length > 2000) {
            mostrarError("La descripción no puede superar los 2000 caracteres.");
            return;
        }

        // --------------------------------------------------
        // PREPARAR PETICIÓN A FLASK
        // --------------------------------------------------

        // Por defecto vamos a crear una incidencia.
        let url = "/api/items";
        let metodo = "POST";

        // Si estamos editando, cambiamos la URL
        // y utilizamos el método PUT.
        if (modoEdicion) {

            if (!Number.isInteger(ticketId) || ticketId <= 0) {
                mostrarError("El identificador no es válido.");
                return;
            }

            url = "/api/items/" + ticketId;
            metodo = "PUT";
        }

        // Preparamos los datos que enviamos a Flask.
        const datos = {
            title: title,
            text: text,
            category: category,
            priority: priority
        };

        // El backend solamente necesita el estado
        // cuando estamos modificando una incidencia.
        if (modoEdicion) {
            datos.status = status;
        }

        // --------------------------------------------------
        // ENVIAR DATOS A FLASK
        // --------------------------------------------------

        try {

            const respuesta = await fetch(url, {

                method: metodo,

                headers: {
                    "Content-Type": "application/json"
                },

                body: JSON.stringify(datos)
            });

            // Si la sesión ha caducado, volvemos al login.
            if (respuesta.status === 401) {
                window.location.href = "login.html";
                return;
            }

            // --------------------------------------------------
            // OPERACIÓN CORRECTA
            // --------------------------------------------------

            // POST devuelve 201 cuando crea una incidencia.
            // PUT devuelve 200 cuando modifica una incidencia.
            if (
                (metodo === "POST" && respuesta.status === 201) ||
                (metodo === "PUT" && respuesta.status === 200)
            ) {

                // Volvemos al listado para ver los cambios.
                window.location.href = "tickets.html";

                return;
            }

            // --------------------------------------------------
            // MOSTRAR ERRORES
            // --------------------------------------------------

            // Leemos el mensaje enviado por Flask.
            const resultado = await respuesta.json();

            mostrarError(
                resultado.error || "No se ha podido guardar la incidencia."
            );

        } catch (error) {

            mostrarError("No se ha podido conectar con el servidor.");

            console.error("Error al guardar la incidencia:", error);
        }

    });

}
