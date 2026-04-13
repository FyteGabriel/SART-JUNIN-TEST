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
