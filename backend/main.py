import os
import time
import json
import hashlib
import secrets
from datetime import datetime, timedelta
from typing import List, Dict, Any, Optional
from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect, Depends, Header, UploadFile, File
from fastapi.responses import JSONResponse
from pydantic import BaseModel
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import create_engine, Column, Integer, String, Float, JSON, Boolean, Text
from sqlalchemy.orm import sessionmaker, declarative_base, Session

DATABASE_URL = os.environ.get("DATABASE_URL", "sqlite:///./sart_local.db")
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False} if "sqlite" in DATABASE_URL else {}
)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()

# ─── MODELS ────────────────────────────────────────────────────────────────

class DBIncident(Base):
    __tablename__ = "incidentes"
    id = Column(Integer, primary_key=True, index=True)
    tipo = Column(String, index=True)
    gravedad = Column(String)
    latitud = Column(Float)
    longitud = Column(Float)
    estado = Column(String)
    timestamp = Column(Float)
    history = Column(JSON, default=list)
    descripcion = Column(Text, nullable=True)
    foto_url = Column(String, nullable=True)
    ai_analysis = Column(Text, nullable=True)

class DBUser(Base):
    __tablename__ = "usuarios"
    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    password_hash = Column(String)
    role = Column(String)  # admin, brigada, citizen
    activo = Column(Boolean, default=True)
    created_at = Column(Float, default=time.time)

class DBInventory(Base):
    __tablename__ = "recursos_inventario"
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String)
    operativos = Column(Integer)
    total = Column(Integer)
    estado = Column(String)  # Óptimo, Escaso, Mantenimiento
    ultima_revision = Column(String)
    categoria = Column(String)  # vehiculo, medico, equipamiento, refugio

class DBBrigade(Base):
    __tablename__ = "unidades_brigada"
    id = Column(Integer, primary_key=True, index=True)
    nombre = Column(String)
    tipo = Column(String)
    personal = Column(Integer)
    estado = Column(String)  # En Base, Desplegado, Descanso, En Camino
    lat = Column(Float, nullable=True)
    lng = Column(Float, nullable=True)

class DBAuditLog(Base):
    __tablename__ = "audit_log"
    id = Column(Integer, primary_key=True, index=True)
    usuario = Column(String)
    accion = Column(String)
    incident_id = Column(Integer, nullable=True)
    timestamp = Column(Float, default=time.time)
    ip = Column(String, nullable=True)

# Simple in-memory token store (production: use Redis or JWT library)
active_tokens: Dict[str, Dict] = {}

Base.metadata.create_all(bind=engine)

# ─── SEED DATA ─────────────────────────────────────────────────────────────

def hash_password(pw: str) -> str:
    return hashlib.sha256(pw.encode()).hexdigest()

