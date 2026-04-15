import React, { useState, useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polygon, useMapEvents, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import {
  AlertCircle, ShieldAlert, CheckCircle2, Activity, LogOut,
  Radio, Map as MapIcon, BarChart2, Truck, MapPin, Package, HardHat
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import type { UserRole } from './types';
import LoginPage from './components/LoginPage';
import WeatherWidget from './components/WeatherWidget';
import { useWebsocketsAndIncidents } from './hooks/useWebSocket';

const API_URL = import.meta.env.VITE_API_URL || `http://${window.location.hostname}:8000/api/incidents`;
const CENTER_JUNIN: [number, number] = [-12.06, -75.20];
const FLOOD_ZONE: [number, number][] = [
  [-12.05, -75.21], [-12.05, -75.19], [-12.07, -75.19], [-12.07, -75.21]
];

function getDistanceFromLatLonInKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371; 
  const dLat = (lat2 - lat1) * (Math.PI / 180);  
  const dLon = (lon2 - lon1) * (Math.PI / 180); 
  const a = Math.sin(dLat/2)*Math.sin(dLat/2) + Math.cos(lat1*Math.PI/180)*Math.cos(lat2*Math.PI/180)*Math.sin(dLon/2)*Math.sin(dLon/2); 
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a)); 
  return R * c; 
}

const createCustomIcon = (gravedad: string, isPlacing = false) => {
  const colors: Record<string, string> = { Alta: '#dc2626', Media: '#d97706', Baja: '#16a34a' };
  const color = colors[gravedad] || '#64748b';
  const pulse = gravedad === 'Alta' && !isPlacing;
  return L.divIcon({
    html: `<div class="pin-wrap ${isPlacing ? 'placing' : ''}">
      <div class="pin-body ${pulse ? 'pin-pulse' : ''}" style="background:${color};">
        <div class="pin-dot"></div>
      </div><div class="pin-shadow"></div>
    </div>`,
    className: '',
    iconSize: [28, 36], iconAnchor: [14, 36], popupAnchor: [0, -38],
  });
};

const MapClickHandler = ({ active, onMapClick }: { active: boolean; onMapClick: (lat: number, lng: number) => void }) => {
  useMapEvents({ click: (e) => { if (active) onMapClick(e.latlng.lat, e.latlng.lng); } }); return null;
};

// Component to fly the map automatically
const FlyToIncident = ({ target }: { target: {lat: number, lng: number} | null }) => {
  const map = useMap();
  useEffect(() => {
    if (target) {
      map.flyTo([target.lat, target.lng], 16, { animate: true, duration: 1.5 });
    }
  }, [target, map]);
  return null;
};

