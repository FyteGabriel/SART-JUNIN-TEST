#!/bin/bash
# deploy.sh - Script de despliegue para SART-JUNIN en Ubuntu/Rocky Linux

echo "Iniciando despliegue de SART-JUNIN..."

# 1. Actualizar sistema e instalar dependencias base
echo "Instalando dependencias del sistema..."
sudo apt-get update && sudo apt-get install -y python3 python3-pip python3-venv nodejs npm postgresql postgis curl

# 2. Configurar Base de Datos
echo "Configurando PostgreSQL y PostGIS..."
sudo -u postgres psql -c "CREATE DATABASE sart_junin;"
sudo -u postgres psql -d sart_junin -c "CREATE EXTENSION IF NOT EXISTS postgis;"
sudo -u postgres psql -d sart_junin -f ./database/init.sql

# 3. Configurar Backend (FastAPI)
echo "Configurando entorno Python..."
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
# En producción, usar systemd para y gunicorn, aquí lo levantamos de fondo para prueba
nohup uvicorn main:app --host 0.0.0.0 --port 8000 &
cd ..

# 4. Configurar Frontend (React/Vite)
echo "Configurando Frontend de React..."
cd frontend
npm install
npm run build
# En producción, servir la carpeta dist/ con Nginx
npm run preview -- --host 0.0.0.0 --port 4173 &

echo "¡Despliegue completado! SART-JUNIN está corriendo."
echo "API Backend: http://localhost:8000"
echo "Frontend: http://localhost:4173"
