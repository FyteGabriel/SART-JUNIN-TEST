import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, useMapEvents, useMap } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import {
  AlertCircle, ShieldAlert, CheckCircle2, Activity, LogOut,
  Radio, Map as MapIcon, BarChart2, Truck, MapPin, Package, HardHat,
  Moon, Sun, Bell, BellOff, Shield, RefreshCw, LogIn, X, Search,
} from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import type { UserRole, AuthUser, Incident } from './types';
import LoginPage from './components/LoginPage';
import WeatherWidget from './components/WeatherWidget';
import AnalyticsPanel from './components/AnalyticsPanel';
import InventoryPanel from './components/InventoryPanel';
import BrigadesPanel from './components/BrigadesPanel';
import AuditLogPanel from './components/AuditLogPanel';
import {
  useWebsocketsAndIncidents,
  useInventory,
  useBrigades,
  useAnalytics,
  useAuditLog,
  clearAuth,
} from './hooks/useWebSocket';

<<<<<<< HEAD
const API_URL = import.meta.env.VITE_API_URL || `/api/incidents`;
=======
const BASE_URL = import.meta.env.VITE_API_URL
  ? import.meta.env.VITE_API_URL.replace('/api/incidents', '')
  : `http://${window.location.hostname}:8000`;
const API_URL = `${BASE_URL}/api/incidents`;
>>>>>>> e1ab8c3 (version alfa: Rediseño UX ciudadano, geolocalización regional avanzada vía OSRM, interfaz adaptativa móvil y limpieza general)
const CENTER_JUNIN: [number, number] = [-12.06, -75.20];
const OPERATIONAL_BASES = [
  // Huancayo (Centro)
  { id: 'b1', name: 'Hospital C. Alcides Carrion', type: 'hospital', lat: -12.0678, lng: -75.2045 },
  { id: 'b2', name: 'EsSalud Huancayo', type: 'hospital', lat: -12.0549, lng: -75.2100 },
  { id: 'b3', name: 'Bomberos Huancayo N30', type: 'fire', lat: -12.0641, lng: -75.2040 },
  { id: 'b4', name: 'Bomberos El Tambo N48', type: 'fire', lat: -12.0450, lng: -75.2250 },
  
  // Jauja
  { id: 'b5', name: 'Hospital Domingo Olavegoya (Jauja)', type: 'hospital', lat: -11.7761, lng: -75.4988 },
  { id: 'b6', name: 'Cia. Bomberos Jauja N48', type: 'fire', lat: -11.7745, lng: -75.5003 },
  
  // Chupaca
  { id: 'b7', name: 'Centro de Salud Chupaca', type: 'hospital', lat: -12.0614, lng: -75.2863 },
  { id: 'b8', name: 'Bomberos Chupaca', type: 'fire', lat: -12.0630, lng: -75.2882 },

  // Tarma
  { id: 'b9', name: 'Hospital Felix Mayorca (Tarma)', type: 'hospital', lat: -11.4183, lng: -75.6886 },
  { id: 'b10', name: 'Bomberos Tarma N58', type: 'fire', lat: -11.4190, lng: -75.6890 },

  // La Merced (Chanchamayo) y Selva Central
  { id: 'b11', name: 'Hospital J.C. Demarini (La Merced)', type: 'hospital', lat: -11.0544, lng: -75.3283 },
  { id: 'b12', name: 'Bomberos Chanchamayo N64', type: 'fire', lat: -11.0550, lng: -75.3300 },

  // La Oroya (Yauli)
  { id: 'b13', name: 'Hospital de Apoyo La Oroya', type: 'hospital', lat: -11.5173, lng: -75.9016 },
  { id: 'b14', name: 'Bomberos La Oroya', type: 'fire', lat: -11.5190, lng: -75.9000 },

  // Lima Cercado / Nacional (Fallback de larga distancia)
  { id: 'b15', name: 'Hospital Guillermo Almenara (Lima)', type: 'hospital', lat: -12.0583, lng: -77.0142 },
  { id: 'b16', name: 'Bomberos Roma 2 (Lima)', type: 'fire', lat: -12.0463, lng: -77.0305 },
];

