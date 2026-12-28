-- Tablas de Controll (PostgreSQL). Se ejecuta una sola vez, en una base vacía.

CREATE TABLE usuarios (
  id SERIAL PRIMARY KEY,
  nombre VARCHAR(100) NOT NULL,
  correo VARCHAR(255) NOT NULL UNIQUE,
  contrasena_hash TEXT NOT NULL,
  rol VARCHAR(20) NOT NULL DEFAULT 'usuario',
  descripcion VARCHAR(300),
  creado_en TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE fotos_perfil (
  usuario_id INTEGER PRIMARY KEY REFERENCES usuarios(id) ON DELETE CASCADE,
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('image/jpeg', 'image/png', 'image/webp')),
  datos BYTEA NOT NULL,
  actualizado_en TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE motos (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  marca VARCHAR(50) NOT NULL,
  modelo VARCHAR(50) NOT NULL,
  anio INTEGER,
  km_por_dia NUMERIC(8,2) NOT NULL CHECK (km_por_dia > 0),
  precio_galon NUMERIC(10,2) NOT NULL CHECK (precio_galon > 0),
  km_por_galon NUMERIC(6,2) NOT NULL CHECK (km_por_galon > 0),
  dias_por_semana INTEGER NOT NULL DEFAULT 7 CHECK (dias_por_semana BETWEEN 1 AND 7),
  creado_en TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE fotos_moto (
  moto_id INTEGER PRIMARY KEY REFERENCES motos(id) ON DELETE CASCADE,
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('image/jpeg', 'image/png', 'image/webp')),
  datos BYTEA NOT NULL,
  actualizado_en TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE repuestos (
  id SERIAL PRIMARY KEY,
  moto_id INTEGER NOT NULL REFERENCES motos(id) ON DELETE CASCADE,
  nombre VARCHAR(80) NOT NULL,
  precio NUMERIC(12,2) NOT NULL CHECK (precio > 0),
  vida_util_km INTEGER NOT NULL CHECK (vida_util_km > 0),
  creado_en TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE gastos_fijos (
  id SERIAL PRIMARY KEY,
  moto_id INTEGER NOT NULL REFERENCES motos(id) ON DELETE CASCADE,
  nombre VARCHAR(80) NOT NULL,
  valor_anual NUMERIC(12,2) NOT NULL CHECK (valor_anual > 0),
  fecha_vencimiento DATE NOT NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE publicaciones (
  id SERIAL PRIMARY KEY,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  tipo VARCHAR(20) NOT NULL CHECK (tipo IN ('moto', 'rodada', 'venta', 'general')),
  titulo VARCHAR(150) NOT NULL,
  contenido_cifrado TEXT NOT NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE respuestas (
  id SERIAL PRIMARY KEY,
  publicacion_id INTEGER NOT NULL REFERENCES publicaciones(id) ON DELETE CASCADE,
  usuario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  contenido_cifrado TEXT NOT NULL,
  creado_en TIMESTAMP NOT NULL DEFAULT NOW()
);

CREATE TABLE mensajes (
  id SERIAL PRIMARY KEY,
  remitente_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  destinatario_id INTEGER NOT NULL REFERENCES usuarios(id) ON DELETE CASCADE,
  contenido_cifrado TEXT NOT NULL,
  leido BOOLEAN NOT NULL DEFAULT FALSE,
  creado_en TIMESTAMP NOT NULL DEFAULT NOW(),
  CHECK (remitente_id <> destinatario_id)
);

CREATE INDEX idx_mensajes_destinatario ON mensajes (destinatario_id, creado_en);
CREATE INDEX idx_mensajes_remitente ON mensajes (remitente_id, creado_en);