def seed_data(db: Session):
    # Seed users
    if db.query(DBUser).count() == 0:
        users = [
            DBUser(username="admin", password_hash=hash_password("adm123"), role="admin"),
            DBUser(username="brigada", password_hash=hash_password("bri123"), role="brigada"),
            DBUser(username="monitor", password_hash=hash_password("mon123"), role="admin"),
            DBUser(username="almacen", password_hash=hash_password("alm123"), role="brigada"),
        ]
        db.add_all(users)

    # Seed inventory
    if db.query(DBInventory).count() == 0:
        items = [
            DBInventory(nombre="Motobombas Alivio", operativos=16, total=20, estado="Óptimo", ultima_revision="2026-04-10", categoria="equipamiento"),
            DBInventory(nombre="Camión Cisterna", operativos=2, total=2, estado="Óptimo", ultima_revision="2026-04-15", categoria="vehiculo"),
            DBInventory(nombre="Helicóptero Rescate", operativos=0, total=1, estado="Mantenimiento", ultima_revision="2026-04-01", categoria="vehiculo"),
            DBInventory(nombre="Lanchas Neumáticas", operativos=4, total=8, estado="Escaso", ultima_revision="2026-04-12", categoria="vehiculo"),
            DBInventory(nombre="Carpas Refugio", operativos=150, total=150, estado="Óptimo", ultima_revision="2026-04-18", categoria="refugio"),
            DBInventory(nombre="Kits de Trauma", operativos=45, total=60, estado="Escaso", ultima_revision="2026-04-17", categoria="medico"),
            DBInventory(nombre="Radios VHF", operativos=18, total=20, estado="Óptimo", ultima_revision="2026-04-16", categoria="equipamiento"),
            DBInventory(nombre="Generadores 5kW", operativos=3, total=4, estado="Escaso", ultima_revision="2026-04-14", categoria="equipamiento"),
        ]
        db.add_all(items)

    # Seed brigades
    if db.query(DBBrigade).count() == 0:
        brigades = [
            DBBrigade(nombre="Grupo ALPHA (INC)", tipo="Incendios", personal=12, estado="En Base", lat=-12.061, lng=-75.202),
            DBBrigade(nombre="Grupo BRAVO (RES)", tipo="Rescate", personal=8, estado="En Base", lat=-12.058, lng=-75.198),
            DBBrigade(nombre="Def. Civil 01", tipo="Defensa Civil", personal=22, estado="Desplegado", lat=-12.071, lng=-75.195),
            DBBrigade(nombre="Apoyo Táctico", tipo="Soporte", personal=10, estado="Descanso", lat=-12.055, lng=-75.205),
            DBBrigade(nombre="Brigada Médica 01", tipo="Médica", personal=6, estado="En Base", lat=-12.063, lng=-75.200),
        ]
        db.add_all(brigades)

    # Seed demo incidents
    if db.query(DBIncident).count() == 0:
        now = time.time()
        demo_incidents = [
            DBIncident(
                tipo="Desborde Río", gravedad="Alta",
                latitud=-12.0651, longitud=-75.2058, estado="Activo",
                timestamp=now - 3600,
                history=[{"estado": "Activo", "fecha": now - 3600, "detalle": "Alerta generada por ciudadano"}],
                descripcion="El río Mantaro desbordó cerca del puente Comuneros. Zonas bajas inundadas."
            ),
            DBIncident(
                tipo="Deslizamiento", gravedad="Media",
                latitud=-12.0720, longitud=-75.1950, estado="Despachado",
                timestamp=now - 7200,
                history=[
                    {"estado": "Activo", "fecha": now - 7200, "detalle": "Reporte de ciudadano"},
                    {"estado": "Despachado", "fecha": now - 5400, "detalle": "COER ha despachado brigada de emergencia"},
                ],
                descripcion="Talud inestable en carretera Los Andes km 12."
            ),
            DBIncident(
                tipo="Incendio", gravedad="Alta",
                latitud=-12.0580, longitud=-75.2100, estado="En Camino",
                timestamp=now - 1800,
                history=[
                    {"estado": "Activo", "fecha": now - 1800, "detalle": "Reporte de ciudadano"},
                    {"estado": "Despachado", "fecha": now - 1500, "detalle": "COER ha despachado brigada de emergencia"},
                    {"estado": "En Camino", "fecha": now - 900, "detalle": "Brigada aceptó misión y se moviliza al lugar"},
                ],
                descripcion="Incendio estructural en av. Huancavelica."
            ),
            DBIncident(
                tipo="Sismo", gravedad="Baja",
                latitud=-12.0490, longitud=-75.2200, estado="Atendido",
                timestamp=now - 86400,
                history=[
                    {"estado": "Activo", "fecha": now - 86400, "detalle": "Reporte de ciudadano"},
                    {"estado": "Despachado", "fecha": now - 84600, "detalle": "COER ha despachado brigada de emergencia"},
                    {"estado": "Atendido", "fecha": now - 82800, "detalle": "Emergencia resuelta con éxito en campo"},
                ],
                descripcion="Sismo leve M3.2. Sin daños estructurales confirmados."
            ),
        ]
        db.add_all(demo_incidents)

    db.commit()

# Run seed
with SessionLocal() as db:
    seed_data(db)

# ─── APP ───────────────────────────────────────────────────────────────────

app = FastAPI(title="SART-JUNIN API", version="4.0.0")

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

def get_current_user(authorization: Optional[str] = Header(None)) -> Optional[Dict]:
    """Extract user from Bearer token. Returns None if no/invalid token."""
    if not authorization or not authorization.startswith("Bearer "):
        return None
    token = authorization.split(" ", 1)[1]
    return active_tokens.get(token)

def require_admin(authorization: Optional[str] = Header(None)) -> Dict:
    user = get_current_user(authorization)
    if not user or user["role"] != "admin":
        raise HTTPException(status_code=403, detail="Requiere rol administrador")
    return user

def log_audit(db: Session, usuario: str, accion: str, incident_id: Optional[int] = None):
    entry = DBAuditLog(usuario=usuario, accion=accion, incident_id=incident_id, timestamp=time.time())
    db.add(entry)
    db.commit()

# ─── WEBSOCKET MANAGER ─────────────────────────────────────────────────────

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

# ─── SCHEMAS ───────────────────────────────────────────────────────────────

class LoginRequest(BaseModel):
    username: str
    password: str

class IncidentCreate(BaseModel):
    tipo: str
    gravedad: str
    latitud: float
    longitud: float
    descripcion: Optional[str] = None

