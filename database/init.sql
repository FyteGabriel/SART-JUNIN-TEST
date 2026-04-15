-- Habilitar extensión PostGIS
CREATE EXTENSION IF NOT EXISTS postgis;

-- Tabla de incidentes (Coincide con SQLAlchemy DBIncident)
CREATE TABLE incidentes (
    id SERIAL PRIMARY KEY,
    tipo VARCHAR(100) NOT NULL,
    gravedad VARCHAR(50),
    latitud DOUBLE PRECISION,
    longitud DOUBLE PRECISION,
    estado VARCHAR(50),
    timestamp DOUBLE PRECISION,
    history JSON
);

-- Tabla de zonas de riesgo (polígonos)
CREATE TABLE zonas_riesgo (
    id SERIAL PRIMARY KEY,
    nombre VARCHAR(150),
    nivel_riesgo VARCHAR(50),
    geom GEOMETRY(Polygon, 4326) NOT NULL
);

-- Crear índice espacial
CREATE INDEX idx_zonas_riesgo_geom ON zonas_riesgo USING GIST (geom);

-- Insertar datos de prueba
INSERT INTO incidentes (tipo, gravedad, latitud, longitud, estado, timestamp, history) 
VALUES ('Desborde Río', 'Alta', -12.0651, -75.2058, 'Activo', EXTRACT(EPOCH FROM NOW()), '[]');

INSERT INTO zonas_riesgo (nombre, nivel_riesgo, geom)
VALUES (
    'Zona Inundable El Tambo',
    'Alto',
    ST_SetSRID(ST_GeomFromText('POLYGON((-75.21 -12.06, -75.20 -12.06, -75.20 -12.07, -75.21 -12.07, -75.21 -12.06))'), 4326)
);