function App() {
  const [role, setRole] = useState<UserRole>(null);
  const [activeTab, setActiveTab] = useState<'map' | 'stats' | 'brigades' | 'inventory'>('map');
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  
  const [reportCoords, setReportCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [formData, setFormData] = useState({ tipo: 'Deslizamiento', gravedad: 'Media' });

  // Currently selected incident for flying to and showing history
  const [selectedIncidentId, setSelectedIncidentId] = useState<number | null>(null);

  const { incidents, updateStatus } = useWebsocketsAndIncidents(API_URL);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);

  const showError = (msg: string) => { setErrorMsg(msg); setTimeout(() => setErrorMsg(''), 4000); };
  const showSuccess = (msg: string) => { setSuccessMsg(msg); setTimeout(() => setSuccessMsg(''), 3000); };

  useEffect(() => {
    if (role === 'citizen') {
      navigator.geolocation.getCurrentPosition(
        (pos) => { setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }); showSuccess("Ubicación GPS sincronizada."); },
        () => { showError("GPS bloqueado o no disponible: Vista global."); }
      );
    }
  }, [role]);

  const displayIncidents = useMemo(() => {
    if (role === 'admin') return incidents;
    if (role === 'brigada') return incidents.filter(i => ['Despachado', 'En Camino'].includes(i.estado));
    if (userLocation) {
      return incidents.filter(i => getDistanceFromLatLonInKm(userLocation.lat, userLocation.lng, i.latitud, i.longitud) <= 15.0 && i.estado !== 'Atendido');
    }
    return incidents.filter(i => i.estado !== 'Atendido');
  }, [incidents, role, userLocation]);

  if (role === null) return <LoginPage onLogin={setRole} />;

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportCoords) return;
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tipo: formData.tipo, gravedad: formData.gravedad, latitud: reportCoords.lat, longitud: reportCoords.lng }),
      });
      if (res.ok) { setReportCoords(null); showSuccess('Alerta emitida.'); }
      else { showError('No se pudo enviar el reporte.'); }
    } catch { showError('Error de red al enviar el reporte.'); }
  };

  const selectedIncTarget = incidents.find(i => i.id === selectedIncidentId) ? 
    {lat: incidents.find(i => i.id === selectedIncidentId)!.latitud, lng: incidents.find(i => i.id === selectedIncidentId)!.longitud} : null;

  return (
    <div className="app-root">
      {errorMsg && <div className="toast toast-error"><AlertCircle size={15} /> {errorMsg}</div>}
      {successMsg && <div className="toast toast-success"><CheckCircle2 size={15} /> {successMsg}</div>}

      <nav className="topnav">
        <div className="topnav-brand">
          <ShieldAlert size={20} strokeWidth={2.5} className="brand-icon" />
          <span className="brand-name">SART-JUNIN</span>
          {role === 'admin' && <span className="admin-badge">COER Admin</span>}
          {role === 'brigada' && <span className="admin-badge" style={{background:'#d97706'}}>Brigada</span>}
        </div>
        <div className="topnav-center"><WeatherWidget lat={CENTER_JUNIN[0]} lng={CENTER_JUNIN[1]} compact /></div>
        <div className="topnav-actions">
          <div className="status-dot-wrap">
            <span className="status-dot" style={{background:'#10b981', boxShadow:'0 0 0 2px rgba(16,185,129,.25)'}} />
            <span className="status-label">En Línea</span>
          </div>
          <button className="logout-btn" onClick={() => { setRole(null); setUserLocation(null); setReportCoords(null); }} title="Salir"><LogOut size={16} /></button>
        </div>
      </nav>

      <div className="dashboard-body">

        {/* ─── ADMIN SIDEBAR ─── */}
        {role === 'admin' && (
          <aside className="sidebar">
            <div className="sidebar-tabs">
              {([['map', MapIcon, 'Supervisión'], ['stats', BarChart2, 'Metadatos'], ['inventory', Package, 'Recursos'], ['brigades', HardHat, 'Brigadas']] as const).map(([tab, Icon, label]) => (
                <button key={tab} className={`stab ${activeTab === tab ? 'active' : ''}`} onClick={() => setActiveTab(tab)}>
                  <Icon size={16} /> {label}
                </button>
              ))}
            </div>

            {activeTab === 'map' && (
              <div className="tab-content">
                <WeatherWidget lat={CENTER_JUNIN[0]} lng={CENTER_JUNIN[1]} />
                <div className="section-header mt16"><h3>Pendientes de COER</h3></div>
                <ul className="inc-list">
                  {incidents.filter(i => i.estado === 'Activo').map(inc => (
                    <li key={inc.id} className="inc-item" style={{flexDirection: 'column', alignItems:'stretch'}} onClick={() => setSelectedIncidentId(inc.id)}>
                      <div style={{display:'flex', gap:'10px', alignItems:'center'}}>
                        <div className="inc-dot" style={{ background: { Alta: '#dc2626', Media: '#d97706', Baja: '#16a34a' }[inc.gravedad] }} />
                        <div className="inc-info">
                          <strong>{inc.tipo} <span className={`badge-sm ${inc.gravedad.toLowerCase()}`}>{inc.gravedad}</span></strong>
                          <small>ID:{inc.id} · {formatDistanceToNow(inc.timestamp * 1000, {addSuffix:true, locale: es})}</small>
                        </div>
                      </div>
                      <button className="action-btn primary" style={{marginTop:'8px', padding:'8px'}} 
                        onClick={(e) => { e.stopPropagation(); updateStatus(inc.id, 'Despachado'); showSuccess(`Despachado #${inc.id}`); }}>
                        <Radio size={14} /> Despachar Brigada
                      </button>
                    </li>
                  ))}
                  {incidents.filter(i => i.estado === 'Activo').length === 0 && <p className="inc-empty">Bandeja limpia.</p>}
                </ul>

                <div className="section-header mt16"><h3>En Atención</h3></div>
                <ul className="inc-list">
                  {incidents.filter(i => ['Despachado', 'En Camino'].includes(i.estado)).map(inc => (
                    <li key={inc.id} className="inc-item cursor-pointer" onClick={() => setSelectedIncidentId(inc.id)}>
                      <Truck size={16} color="#d97706" />
                      <div className="inc-info">
                        <strong>{inc.tipo} <span style={{fontSize:'0.65rem', color:'#d97706'}}>({inc.estado})</span></strong>
                      </div>
                      <button className="btn-resolve" onClick={(e) => { e.stopPropagation(); updateStatus(inc.id, 'Atendido')} }>
                        <CheckCircle2 size={18} />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {activeTab === 'inventory' && (
               <div className="tab-content">
                  <div className="section-header"><h3>Inventario de Equipos (Mock)</h3></div>
                  <div className="table-container">
                    <div className="table-header"><span>Recurso</span><span>Op.</span><span>Status</span></div>
                    <div className="table-row"><span>Motobombas Alivio</span><span>16/20</span><span className="stat-good">Óptimo</span></div>
                    <div className="table-row"><span>Camión Cisterna</span><span>2/2</span><span className="stat-good">Óptimo</span></div>
                    <div className="table-row"><span>Helicóptero Rescate</span><span>0/1</span><span className="stat-err">Mantenim.</span></div>
                    <div className="table-row"><span>Lanchas Neumáticas</span><span>4/8</span><span className="stat-warn">Escaso</span></div>
                    <div className="table-row"><span>Carpas Refugio</span><span>150</span><span className="stat-good">Óptimo</span></div>
                    <div className="table-row"><span>Kits Traumas</span><span>45</span><span className="stat-warn">Revisar</span></div>
                  </div>
               </div>
            )}

            {activeTab === 'brigades' && (
               <div className="tab-content">
                  <div className="section-header"><h3>Unidades de Base (Mock)</h3></div>
                  <div className="table-container">
                    <div className="table-header"><span>Unidad</span><span>Tropa</span><span>Estado</span></div>
                    <div className="table-row"><span>Grupo ALPHA (INC)</span><span>12h</span><span className="stat-good">En Base</span></div>
                    <div className="table-row"><span>Grupo BRAVO (RES)</span><span>8h</span><span className="stat-good">En Base</span></div>
                    <div className="table-row"><span>Def. Civil 01</span><span>22h</span><span className="stat-warn">Desplegado</span></div>
                    <div className="table-row"><span>Apoyo Táctico</span><span>10h</span><span className="stat-err">Descanso</span></div>
                  </div>
               </div>
            )}
          </aside>
        )}

        {/* ─── CITIZEN / BRIGADA LAYOUT ─── */}
        <div className="citizen-layout" style={{flex: 1, position: 'relative'}}>
          
          <main className="map-area">
            <MapContainer center={userLocation ? [userLocation.lat, userLocation.lng] : CENTER_JUNIN} zoom={14} style={{ height: '100%', width: '100%' }} zoomControl={false}>
              <TileLayer url="https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png" attribution="&copy; CARTO" />
              <MapClickHandler active={role === 'citizen'} onMapClick={(lat, lng) => setReportCoords({ lat, lng })} />
              
              <FlyToIncident target={selectedIncTarget} />

              <Polygon positions={FLOOD_ZONE} pathOptions={{ color: '#3b82f6', fillColor: '#3b82f6', fillOpacity: 0.12, weight: 1.5, dashArray: '6 4' }}>
                <Popup><strong>Zona Inundable Referencial</strong></Popup>
              </Polygon>

              {role === 'citizen' && userLocation && (
                <Marker position={[userLocation.lat, userLocation.lng]}
                  icon={L.divIcon({ html: '<div style="background:#2563eb; width:16px; height:16px; border-radius:50%; border:3px solid white; box-shadow:0 0 10px rgba(0,0,0,0.3)"></div>', className: ''})} />
              )}

              {displayIncidents.map(inc => (
                <Marker key={inc.id} position={[inc.latitud, inc.longitud]} icon={createCustomIcon(inc.gravedad)}
                  eventHandlers={{ click: () => setSelectedIncidentId(inc.id) }}>
                </Marker>
              ))}

              {reportCoords && role === 'citizen' && (
                <Marker position={[reportCoords.lat, reportCoords.lng]} icon={createCustomIcon(formData.gravedad, true)} />
              )}
            </MapContainer>

            {/* Float form for Citizen report */}
            {role === 'citizen' && (
              <div className="map-overlay-citizen" style={{right: '400px'}}>
                {!reportCoords ? (
                  <div className="hint-pill">
                    <Activity size={14} /> Haz clic en el mapa para reportar una emergencia
                  </div>
                ) : (
                  <form className="floating-report" onSubmit={handleReportSubmit}>
                    <div className="fr-header"><h3>📍 Nueva Alerta</h3><button type="button" className="fr-close" onClick={() => setReportCoords(null)}>✕</button></div>
                    <div className="fr-group"><label>Tipo de Emergencia</label><select value={formData.tipo} onChange={e => setFormData({ ...formData, tipo: e.target.value })}><option>Deslizamiento</option><option>Inundación</option><option>Sismo</option><option>Accidente</option><option>Incendio</option></select></div>
                    <div className="fr-group"><label>Gravedad</label><div className="severity-pills">{(['Baja', 'Media', 'Alta'] as const).map(g => (<button key={g} type="button" className={`sev-pill sev-${g.toLowerCase()} ${formData.gravedad === g ? 'selected' : ''}`} onClick={() => setFormData({ ...formData, gravedad: g })}>{g}</button>))}</div></div>
                    <button type="submit" className="fr-submit">Emitir Alerta al COER →</button>
                  </form>
                )}
              </div>
            )}
          </main>

          {/* RIGHT SIDE CITIZEN OR BRIGADA BAR */}
          {(role === 'citizen' || role === 'brigada') && (
            <aside className="citizen-sidebar">
              <div className="citizen-sidebar-header">
                <h2>{role === 'brigada' ? <><Truck size={20} color="#d97706" /> Misiones Asignadas</> : <><MapPin size={20} color="#6366f1" /> Alertas Cercanas</>}</h2>
                <p style={{fontSize:'0.8rem', color:'#6b7280', marginTop:'4px'}}>
                  {role === 'brigada' ? 'Tus casos a atender.' : 'A 15km a la redonda de tu posición.'}
                </p>
              </div>
              <div className="citizen-alerts-list">
                {displayIncidents.length === 0 && <p className="inc-empty">{role === 'brigada' ? "Sin misiones pendientes." : "Tu zona está segura. 🛡️"}</p>}
                
                {displayIncidents.map(inc => {
                  const isSelected = selectedIncidentId === inc.id;
                  return (
                    <div className={`citizen-alert-card ${isSelected ? 'selected' : ''}`} key={inc.id} onClick={() => setSelectedIncidentId(isSelected ? null : inc.id)}>
                      <div style={{display:'flex', justifyContent: 'space-between', alignItems:'flex-start'}}>
                        <div>
                          <strong style={{display:'block', fontSize:'0.95rem'}}>{inc.tipo}</strong>
                          <span className={`badge-sm ${inc.gravedad.toLowerCase()}`}>{inc.gravedad}</span>
                        </div>
                        <span className="tag tag-active" style={{background: 'transparent', border:'1px solid #e5e7eb', color:'#374151'}}>{inc.estado}</span>
                      </div>
                      
                      {role === 'brigada' && inc.estado === 'Despachado' && (
                        <div style={{marginTop: '10px'}}>
                          <button className="action-btn" style={{background: '#d97706', color: 'white', width: '100%', padding: '6px', borderRadius: '4px', border: 'none', cursor: 'pointer'}} 
                              onClick={(e) => { e.stopPropagation(); updateStatus(inc.id, 'En Camino'); showSuccess(`Misión ${inc.id} aceptada`); }}>
                              Aceptar y dirigirse
                          </button>
                        </div>
                      )}

                      {role === 'brigada' && inc.estado === 'En Camino' && (
                        <div style={{marginTop: '10px'}}>
                          <button className="action-btn" style={{background: '#10b981', color: 'white', width: '100%', padding: '6px', borderRadius: '4px', border: 'none', cursor: 'pointer'}} 
                              onClick={(e) => { e.stopPropagation(); updateStatus(inc.id, 'Atendido'); showSuccess(`Misión ${inc.id} completada`); }}>
                              Marcar como Atendido
                          </button>
                        </div>
                      )}

                      {/* TIMELINE (History) expands here */}
                      {isSelected && (
                         <div className="timeline">
                           {inc.history && inc.history.map((h, i) => (
                             <div className="timeline-item" key={i}>
                               <div className="timeline-dot">
                                  <div className={`tdot ${h.estado}`} />
                                  {i < inc.history.length - 1 && <div className="tline" />}
                               </div>
                               <div className="timeline-content">
                                  <strong>{h.estado}</strong>
                                  <small>{formatDistanceToNow(h.fecha * 1000, {addSuffix: true, locale: es})}</small>
                                  <p style={{marginTop:'2px', fontSize:'0.75rem', color:'#4b5563'}}>{h.detalle}</p>
                               </div>
                             </div>
                           ))}
                         </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </aside>
          )}

        </div>
      </div>
    </div>
  );
}

export default App;
