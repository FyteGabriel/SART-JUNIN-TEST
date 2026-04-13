-- Habilitar extensión PostGIS
CREATE EXTENSION IF NOT EXISTS postgis;

-- Tabla de incidentes
CREATE TABLE incidentes (
    id SERIAL PRIMARY KEY,
    tipo VARCHAR(100) NOT NULL,
    descripcion TEXT,
    fecha_reporte TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    geom GEOMETRY(Point, 4326) NOT NULL -- Coordenadas (longitud, latitud)
);

-- Crear índice espacial para búsquedas eficientes
CREATE INDEX idx_incidentes_geom ON incidentes USING GIST (geom);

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
INSERT INTO incidentes (tipo, geom) 
VALUES ('Desborde Río', ST_SetSRID(ST_MakePoint(-75.2058, -12.0651), 4326));

INSERT INTO zonas_riesgo (nombre, nivel_riesgo, geom)
VALUES (
    'Zona Inundable El Tambo',
    'Alto',
    ST_SetSRID(ST_GeomFromText('POLYGON((-75.21 -12.06, -75.20 -12.06, -75.20 -12.07, -75.21 -12.07, -75.21 -12.06))'), 4326)
);
