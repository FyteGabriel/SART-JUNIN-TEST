export interface IncidentHistory {
  estado: string;
  fecha: number;
  detalle: string;
}

export interface Incident {
  id: number;
  tipo: string;
  gravedad: 'Alta' | 'Media' | 'Baja';
  latitud: number;
  longitud: number;
  estado: 'Activo' | 'Despachado' | 'En Camino' | 'Atendido';
  timestamp: number;
  history: IncidentHistory[];
  descripcion?: string;
  foto_url?: string;
  ai_analysis?: string;
}

export interface WeatherData {
  temperature: number;
  windspeed: number;
  weathercode: number;
  apparent_temperature: number;
  precipitation: number;
  humidity: number;
}

export type UserRole = 'citizen' | 'admin' | 'brigada' | null;

export interface ResourceItem {
  id: number;
  nombre: string;
  operativos: number;
  total: number;
  estado: 'Óptimo' | 'Escaso' | 'Mantenimiento';
  ultima_revision: string;
  categoria: 'vehiculo' | 'medico' | 'equipamiento' | 'refugio';
}

export interface BrigadeUnit {
  id: number;
  nombre: string;
  tipo: string;
  personal: number;
  estado: 'En Base' | 'Desplegado' | 'Descanso' | 'En Camino';
  lat?: number;
  lng?: number;
}

export interface AuditEntry {
  id: number;
  usuario: string;
  accion: string;
  incident_id?: number;
  timestamp: number;
  ip?: string;
}

export interface AnalyticsData {
  totalIncidentes: number;
  atendidos: number;
  activos: number;
  tiempoPromedioRespuesta: number; // minutos
  incidentesPorTipo: { tipo: string; count: number }[];
  incidentesPorDia: { fecha: string; count: number }[];
  incidentesPorGravedad: { gravedad: string; count: number; fill: string }[];
}

export interface AuthUser {
  username: string;
  role: UserRole;
  token?: string;
}