class IncidentResponse(BaseModel):
    id: int
    tipo: str
    gravedad: str
    latitud: float
    longitud: float
    estado: str
    timestamp: float
    history: List[Dict[str, Any]]
    descripcion: Optional[str] = None
    foto_url: Optional[str] = None
    ai_analysis: Optional[str] = None

class StatusUpdate(BaseModel):
    status: str

class InventoryUpdate(BaseModel):
    operativos: int
    estado: str
    ultima_revision: Optional[str] = None

class BrigadeStatusUpdate(BaseModel):
    estado: str
    lat: Optional[float] = None
    lng: Optional[float] = None

# ─── AUTH ENDPOINTS ────────────────────────────────────────────────────────

@app.post("/api/auth/login")
def login(req: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(DBUser).filter(DBUser.username == req.username, DBUser.activo == True).first()
    if not user or user.password_hash != hash_password(req.password):
        raise HTTPException(status_code=401, detail="Credenciales incorrectas")
    token = secrets.token_hex(32)
    active_tokens[token] = {"username": user.username, "role": user.role, "id": user.id}
    log_audit(db, user.username, "LOGIN")
    return {"token": token, "username": user.username, "role": user.role}

@app.post("/api/auth/logout")
def logout(authorization: Optional[str] = Header(None)):
    if authorization and authorization.startswith("Bearer "):
        token = authorization.split(" ", 1)[1]
        active_tokens.pop(token, None)
    return {"ok": True}

# ─── WEBSOCKET ─────────────────────────────────────────────────────────────

@app.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)

# ─── INCIDENT ENDPOINTS ────────────────────────────────────────────────────

def format_incident(i: DBIncident) -> dict:
    return {
        "id": i.id, "tipo": i.tipo, "gravedad": i.gravedad,
        "latitud": i.latitud, "longitud": i.longitud,
        "estado": i.estado, "timestamp": i.timestamp,
        "history": i.history or [],
        "descripcion": i.descripcion,
        "foto_url": i.foto_url,
        "ai_analysis": i.ai_analysis,
    }

@app.get("/api/incidents", response_model=List[IncidentResponse])
def get_incidents(db: Session = Depends(get_db)):
    return [format_incident(i) for i in db.query(DBIncident).all()]

@app.post("/api/incidents", response_model=IncidentResponse)
async def create_incident(
    incident: IncidentCreate,
    db: Session = Depends(get_db),
    authorization: Optional[str] = Header(None)
):
    current_time = time.time()
    user = get_current_user(authorization)
    reporter = user["username"] if user else "ciudadano"
    hist_entry = [{"estado": "Activo", "fecha": current_time, "detalle": f"Alerta generada por {reporter}"}]

    db_inc = DBIncident(
        tipo=incident.tipo, gravedad=incident.gravedad,
        latitud=incident.latitud, longitud=incident.longitud,
        estado="Activo", timestamp=current_time,
        history=hist_entry, descripcion=incident.descripcion,
    )
    db.add(db_inc)
    db.commit()
    db.refresh(db_inc)

    res = format_incident(db_inc)
    await manager.broadcast(json.dumps({"type": "NEW_INCIDENT", "data": res}))
    log_audit(db, reporter, f"CREATE_INCIDENT tipo={incident.tipo}", db_inc.id)
    return res

@app.patch("/api/incidents/{incident_id}/status", response_model=IncidentResponse)
async def update_status(
    incident_id: int, update: StatusUpdate,
    db: Session = Depends(get_db),
    authorization: Optional[str] = Header(None)
):
    db_inc = db.query(DBIncident).filter(DBIncident.id == incident_id).first()
    if not db_inc:
        raise HTTPException(status_code=404, detail="Incidente no encontrado")

    db_inc.estado = update.status
    current_time = time.time()
    detalle_map = {
        "Despachado": "COER ha despachado brigada de emergencia",
        "En Camino": "Brigada aceptó misión y se moviliza al lugar",
        "Atendido": "Emergencia resuelta con éxito en campo",
    }
    new_history = list(db_inc.history) if db_inc.history else []
    new_history.append({"estado": update.status, "fecha": current_time, "detalle": detalle_map.get(update.status, update.status)})
    db_inc.history = new_history
    db.commit()
    db.refresh(db_inc)

    res = format_incident(db_inc)
    await manager.broadcast(json.dumps({"type": "STATUS_UPDATE", "data": res}))
    user = get_current_user(authorization)
    log_audit(db, user["username"] if user else "system", f"STATUS→{update.status}", incident_id)
    return res

# ─── INVENTORY ENDPOINTS ────────────────────────────────────────────────────