const createBaseIcon = (type: string) => {
  const isHosp = type === 'hospital';
  const color = isHosp ? '#10b981' : '#dc2626';
  const iconLetter = isHosp ? 'H' : 'B';
  return L.divIcon({
    html: `<div style="background:${color};width:26px;height:26px;border-radius:6px;display:flex;align-items:center;justify-content:center;border:2.5px solid white;box-shadow:0 3px 6px rgba(0,0,0,0.3);color:white;font-weight:900;font-size:14px;font-family:sans-serif;">${iconLetter}</div>`,
    className: '',
    iconSize: [26, 26], iconAnchor: [13, 13], popupAnchor: [0, -13],
  });
};

function getDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number) {
  const R = 6371;
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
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
  useMapEvents({ click: (e) => { if (active) onMapClick(e.latlng.lat, e.latlng.lng); } });
  return null;
};

const FlyToIncident = ({ target }: { target: { lat: number; lng: number } | null }) => {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], 16, { animate: true, duration: 1.5 });
  }, [target, map]);
  return null;
};

const FlyToLocation = ({ target, onDone }: { target: { lat: number; lng: number } | null; onDone: () => void }) => {
  const map = useMap();
  useEffect(() => {
    if (target) { map.flyTo([target.lat, target.lng], 17, { animate: true, duration: 1.8 }); onDone(); }
  }, [target, map, onDone]);
  return null;
};

type AdminTab = 'map' | 'analytics' | 'inventory' | 'brigades' | 'audit';

// ─── IncCard (module-level to preserve React identity) ────────────────────────
interface IncCardProps {
  inc: Incident;
  selectedId: number | null;
  onSelect: (id: number | null) => void;
  onUpdateStatus: (id: number, status: string) => void;
  onSuccess: (msg: string) => void;
  showActions?: boolean;
  dimmed?: boolean;
  greenBorder?: boolean;
}

