
import os
import mysql.connector


def conectar_mysql():
    """
    Crea una conexión con la base de datos de NoVa.

    Las credenciales se obtienen de variables de entorno
    para evitar guardarlas directamente en el código.
    """

    conexion = mysql.connector.connect(
        host=os.environ.get("DB_HOST", "127.0.0.1"),
        port=int(os.environ.get("DB_PORT", "3306")),
        user=os.environ["DB_USER"],
        password=os.environ["DB_PASSWORD"],
        database=os.environ.get("DB_NAME", "nova")
    )

    return conexion
