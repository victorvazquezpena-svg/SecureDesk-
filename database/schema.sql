-- ==========================================================
-- NoVa - Estructura de la base de datos MySQL
-- ==========================================================
-- Este script crea la base de datos, sus cinco tablas
-- y los valores iniciales de categorías, prioridades y estados.
--
-- IMPORTANTE:
-- Ejecutar inicialmente sobre una base de datos nueva.
-- No elimina tablas ni datos existentes.
-- ==========================================================


-- 1. CREAR Y SELECCIONAR LA BASE DE DATOS

CREATE DATABASE IF NOT EXISTS nova
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE nova;


-- ==========================================================
-- 2. TABLA USUARIO
-- ==========================================================

CREATE TABLE IF NOT EXISTS usuario (

    id INT NOT NULL AUTO_INCREMENT,

    nombre_usuario VARCHAR(50) NOT NULL,

    -- Guardamos el hash, nunca la contraseña original.
    password_hash VARCHAR(255) NOT NULL,

    -- 1 significa usuario activo.
    activo TINYINT NOT NULL DEFAULT 1,

    -- 1 = Administrador
    -- 2 = Usuario regular
    -- 3 = Auditor
    -- Los usuarios nuevos serán regulares por defecto.
    tipo INT NOT NULL DEFAULT 2,

    fecha_creacion DATETIME NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT pk_usuarios PRIMARY KEY (id),

    CONSTRAINT uq_nombre_usuario UNIQUE (nombre_usuario)

);


-- ==========================================================
-- 3. TABLA CATEGORIA
-- ==========================================================

CREATE TABLE IF NOT EXISTS categoria (

    id INT NOT NULL AUTO_INCREMENT,

    nombre VARCHAR(50) NOT NULL,

    descripcion VARCHAR(255) NULL,

    CONSTRAINT pk_categorias PRIMARY KEY (id),

    CONSTRAINT uq_categoria_nombre UNIQUE (nombre)

);


-- ==========================================================
-- 4. TABLA PRIORIDAD
-- ==========================================================

CREATE TABLE IF NOT EXISTS prioridad (

    id INT NOT NULL AUTO_INCREMENT,

    nombre VARCHAR(10) NOT NULL,

    -- Permite ordenar las prioridades por importancia.
    nivel INT NOT NULL,

    CONSTRAINT pk_prioridades PRIMARY KEY (id),

    CONSTRAINT uq_prioridad_nombre UNIQUE (nombre)

);


-- ==========================================================
-- 5. TABLA ESTADO
-- ==========================================================

CREATE TABLE IF NOT EXISTS estado (

    id INT NOT NULL AUTO_INCREMENT,

    nombre VARCHAR(50) NOT NULL,

    CONSTRAINT pk_estados PRIMARY KEY (id),

    CONSTRAINT uq_estado_nombre UNIQUE (nombre)

);


-- ==========================================================
-- 6. TABLA INCIDENCIA
-- ==========================================================

CREATE TABLE IF NOT EXISTS incidencia (

    id INT NOT NULL AUTO_INCREMENT,

    -- Coincide con el máximo definido para title en NoVa.
    titulo VARCHAR(120) NOT NULL,

    -- Nuestro backend limitará la descripción a 2000 caracteres.
    descripcion TEXT NOT NULL,

    categoria_id INT NOT NULL,

    prioridad_id INT NOT NULL,

    usuario_id INT NOT NULL,

    estado_id INT NOT NULL,

    fecha_creacion DATETIME NOT NULL
        DEFAULT CURRENT_TIMESTAMP,

    -- Se actualizará al modificar una incidencia.
    fecha_modificacion DATETIME NULL,

    CONSTRAINT pk_incidencia PRIMARY KEY (id),

    CONSTRAINT fk_incidencia_categoria
        FOREIGN KEY (categoria_id)
        REFERENCES categoria(id),

    CONSTRAINT fk_incidencia_prioridad
        FOREIGN KEY (prioridad_id)
        REFERENCES prioridad(id),

    CONSTRAINT fk_incidencia_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuario(id),

    CONSTRAINT fk_incidencia_estado
        FOREIGN KEY (estado_id)
        REFERENCES estado(id)

);


-- ==========================================================
-- 7. INSERTAR CATEGORIAS
-- ==========================================================

-- La clave UNIQUE permite evitar categorías duplicadas.
-- IGNORE permite volver a ejecutar estas inserciones
-- sin generar un error por valores ya existentes.

INSERT IGNORE INTO categoria (nombre) VALUES
('Hardware'),
('Software'),
('Red'),
('Acceso y cuentas'),
('Otros');


-- ==========================================================
-- 8. INSERTAR PRIORIDADES
-- ==========================================================

INSERT IGNORE INTO prioridad (nombre, nivel) VALUES
('Baja', 1),
('Media', 2),
('Alta', 3),
('Crítica', 4);


-- ==========================================================
-- 9. INSERTAR ESTADOS
-- ==========================================================

INSERT IGNORE INTO estado (nombre) VALUES
('Abierta'),
('En progreso'),
('Resuelta'),
('Cerrada');