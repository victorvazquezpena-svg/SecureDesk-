CREATE DATABASE IF NOT EXISTS nova 
CHARACTER SET utf8mb4; /* Para bases en español */

USE nova;

CREATE TABLE IF NOT EXISTS usuario (
    id  INT NOT NULL AUTO_INCREMENT,
    nombre_usuario VARCHAR(50) NOT NULL,
    password_hash VARCHAR(255) NOT NULL, 
    activo  TINYINT NOT NULL DEFAULT 1,
    tipo INT NOT NULL, /*1=Admin, 2=Regular, 3=Auditor*/
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT pk_usuarios PRIMARY KEY (id),
    CONSTRAINT uq_nombre_usuario UNIQUE(nombre_usuario)
);

CREATE TABLE IF NOT EXISTS tickets(
    id INT NOT NULL AUTO_INCREMENT,
    id_usuario INT NOT NULL,
    titulo VARCHAR(100) NOT NULL,
    descripcion TEXT NOT NULL,
    categoria VARCHAR(50) NOT NULL,
    prioridad VARCHAR(20) NOT NULL, 
    estado VARCHAR(30) NOT NULL,
    fecha_creacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    fecha_modificacion DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    CONSTRAINT pk_tickets PRIMARY KEY(id),
    CONSTRAINT fk_ticket_usuario FOREIGN KEY (id_usuario) REFERENCES usuario(id) ON DELETE CASCADE
);