const IncCard: React.FC<IncCardProps> = ({
  inc, selectedId, onSelect, onUpdateStatus, onSuccess,
  showActions = false, dimmed = false, greenBorder = false,
}) => {
  const isSelected = selectedId === inc.id;
  return (
    <div
      className={`citizen-alert-card ${isSelected ? 'selected' : ''} ${dimmed ? 'dimmed' : ''}`}
      style={greenBorder ? { borderLeft: '3px solid #10b981' } : {}}
      onClick={() => onSelect(isSelected ? null : inc.id)}
    >
      <div className="card-row">
        <div>
          <strong className="card-tipo">{inc.tipo}</strong>
          <span className={`badge-sm ${inc.gravedad.toLowerCase()}`}>{inc.gravedad}</span>
        </div>
        <span className={`estado-label ${inc.estado === 'Atendido' ? 'atendido' : ''}`}>
          {inc.estado}
        </span>
      </div>
      {inc.descripcion && <p className="card-desc">{inc.descripcion}</p>}
      <p className="card-time">{formatDistanceToNow(inc.timestamp * 1000, { addSuffix: true, locale: es })}</p>
      {showActions && inc.estado === 'Despachado' && (
        <button className="card-action-btn warning"
          onClick={(e) => { e.stopPropagation(); onUpdateStatus(inc.id, 'En Camino'); onSuccess(`Mision #${inc.id} aceptada`); }}>
          Aceptar y dirigirse
        </button>
      )}
      {showActions && inc.estado === 'En Camino' && (
        <button className="card-action-btn success"
          onClick={(e) => { e.stopPropagation(); onUpdateStatus(inc.id, 'Atendido'); onSuccess(`Mision #${inc.id} completada`); }}>
          Marcar como Atendido
        </button>
      )}
      {isSelected && inc.history && (
        <div className="timeline">
          {inc.history.map((h, idx) => (
            <div className="timeline-item" key={idx}>
              <div className="timeline-dot">
                <div className={`tdot ${h.estado.replace(' ', '-')}`} />
                {idx < inc.history.length - 1 && <div className="tline" />}
              </div>
              <div className="timeline-content">
                <strong>{h.estado}</strong>
                <small>{formatDistanceToNow(h.fecha * 1000, { addSuffix: true, locale: es })}</small>
                <p style={{ marginTop: '2px', fontSize: '0.75rem', color: '#4b5563' }}>{h.detalle}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

// ─── SearchBar (module-level) ─────────────────────────────────────────────────
const SearchBar: React.FC<{ value: string; onChange: (v: string) => void; placeholder?: string }> = ({ value, onChange, placeholder = 'Buscar...' }) => (
  <div className="search-wrap">
    <Search size={13} className="search-icon" />
    <input className="search-input" placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} />
    {value && <button className="search-clear" onClick={() => onChange('')}><X size={11} /></button>}
  </div>
);
type BrigadaTab = 'misiones' | 'completados';

function App() {
  // Auth
  const [role, setRole] = useState<UserRole>(null);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);

  // UI tabs & search
  const [activeTab, setActiveTab] = useState<AdminTab>('map');
  const [brigadaTab, setBrigadaTab] = useState<BrigadaTab>('misiones');
  const [searchQuery, setSearchQuery] = useState('');

  // Notifications / toasts
  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [notificationsEnabled, setNotificationsEnabled] = useState(false);

  // Theme
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem('sart_theme') === 'dark');

  // Map
  const [reportCoords, setReportCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [formData, setFormData] = useState({ tipo: 'Deslizamiento', gravedad: 'Media', descripcion: '' });
  const [selectedIncidentId, setSelectedIncidentId] = useState<number | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocatingOnLoad, setIsLocatingOnLoad] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [flyToUser, setFlyToUser] = useState<{ lat: number; lng: number } | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [osrmRoutes, setOsrmRoutes] = useState<Record<string, [number, number][]>>({});

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => { setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude }); setIsLocatingOnLoad(false); },
      () => setIsLocatingOnLoad(false),
      { enableHighAccuracy: true, timeout: 5000 }
    );
  }, []);

  // Data
  const { incidents, updateStatus, refresh: refreshIncidents } = useWebsocketsAndIncidents(API_URL);
  const { inventory, updateItem: updateInventoryItem } = useInventory(API_URL);
  const { brigades, updateStatus: updateBrigadeStatus } = useBrigades(API_URL);
  const { data: analyticsData, loading: analyticsLoading } = useAnalytics(API_URL);
  const { entries: auditEntries, loading: auditLoading } = useAuditLog(API_URL);

  // Theme effect
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', darkMode ? 'dark' : 'light');
    localStorage.setItem('sart_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  useEffect(() => { setNotificationsEnabled(Notification.permission === 'granted'); }, []);

  const showError = useCallback((msg: string) => {
    setErrorMsg(msg); setTimeout(() => setErrorMsg(''), 5000);
  }, []);
  const showSuccess = useCallback((msg: string) => {
    setSuccessMsg(msg); setTimeout(() => setSuccessMsg(''), 3500);
  }, []);

  const handleLogin = (r: UserRole, user?: AuthUser) => {
    setRole(r);
    if (user) setCurrentUser(user);
    setShowLoginModal(false);
  };

  const handleLogout = () => {
    clearAuth(); setRole(null); setCurrentUser(null);
    setUserLocation(null); setReportCoords(null);
  };

  const handleRefresh = async () => {
    setIsRefreshing(true); await refreshIncidents();
    setTimeout(() => setIsRefreshing(false), 800);
  };

  const requestNotifications = async () => {
    if ('Notification' in window) {
      const perm = await Notification.requestPermission();
      setNotificationsEnabled(perm === 'granted');
      if (perm === 'granted') showSuccess('Notificaciones push activadas');
    }
  };

  // ─── Data computations ────────────────────────────────────────────────────

  const activeRoutes = useMemo(() => {
    const routes: { inc: Incident; base: typeof OPERATIONAL_BASES[0] }[] = [];
    incidents.forEach(inc => {
      if (inc.estado === 'Despachado' || inc.estado === 'En Camino' || selectedIncidentId === inc.id) {
        // Lógica mejorada: Dependiendo del tipo de emergencia, elegir las bases idóneas.
        // Incendios, rescates o accidentes viales van a Bomberos prioritariamente.
        const requiresFireStation = ['Incendio', 'Rescate', 'Accidente', 'Derrumbe'].includes(inc.tipo);
        const validBases = requiresFireStation ? OPERATIONAL_BASES.filter(b => b.type === 'fire') : OPERATIONAL_BASES;

        let closest = validBases[0] || OPERATIONAL_BASES[0];
        let minDist = Infinity;
        validBases.forEach(b => {
          const d = getDistanceKm(b.lat, b.lng, inc.latitud, inc.longitud);
          if (d < minDist) { minDist = d; closest = b; }
        });
        routes.push({ inc, base: closest });
      }
    });
    return routes;
  }, [incidents, selectedIncidentId]);

  // Fetch geometrías reales de calle a traves de OSRM gratuito
  useEffect(() => {
    activeRoutes.forEach(({ inc, base }) => {
      const key = `${base.id}-${inc.id}`;
      if (!osrmRoutes[key]) {
        fetch(`https://router.project-osrm.org/route/v1/driving/${base.lng},${base.lat};${inc.longitud},${inc.latitud}?overview=full&geometries=geojson`)
          .then(r => r.json())
          .then(data => {
            if (data.routes && data.routes[0]) {
              const coords = data.routes[0].geometry.coordinates.map((c: [number, number]) => [c[1], c[0]]);
              setOsrmRoutes(prev => ({ ...prev, [key]: coords }));
            }
          }).catch(err => console.log('OSRM fetch error (ignoring for fallback line)', err));
      }
    });
  }, [activeRoutes, osrmRoutes]);

  // Map markers
  const displayIncidents = useMemo(() => {
    if (role === 'admin') return incidents;
    if (role === 'brigada') return incidents.filter(i => i.estado !== 'Activo');
    return incidents.filter(i => i.estado !== 'Atendido'); // public/citizen
  }, [incidents, role]);

  // Brigada sidebar lists
  const brigadaMissions = useMemo(() =>
    incidents.filter(i => ['Despachado', 'En Camino'].includes(i.estado)), [incidents]);

  const brigadaCompleted = useMemo(() => {
    const cutoff = Date.now() / 1000 - 86400;
    return incidents.filter(i => i.estado === 'Atendido' && i.timestamp >= cutoff);
  }, [incidents]);

  // Search filter
  const filterBySearch = useCallback((list: Incident[]) =>
    searchQuery.trim() === ''
      ? list
      : list.filter(i =>
          i.tipo.toLowerCase().includes(searchQuery.toLowerCase()) ||
          (i.descripcion ?? '').toLowerCase().includes(searchQuery.toLowerCase())
        ),
  [searchQuery]);

  const nearbyCount = useMemo(() => {
    if (!userLocation) return 0;
    return incidents.filter(i =>
      i.estado !== 'Atendido' &&
      getDistanceKm(userLocation.lat, userLocation.lng, i.latitud, i.longitud) <= 15
    ).length;
  }, [incidents, userLocation]);

  const activeCount = incidents.filter(i => i.estado === 'Activo').length;
  const isPublicView = role === null || role === 'citizen';

  // Selected incident
  const selectedInc = incidents.find(i => i.id === selectedIncidentId) ?? null;
  const selectedIncTarget = selectedInc ? { lat: selectedInc.latitud, lng: selectedInc.longitud } : null;

  const handleLocateMe = useCallback(() => {
    setIsLocating(true);
    if (userLocation) {
      setFlyToUser({ ...userLocation });
      setTimeout(() => setIsLocating(false), 2000);
    } else {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setUserLocation(loc); setFlyToUser(loc);
          showSuccess('GPS sincronizado.');
          setTimeout(() => setIsLocating(false), 2000);
        },
        () => { showError('No se pudo obtener la ubicacion GPS.'); setIsLocating(false); },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  }, [userLocation, showSuccess, showError]);

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reportCoords) return;
    try {
      const res = await fetch(API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tipo: formData.tipo, gravedad: formData.gravedad, latitud: reportCoords.lat, longitud: reportCoords.lng, descripcion: formData.descripcion || undefined }),
      });
      if (res.ok) { setReportCoords(null); showSuccess('Alerta emitida al COER correctamente.'); }
      else showError('No se pudo enviar el reporte.');
    } catch { showError('Error de red al enviar el reporte.'); }
  };

  const mapTileUrl = darkMode
    ? 'https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png'
    : 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png';

  const adminTabs: [AdminTab, React.ElementType, string][] = [
    ['map', MapIcon, 'Supervision'],
    ['analytics', BarChart2, 'Analitica'],
    ['inventory', Package, 'Recursos'],
    ['brigades', HardHat, 'Brigadas'],
    ['audit', Shield, 'Auditoria'],
  ];

  // ─────────────────────────────────────────────────────────────────────────
  // Props helpers for module-level components
  const cardProps = { selectedId: selectedIncidentId, onSelect: setSelectedIncidentId, onUpdateStatus: updateStatus, onSuccess: showSuccess };

  return (
    <div className="app-root">
      {errorMsg && <div className="toast toast-error"><AlertCircle size={15} /> {errorMsg}</div>}
      {successMsg && <div className="toast toast-success"><CheckCircle2 size={15} /> {successMsg}</div>}

      {/* ─── TOP NAV ─── */}
      <nav className="topnav">
        <div className="topnav-brand">
          <ShieldAlert size={20} strokeWidth={2.5} className="brand-icon" />
          <span className="brand-name">SART-JUNIN</span>
          {role === 'admin' && <span className="role-badge admin-badge">COER Admin</span>}
          {role === 'brigada' && <span className="role-badge brigada-badge">Brigada</span>}
          {role === null && <span className="role-badge public-badge">Vista Publica</span>}
          {activeCount > 0 && <span className="nav-alert-badge">{activeCount}</span>}
        </div>

        <div className="topnav-center">
          <WeatherWidget lat={CENTER_JUNIN[0]} lng={CENTER_JUNIN[1]} compact />
        </div>

        <div className="topnav-actions">
          {currentUser && (
            <span className="nav-user-chip">
              <span className="nav-user-dot" />{currentUser.username}
            </span>
          )}
          <div className="status-dot-wrap">
            <span className="status-dot" /><span className="status-label">En Linea</span>
          </div>
          <button className="icon-btn"
            onClick={!notificationsEnabled ? requestNotifications : undefined}
            title={notificationsEnabled ? 'Notificaciones activas' : 'Activar notificaciones'}
            style={{ color: notificationsEnabled ? '#6366f1' : undefined }}>
            {notificationsEnabled ? <Bell size={16} /> : <BellOff size={16} />}
          </button>
          <button className={`icon-btn ${isRefreshing ? 'spinning' : ''}`} onClick={handleRefresh} title="Actualizar">
            <RefreshCw size={16} />
          </button>
          <button className="icon-btn" onClick={() => setDarkMode(!darkMode)} title="Cambiar tema">
            {darkMode ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          {role === null ? (
            <button className="btn-login-nav" onClick={() => setShowLoginModal(true)}>
              <LogIn size={15} /> Iniciar Sesion
            </button>
          ) : (
            <button className="logout-btn" onClick={handleLogout} title="Cerrar sesion">
              <LogOut size={16} />
            </button>
          )}
        </div>
      </nav>

      <div className="dashboard-body">

        {/* ─── ADMIN LEFT SIDEBAR ─── */}
        {role === 'admin' && (
          <aside className="sidebar">
            {/* Tab bar */}
            <div className="sidebar-tabs">
              {adminTabs.map(([tab, Icon, label]) => (
                <button key={tab} className={`stab ${activeTab === tab ? 'active' : ''}`}
                  onClick={() => { setActiveTab(tab); setSearchQuery(''); }}>
                  <Icon size={14} /> {label}
                </button>
              ))}
            </div>

            {/* Search bar (only on map tab) */}
            {activeTab === 'map' && (
              <SearchBar value={searchQuery} onChange={setSearchQuery} placeholder="Buscar incidente..." />
            )}

            {/* MAP TAB */}
            {activeTab === 'map' && (
              <div className="tab-content">
                <WeatherWidget lat={CENTER_JUNIN[0]} lng={CENTER_JUNIN[1]} />
                <div className="metrics-row mt16">
                  <div className="metric-card red">
                    <span className="mc-val">{incidents.filter(i => i.estado === 'Activo').length}</span>
                    <span className="mc-lbl">Activos</span>
                  </div>
                  <div className="metric-card yellow">
                    <span className="mc-val">{incidents.filter(i => ['Despachado', 'En Camino'].includes(i.estado)).length}</span>
                    <span className="mc-lbl">En Atencion</span>
                  </div>
                  <div className="metric-card green">
                    <span className="mc-val">{incidents.filter(i => i.estado === 'Atendido').length}</span>
                    <span className="mc-lbl">Resueltos</span>
                  </div>
                </div>

                <div className="section-header mt16">
                  <h3>Pendientes <span className="count-badge">{filterBySearch(incidents.filter(i => i.estado === 'Activo')).length}</span></h3>
                </div>
                <ul className="inc-list">
                  {filterBySearch(incidents.filter(i => i.estado === 'Activo')).map(inc => (
                    <li key={inc.id} className="inc-item" style={{ flexDirection: 'column', alignItems: 'stretch' }}
                      onClick={() => setSelectedIncidentId(inc.id)}>
                      <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <div className="inc-dot" style={{ background: { Alta: '#dc2626', Media: '#d97706', Baja: '#16a34a' }[inc.gravedad] }} />
                        <div className="inc-info">
                          <strong>{inc.tipo} <span className={`badge-sm ${inc.gravedad.toLowerCase()}`}>{inc.gravedad}</span></strong>
                          <small>ID:{inc.id} · {formatDistanceToNow(inc.timestamp * 1000, { addSuffix: true, locale: es })}</small>
                          {inc.descripcion && <small style={{ color: '#6b7280', fontStyle: 'italic' }}>{inc.descripcion}</small>}
                        </div>
                      </div>
                      <button className="action-btn primary" style={{ marginTop: '8px', padding: '8px' }}
                        onClick={(e) => { e.stopPropagation(); updateStatus(inc.id, 'Despachado'); showSuccess(`Brigada despachada a #INC-${inc.id}`); }}>
                        <Radio size={14} /> Despachar Brigada
                      </button>
                    </li>
                  ))}
                  {filterBySearch(incidents.filter(i => i.estado === 'Activo')).length === 0 && (
                    <p className="inc-empty">Bandeja limpia. Sin pendientes.</p>
                  )}
                </ul>

                <div className="section-header mt16">
                  <h3>En Atencion <span className="count-badge">{filterBySearch(incidents.filter(i => ['Despachado', 'En Camino'].includes(i.estado))).length}</span></h3>
                </div>
                <ul className="inc-list">
                  {filterBySearch(incidents.filter(i => ['Despachado', 'En Camino'].includes(i.estado))).map(inc => (
                    <li key={inc.id} className="inc-item" style={{ cursor: 'pointer' }} onClick={() => setSelectedIncidentId(inc.id)}>
                      <Truck size={16} color="#d97706" />
                      <div className="inc-info">
                        <strong>{inc.tipo} <span style={{ fontSize: '0.65rem', color: '#d97706' }}>({inc.estado})</span></strong>
                      </div>
                      <button className="btn-resolve" onClick={(e) => { e.stopPropagation(); updateStatus(inc.id, 'Atendido'); showSuccess(`Incidente #${inc.id} resuelto`); }}>
                        <CheckCircle2 size={18} />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {activeTab === 'analytics' && (
              <div className="tab-content">
                <div className="section-header"><h3>Centro de Analitica</h3></div>
                <AnalyticsPanel data={analyticsData} loading={analyticsLoading} />
              </div>
            )}

            {activeTab === 'inventory' && (
              <div className="tab-content">
                <div className="section-header"><h3>Inventario de Recursos</h3></div>
                <InventoryPanel inventory={inventory} onUpdate={updateInventoryItem} />
              </div>
            )}

            {activeTab === 'brigades' && (
              <div className="tab-content">
                <div className="section-header"><h3>Unidades Operativas</h3></div>
                <BrigadesPanel brigades={brigades} onUpdateStatus={updateBrigadeStatus} />
              </div>
            )}

            {activeTab === 'audit' && (
              <div className="tab-content">
                <div className="section-header"><h3>Registro de Auditoria</h3></div>
                <AuditLogPanel entries={auditEntries} loading={auditLoading} />
              </div>
            )}
          </aside>
        )}

        {/* ─── MAIN MAP AREA ─── */}
        <div className="citizen-layout" style={{ flex: 1, position: 'relative' }}>
          <main className="map-area">
            {!isLocatingOnLoad && (
              <MapContainer
                center={userLocation ? [userLocation.lat, userLocation.lng] : CENTER_JUNIN}
                zoom={14}
                style={{ height: '100%', width: '100%' }}
                zoomControl={false}
              >
                <TileLayer url={mapTileUrl} attribution="&copy; CARTO" />
                <MapClickHandler active={isPublicView} onMapClick={(lat, lng) => setReportCoords({ lat, lng })} />
                <FlyToIncident target={selectedIncTarget} />

                {OPERATIONAL_BASES.map(b => (
                  <Marker key={b.id} position={[b.lat, b.lng]} icon={createBaseIcon(b.type)}>
                    <Popup><strong>{b.name}</strong></Popup>
                  </Marker>
                ))}

                {activeRoutes.map((r, i) => {
                  const key = `${r.base.id}-${r.inc.id}`;
                  const hasRoute = !!osrmRoutes[key];
                  const positions = osrmRoutes[key] || [[r.base.lat, r.base.lng], [r.inc.latitud, r.inc.longitud]];
                  return (
                    <Polyline
                      key={`${r.inc.id}-${i}`}
                      positions={positions as [number, number][]}
                      pathOptions={{
                        color: r.base.type === 'hospital' ? '#10b981' : '#dc2626',
                        weight: hasRoute ? 5 : 4,
                        dashArray: hasRoute ? '12 12' : '6 6',
                        className: 'route-animated',
                        opacity: 0.85
                      }}
                    />
                  );
                })}

                {isPublicView && userLocation && (
                  <Marker position={[userLocation.lat, userLocation.lng]}
                    icon={L.divIcon({
                      html: '<div style="background:#2563eb;width:16px;height:16px;border-radius:50%;border:3px solid white;box-shadow:0 0 10px rgba(0,0,0,0.3)"></div>',
                      className: ''
                    })} />
                )}

                {displayIncidents.map(inc => (
                  <Marker key={inc.id} position={[inc.latitud, inc.longitud]}
                    icon={createCustomIcon(inc.gravedad)}
                    eventHandlers={{ click: () => setSelectedIncidentId(inc.id) }}>
                    <Popup>
                      <div className="popup-card">
                        <div className="popup-header" style={{ background: inc.gravedad === 'Alta' ? '#fef2f2' : inc.gravedad === 'Media' ? '#fffbeb' : '#f0fdf4' }}>
                          <span>{inc.tipo}</span>
                          <span className={`badge-sm ${inc.gravedad.toLowerCase()}`}>{inc.gravedad}</span>
                        </div>
                        <div className="popup-body">
                          <div>Estado: <strong>{inc.estado}</strong></div>
                          <div>ID: <strong>#INC-{inc.id}</strong></div>
                          {inc.descripcion && <div style={{ fontStyle: 'italic', fontSize: '0.8rem', color: '#6b7280' }}>{inc.descripcion}</div>}
                          <div style={{ fontSize: '0.78rem', color: '#9ca3af' }}>
                            {formatDistanceToNow(inc.timestamp * 1000, { addSuffix: true, locale: es })}
                          </div>
                        </div>
                      </div>
                    </Popup>
                  </Marker>
                ))}

                {reportCoords && isPublicView && (
                  <Marker position={[reportCoords.lat, reportCoords.lng]} icon={createCustomIcon(formData.gravedad, true)} />
                )}
                <FlyToLocation target={flyToUser} onDone={() => setFlyToUser(null)} />
              </MapContainer>
            )}

            {/* Locate me */}
            <button id="btn-locate-me" className={`map-locate-btn ${isLocating ? 'locating' : ''}`}
              onClick={handleLocateMe} title="Mi ubicacion">
              {isLocating ? <span className="locate-spinner" /> : (
                <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="3" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3" /><circle cx="12" cy="12" r="8" opacity="0.3" />
                </svg>
              )}
              <span>{isLocating ? 'Localizando...' : 'Mi ubicacion'}</span>
            </button>

            {/* Report form (public/citizen) */}
            {isPublicView && (
              <div className="map-overlay-citizen" style={{ right: '400px' }}>
                {!reportCoords ? (
                  <div className="hint-pill">
                    <Activity size={14} /> Haz clic en el mapa para reportar una emergencia
                  </div>
                ) : (
                  <form className="floating-report" onSubmit={handleReportSubmit}>
                    <div className="fr-header">
                      <h3>Nueva Alerta</h3>
                      <button type="button" className="fr-close" onClick={() => setReportCoords(null)}>
                        <X size={14} />
                      </button>
                    </div>
                    <div className="fr-group">
                      <label>Tipo de Emergencia</label>
                      <select value={formData.tipo} onChange={e => setFormData({ ...formData, tipo: e.target.value })}>
                        <option>Deslizamiento</option>
                        <option>Inundacion</option>
                        <option>Sismo</option>
                        <option>Accidente</option>
                        <option>Incendio</option>
                        <option>Derrumbe</option>
                        <option>Huayco</option>
                      </select>
                    </div>
                    <div className="fr-group">
                      <label>Gravedad</label>
                      <div className="severity-pills">
                        {(['Baja', 'Media', 'Alta'] as const).map(g => (
                          <button key={g} type="button"
                            className={`sev-pill sev-${g.toLowerCase()} ${formData.gravedad === g ? 'selected' : ''}`}
                            onClick={() => setFormData({ ...formData, gravedad: g })}>{g}</button>
                        ))}
                      </div>
                    </div>
                    <div className="fr-group">
                      <label>Descripcion (opcional)</label>
                      <textarea className="fr-textarea" placeholder="Describe brevemente la situacion..."
                        value={formData.descripcion}
                        onChange={e => setFormData({ ...formData, descripcion: e.target.value })} rows={2} />
                    </div>
                    <button type="submit" className="fr-submit">Emitir Alerta al COER</button>
                  </form>
                )}
              </div>
            )}
          </main>

          {/* ─── RIGHT SIDEBAR (Public / Citizen / Brigada) ─── */}
          {(isPublicView || role === 'brigada') && (
            <aside className="citizen-sidebar">
              <div className="citizen-sidebar-header">
                <h2>
                  {role === 'brigada'
                    ? <><Truck size={16} /> Mis Misiones</>
                    : <><MapPin size={16} /> Alertas en la Region</>
                  }
                </h2>
                <p className="sidebar-subtitle">
                  {role === 'brigada'
                    ? `${brigadaMissions.length} activa${brigadaMissions.length !== 1 ? 's' : ''} · ${brigadaCompleted.length} completada${brigadaCompleted.length !== 1 ? 's' : ''} hoy`
                    : userLocation
                      ? `${displayIncidents.length} alertas · ${nearbyCount} a menos de 15 km`
                      : `${displayIncidents.length} alerta${displayIncidents.length !== 1 ? 's' : ''} en la region`
                  }
                </p>
              </div>

              {/* Brigada tabs */}
              {role === 'brigada' && (
                <div className="role-tab-bar">
                  <button className={`role-tab ${brigadaTab === 'misiones' ? 'active' : ''}`}
                    onClick={() => { setBrigadaTab('misiones'); setSearchQuery(''); }}>
                    Misiones Activas
                  </button>
                  <button className={`role-tab ${brigadaTab === 'completados' ? 'active' : ''}`}
                    onClick={() => { setBrigadaTab('completados'); setSearchQuery(''); }}>
                    Completados
                  </button>
                </div>
              )}

              {/* Search */}
              <SearchBar value={searchQuery} onChange={setSearchQuery} placeholder={role === 'brigada' ? 'Buscar mision...' : 'Buscar alerta...'} />

              <div className="citizen-alerts-list">
                {/* BRIGADA content */}
                {role === 'brigada' && brigadaTab === 'misiones' && (
                  <>
                    {filterBySearch(brigadaMissions).length === 0
                      ? <p className="inc-empty">Sin misiones activas asignadas.</p>
                      : filterBySearch(brigadaMissions).map(inc => <IncCard key={inc.id} inc={inc} showActions {...cardProps} />)
                    }
                  </>
                )}
                {role === 'brigada' && brigadaTab === 'completados' && (
                  <>
                    {filterBySearch(brigadaCompleted).length === 0
                      ? <p className="inc-empty">Sin atendimientos registrados hoy.</p>
                      : filterBySearch(brigadaCompleted).map(inc => <IncCard key={inc.id} inc={inc} dimmed greenBorder {...cardProps} />)
                    }
                  </>
                )}

                {/* PUBLIC / CITIZEN content */}
                {isPublicView && (
                  <>
                    {filterBySearch(displayIncidents).length === 0
                      ? <p className="inc-empty">Tu zona esta segura. Sin alertas activas.</p>
                      : filterBySearch(displayIncidents).map(inc => <IncCard key={inc.id} inc={inc} {...cardProps} />)
                    }
                  </>
                )}
              </div>

              {/* CTA for public users */}
              {role === null && (
                <div className="sidebar-cta">
                  <p>Inicia sesion para acceder a funciones avanzadas</p>
                  <button className="btn-login-nav" style={{ width: '100%', justifyContent: 'center' }}
                    onClick={() => setShowLoginModal(true)}>
                    <LogIn size={15} /> Iniciar Sesion
                  </button>
                </div>
              )}
            </aside>
          )}
        </div>
      </div>

      {/* ─── LOGIN MODAL ─── */}
      {showLoginModal && (
        <div className="login-modal-overlay" onClick={() => setShowLoginModal(false)}>
          <div className="login-modal-content" onClick={e => e.stopPropagation()}>
            <button className="modal-close-btn" onClick={() => setShowLoginModal(false)}>
              <X size={18} />
            </button>
            <LoginPage onLogin={handleLogin} apiUrl={API_URL} compact />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
