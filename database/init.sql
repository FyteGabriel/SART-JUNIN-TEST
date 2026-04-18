-- ═══════════════════════════════════════════════════════
-- SART-JUNÍN Database Schema v4.0
-- PostgreSQL + PostGIS
-- ═══════════════════════════════════════════════════════

-- Extensiones
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ─── TABLA: Incidentes ──────────────────────────────────
CREATE TABLE IF NOT EXISTS incidentes (
    id SERIAL PRIMARY KEY,
    tipo VARCHAR(100) NOT NULL,
    gravedad VARCHAR(50),
    latitud DOUBLE PRECISION,
    longitud DOUBLE PRECISION,
    estado VARCHAR(50) DEFAULT 'Activo',
    timestamp DOUBLE PRECISION,
    history JSON DEFAULT '[]',
    descripcion TEXT,
    foto_url VARCHAR(500),
    ai_analysis TEXT
);

-- ─── TABLA: Usuarios ────────────────────────────────────
CREATE TABLE IF NOT EXISTS usuarios (
    id SERIAL PRIMARY KEY,
    username VARCHAR(100) UNIQUE NOT NULL,
    password_hash VARCHAR(256) NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'citizen',
    activo BOOLEAN DEFAULT true,
    created_at DOUBLE PRECISION DEFAULT EXTRACT(EPOCH FROM NOW())
);

-- Usuarios por defecto (hash SHA-256 de contraseñas demo)
-- admin/adm123, brigada/bri123, monitor/mon123, almacen/alm123
INSERT INTO usuarios (username, password_hash, role) VALUES
  ('admin',   'fcef631eab0be0f69d940e737b136e0cbcf4f6f1de81f50822862002655af92e', 'admin'),
  ('brigada', '3e51eca176b8617dd3dbce4d9cba5a85cab5486ee3d399780d03a4516aeb7b19', 'brigada'),
  ('monitor', '6876a3e3c1302c02b121b2048a72dc6a3f50268792295bdaa618138a725bf22c', 'admin'),
  ('almacen', 'b6f302e5f60b08fa629dfd0ad5e15a84ef8a8fea5dc723140dd78aad94df1646', 'brigada')
ON CONFLICT (username) DO NOTHING;

-- ─── TABLA: Recursos de Inventario ─────────────────────
CREATE TABLE IF NOT EXISTS recursos_inventario (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    operativos INTEGER DEFAULT 0,
    total INTEGER DEFAULT 0,
    estado VARCHAR(50) DEFAULT 'Óptimo',
    ultima_revision VARCHAR(20),
    categoria VARCHAR(50) DEFAULT 'equipamiento'
);

INSERT INTO recursos_inventario (nombre, operativos, total, estado, ultima_revision, categoria) VALUES
  ('Motobombas Alivio',  16, 20, 'Óptimo',       '2026-04-10', 'equipamiento'),
  ('Camión Cisterna',     2,  2, 'Óptimo',        '2026-04-15', 'vehiculo'),
  ('Helicóptero Rescate', 0,  1, 'Mantenimiento', '2026-04-01', 'vehiculo'),
  ('Lanchas Neumáticas',  4,  8, 'Escaso',        '2026-04-12', 'vehiculo'),
  ('Carpas Refugio',    150,150, 'Óptimo',         '2026-04-18', 'refugio'),
  ('Kits de Trauma',     45, 60, 'Escaso',        '2026-04-17', 'medico'),
  ('Radios VHF',         18, 20, 'Óptimo',        '2026-04-16', 'equipamiento'),
  ('Generadores 5kW',     3,  4, 'Escaso',        '2026-04-14', 'equipamiento')
ON CONFLICT DO NOTHING;

-- ─── TABLA: Unidades de Brigada ─────────────────────────
CREATE TABLE IF NOT EXISTS unidades_brigada (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(150) NOT NULL,
    tipo VARCHAR(100),
    personal INTEGER DEFAULT 0,
    estado VARCHAR(50) DEFAULT 'En Base',
    lat DOUBLE PRECISION,
    lng DOUBLE PRECISION
);

INSERT INTO unidades_brigada (nombre, tipo, personal, estado, lat, lng) VALUES
  ('Grupo ALPHA (INC)', 'Incendios',    12, 'En Base',   -12.061, -75.202),
  ('Grupo BRAVO (RES)', 'Rescate',       8, 'En Base',   -12.058, -75.198),
  ('Def. Civil 01',     'Defensa Civil',22, 'Desplegado',-12.071, -75.195),
  ('Apoyo Táctico',     'Soporte',      10, 'Descanso',  -12.055, -75.205),
  ('Brigada Médica 01', 'Médica',        6, 'En Base',   -12.063, -75.200)
ON CONFLICT DO NOTHING;

-- ─── TABLA: Audit Log ───────────────────────────────────
CREATE TABLE IF NOT EXISTS audit_log (
    id SERIAL PRIMARY KEY,
    usuario VARCHAR(100) NOT NULL,
    accion VARCHAR(200) NOT NULL,
    incident_id INTEGER,
    timestamp DOUBLE PRECISION DEFAULT EXTRACT(EPOCH FROM NOW()),
    ip VARCHAR(50)
);

-- ─── TABLA: Zonas de Riesgo (PostGIS) ──────────────────
CREATE TABLE IF NOT EXISTS zonas_riesgo (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(150),
    nivel_riesgo VARCHAR(50),
    geom GEOMETRY(Polygon, 4326) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_zonas_riesgo_geom ON zonas_riesgo USING GIST (geom);

INSERT INTO zonas_riesgo (nombre, nivel_riesgo, geom) VALUES
  (
    'Zona Inundable El Tambo', 'Alto',
    ST_SetSRID(ST_GeomFromText('POLYGON((-75.21 -12.06, -75.20 -12.06, -75.20 -12.07, -75.21 -12.07, -75.21 -12.06))'), 4326)
  ),
  (
    'Zona Deslizamiento Huancayo Norte', 'Medio',
    ST_SetSRID(ST_GeomFromText('POLYGON((-75.19 -12.04, -75.18 -12.04, -75.18 -12.05, -75.19 -12.05, -75.19 -12.04))'), 4326)
  )
ON CONFLICT DO NOTHING;

-- ─── DATOS DE PRUEBA ────────────────────────────────────
INSERT INTO incidentes (tipo, gravedad, latitud, longitud, estado, timestamp, history, descripcion)
VALUES
  ('Desborde Río', 'Alta', -12.0651, -75.2058, 'Activo',
   EXTRACT(EPOCH FROM NOW()),
   '[{"estado":"Activo","fecha":0,"detalle":"Alerta generada por ciudadano"}]',
   'El río Mantaro desbordó cerca del puente Comuneros'),
  ('Deslizamiento', 'Media', -12.0720, -75.1950, 'Despachado',
   EXTRACT(EPOCH FROM NOW()) - 3600,
   '[{"estado":"Activo","fecha":0,"detalle":"Reporte ciudadano"}, {"estado":"Despachado","fecha":0,"detalle":"COER despachó brigada"}]',
   'Talud inestable en carretera Los Andes')
ON CONFLICT DO NOTHING;