@app.get("/api/inventory")
def get_inventory(db: Session = Depends(get_db)):
    return db.query(DBInventory).all()

@app.patch("/api/inventory/{item_id}")
def update_inventory(
    item_id: int, update: InventoryUpdate,
    db: Session = Depends(get_db),
    user: Dict = Depends(require_admin)
):
    item = db.query(DBInventory).filter(DBInventory.id == item_id).first()
    if not item:
        raise HTTPException(status_code=404, detail="Recurso no encontrado")
    item.operativos = update.operativos
    item.estado = update.estado
    if update.ultima_revision:
        item.ultima_revision = update.ultima_revision
    db.commit()
    db.refresh(item)
    log_audit(db, user["username"], f"UPDATE_INVENTORY id={item_id}")
    return item

# ─── BRIGADE ENDPOINTS ─────────────────────────────────────────────────────

@app.get("/api/brigades")
def get_brigades(db: Session = Depends(get_db)):
    return db.query(DBBrigade).all()

@app.patch("/api/brigades/{brigade_id}/status")
def update_brigade_status(
    brigade_id: int, update: BrigadeStatusUpdate,
    db: Session = Depends(get_db),
    user: Dict = Depends(require_admin)
):
    brigade = db.query(DBBrigade).filter(DBBrigade.id == brigade_id).first()
    if not brigade:
        raise HTTPException(status_code=404, detail="Brigada no encontrada")
    brigade.estado = update.estado
    if update.lat: brigade.lat = update.lat
    if update.lng: brigade.lng = update.lng
    db.commit()
    db.refresh(brigade)
    return brigade

# ─── ANALYTICS ENDPOINT ────────────────────────────────────────────────────

@app.get("/api/analytics")
def get_analytics(db: Session = Depends(get_db)):
    incidents = db.query(DBIncident).all()
    total = len(incidents)
    atendidos = sum(1 for i in incidents if i.estado == "Atendido")
    activos = sum(1 for i in incidents if i.estado == "Activo")

    # Time-to-resolve calculation
    response_times = []
    for inc in incidents:
        hist = inc.history or []
        activo_t = next((h["fecha"] for h in hist if h["estado"] == "Activo"), None)
        atendido_t = next((h["fecha"] for h in hist if h["estado"] == "Atendido"), None)
        if activo_t and atendido_t:
            response_times.append((atendido_t - activo_t) / 60)

    avg_response = round(sum(response_times) / len(response_times), 1) if response_times else 0

    # Por tipo
    tipo_counts: Dict[str, int] = {}
    for i in incidents:
        tipo_counts[i.tipo] = tipo_counts.get(i.tipo, 0) + 1
    por_tipo = [{"tipo": k, "count": v} for k, v in tipo_counts.items()]

    # Por día (últimos 7 días)
    now = time.time()
    por_dia = []
    for day_offset in range(6, -1, -1):
        day_start = now - (day_offset + 1) * 86400
        day_end = now - day_offset * 86400
        count = sum(1 for i in incidents if day_start <= i.timestamp < day_end)
        date_str = datetime.fromtimestamp(day_end).strftime("%d/%m")
        por_dia.append({"fecha": date_str, "count": count})

    # Por gravedad
    gravedad_colors = {"Alta": "#dc2626", "Media": "#d97706", "Baja": "#16a34a"}
    gravedad_counts: Dict[str, int] = {}
    for i in incidents:
        gravedad_counts[i.gravedad] = gravedad_counts.get(i.gravedad, 0) + 1
    por_gravedad = [{"gravedad": k, "count": v, "fill": gravedad_colors.get(k, "#64748b")} for k, v in gravedad_counts.items()]

    return {
        "totalIncidentes": total,
        "atendidos": atendidos,
        "activos": activos,
        "tiempoPromedioRespuesta": avg_response,
        "incidentesPorTipo": por_tipo,
        "incidentesPorDia": por_dia,
        "incidentesPorGravedad": por_gravedad,
    }

# ─── AUDIT LOG ENDPOINT ────────────────────────────────────────────────────

@app.get("/api/audit")
def get_audit_log(
    db: Session = Depends(get_db),
    user: Dict = Depends(require_admin)
):
    entries = db.query(DBAuditLog).order_by(DBAuditLog.timestamp.desc()).limit(100).all()
    return [{"id": e.id, "usuario": e.usuario, "accion": e.accion,
             "incident_id": e.incident_id, "timestamp": e.timestamp} for e in entries]

# ─── HEALTH CHECK ──────────────────────────────────────────────────────────

@app.get("/health")
def health():
    return {"status": "ok", "version": "4.0.0", "time": time.time()}
