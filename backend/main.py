import os
import time
import json
from typing import List, Dict, Any
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect, Depends
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, Column, Integer, String, Float, JSON
from sqlalchemy.orm import sessionmaker, declarative_base, Session

DATABASE_URL = os.environ.get("DATABASE_URL", "sqlite:///./sart_local.db")
# If using postgres, we might need psycopg2 which was in requirements
engine = create_engine(DATABASE_URL, connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {})
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

class DBIncident(Base):
    __tablename__ = "incidentes"
    id = Column(Integer, primary_key=True, index=True)
    tipo = Column(String, index=True)
    gravedad = Column(String)
    latitud = Column(Float)
    longitud = Column(Float)
    estado = Column(String)
    timestamp = Column(Float)
    history = Column(JSON, default=list) # Store timeline logs

Base.metadata.create_all(bind=engine)

app = FastAPI(title="SART-JUNIN API", version="3.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()

class ConnectionManager:
    def __init__(self):
        self.active_connections: List[WebSocket] = []
    async def connect(self, websocket: WebSocket):
        await websocket.accept()
        self.active_connections.append(websocket)
    def disconnect(self, websocket: WebSocket):
        if websocket in self.active_connections:
            self.active_connections.remove(websocket)
    async def broadcast(self, message: str):
        for connection in list(self.active_connections):
            try:
                await connection.send_text(message)
            except Exception:
                self.disconnect(connection)

manager = ConnectionManager()

class IncidentCreate(BaseModel):
    tipo: str
    gravedad: str
    latitud: float
    longitud: float

class IncidentResponse(IncidentCreate):
    id: int
    estado: str
    timestamp: float
    history: List[Dict[str, Any]]

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)

@app.get("/api/incidents", response_model=List[IncidentResponse])
def get_incidents(db: Session = Depends(get_db)):
    incs = db.query(DBIncident).all()
    # Ensure history is always a list
    return [{"id": i.id, "tipo": i.tipo, "gravedad": i.gravedad, "latitud": i.latitud, "longitud": i.longitud, "estado": i.estado, "timestamp": i.timestamp, "history": i.history or []} for i in incs]

@app.post("/api/incidents", response_model=IncidentResponse)
async def create_incident(incident: IncidentCreate, db: Session = Depends(get_db)):
    if not incident.latitud or not incident.longitud:
        raise HTTPException(status_code=400, detail="Coordenadas inválidas")
    
    current_time = time.time()
    hist_entry = [{"estado": "Activo", "fecha": current_time, "detalle": "Alerta generada por ciudadano"}]
    
    db_inc = DBIncident(
        tipo=incident.tipo,
        gravedad=incident.gravedad,
        latitud=incident.latitud,
        longitud=incident.longitud,
        estado="Activo",
        timestamp=current_time,
        history=hist_entry
    )
    db.add(db_inc)
    db.commit()
    db.refresh(db_inc)
    
    res = {"id": db_inc.id, "tipo": db_inc.tipo, "gravedad": db_inc.gravedad, "latitud": db_inc.latitud, "longitud": db_inc.longitud, "estado": db_inc.estado, "timestamp": db_inc.timestamp, "history": db_inc.history}
    await manager.broadcast(json.dumps({"type": "NEW_INCIDENT", "data": res}))
    return res

class StatusUpdate(BaseModel):
    status: str

@app.patch("/api/incidents/{incident_id}/status", response_model=IncidentResponse)
async def update_incident_status(incident_id: int, update: StatusUpdate, db: Session = Depends(get_db)):
    db_inc = db.query(DBIncident).filter(DBIncident.id == incident_id).first()
    if not db_inc:
        raise HTTPException(status_code=404, detail="Incidente no encontrado")
    
    db_inc.estado = update.status
    current_time = time.time()
    
    detalle = ""
    if update.status == "Despachado": detalle = "COER ha despachado brigada"
    elif update.status == "En Camino": detalle = "Brigada aceptó y se moviliza"
    elif update.status == "Atendido": detalle = "Emergencia resuelta en campo"
    
    # SQLite JSON trick requires making a new list
    new_history = list(db_inc.history) if db_inc.history else []
    new_history.append({"estado": update.status, "fecha": current_time, "detalle": detalle})
    db_inc.history = new_history
    
    db.commit()
    db.refresh(db_inc)
    
    res = {"id": db_inc.id, "tipo": db_inc.tipo, "gravedad": db_inc.gravedad, "latitud": db_inc.latitud, "longitud": db_inc.longitud, "estado": db_inc.estado, "timestamp": db_inc.timestamp, "history": db_inc.history}
    await manager.broadcast(json.dumps({"type": "STATUS_UPDATE", "data": res}))
    return res
