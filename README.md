# SART-JUNIN - Sistema de Alerta y Respuesta Temprana

SART-JUNIN es una plataforma web orientada a la gestión de emergencias geolocalizadas. Permite visualizar incidentes en tiempo real y coordinar despachos desde un centro de control.

## Estructura del Proyecto

- `frontend/`: Aplicación React + Vite con Leaflet.js
- `backend/`: API RESTful con FastAPI (Python)
- `database/`: Scripts de inicialización para PostgreSQL y PostGIS
- `deploy.sh`: Script de despliegue automatizado para entornos Rocky Linux / Ubuntu Server.

## Requisitos Previos

- Node.js (18+ recomendado)
- Python 3.10+
- PostgreSQL 13+ con extensión PostGIS

## Ejecución en Local (Desarrollo)

### 1. Levantar el Backend (FastAPI)
Abre un terminal en la carpeta raíz y ejecuta:
```bash
cd backend
python -m venv venv
# En windows: venv\Scripts\activate
# En Linux/Mac: source venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --reload --host 0.0.0.0 --port 8000
```
La API estará disponible en `http://localhost:8000`. Puedes acceder a Swagger UI en `http://localhost:8000/docs`.

### 2. Levantar el Frontend (React)
Abre otro terminal:
```bash
cd frontend
npm install
npm run dev
```
El portal web estará disponible en `http://localhost:5173`.

### 3. Base de datos
Si deseas probar la persistencia real, monta el esquema ejecutando el archivo `database/init.sql` en tu instancia de PostgreSQL. El MVP de FastAPI usa una base de datos en memoria para propósitos de prueba rápida.

## Despliegue en Producción
Se provee un script `deploy.sh` configurado para distribuciones Linux.
```bash
chmod +x deploy.sh
./deploy.sh
```
