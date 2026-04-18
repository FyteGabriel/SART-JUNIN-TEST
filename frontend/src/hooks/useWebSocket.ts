import { useEffect, useState, useCallback, useRef } from 'react';
import type { Incident, ResourceItem, BrigadeUnit, AnalyticsData, AuditEntry, AuthUser } from '../types';

// ─── AUTH HELPERS ──────────────────────────────────────────────────────────

const TOKEN_KEY = 'sart_token';
const USER_KEY = 'sart_user';

export function saveAuth(user: AuthUser) {
  if (user.token) localStorage.setItem(TOKEN_KEY, user.token);
  localStorage.setItem(USER_KEY, JSON.stringify({ username: user.username, role: user.role }));
}

export function loadAuth(): AuthUser | null {
  const token = localStorage.getItem(TOKEN_KEY);
  const raw = localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    const u = JSON.parse(raw);
    return { ...u, token };
  } catch { return null; }
}

export function clearAuth() {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(USER_KEY);
}

export function getAuthHeaders(): HeadersInit {
  const token = localStorage.getItem(TOKEN_KEY);
  return token ? { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }
               : { 'Content-Type': 'application/json' };
}

// ─── INCIDENTS HOOK ────────────────────────────────────────────────────────

export function useWebsocketsAndIncidents(apiUrl: string) {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const retriesRef = useRef(0);
  const wsRef = useRef<WebSocket | null>(null);

  const fetchIncidents = useCallback(async () => {
    try {
      const res = await fetch(apiUrl, { headers: getAuthHeaders() });
      if (res.ok) setIncidents(await res.json());
    } catch (e) {
      console.error('Fetch incidents failed:', e);
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  const connectWS = useCallback(() => {
    const MAX_RETRIES = 8;
    if (retriesRef.current >= MAX_RETRIES) {
      console.warn(`[WS] Backend no disponible tras ${MAX_RETRIES} intentos. Deteniendo reconexión automática.`);
      return;
    }

    let wsUrl = '';
    if (apiUrl.startsWith('http')) {
      wsUrl = apiUrl.replace(/^http/, 'ws').replace('/api/incidents', '/ws');
    } else {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      wsUrl = `${protocol}//${window.location.host}/ws`;
    }

    let ws: WebSocket;
    try {
      ws = new WebSocket(wsUrl);
    } catch (e) {
      console.warn('[WS] No se pudo crear conexión WebSocket:', e);
      return;
    }
    wsRef.current = ws;

    ws.onopen = () => { console.log('[WS] Conectado al backend.'); retriesRef.current = 0; };

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === 'NEW_INCIDENT') {
          setIncidents(prev => [...prev, msg.data]);
          if (msg.data.gravedad === 'Alta' && Notification.permission === 'granted') {
            new Notification('⚠️ SART-JUNÍN — Alerta Crítica', {
              body: `Nuevo incidente de gravedad ALTA: ${msg.data.tipo}`,
              tag: `incident-${msg.data.id}`,
            });
          }
          if (msg.data.gravedad === 'Alta') {
            try { new Audio('/alarm.mp3').play().catch(() => {}); } catch {}
          }
        } else if (msg.type === 'STATUS_UPDATE') {
          setIncidents(prev => prev.map(inc => inc.id === msg.data.id ? msg.data : inc));
        }
      } catch (e) { console.error('[WS] Parse error', e); }
    };

    ws.onclose = () => {
      // Exponential backoff: 2s, 4s, 8s, 16s, 32s... max 60s
      const delay = Math.min(2000 * Math.pow(2, retriesRef.current), 60000);
      const attempt = retriesRef.current + 1;
      if (attempt < MAX_RETRIES) {
        console.log(`[WS] Desconectado. Reintento ${attempt}/${MAX_RETRIES} en ${delay/1000}s...`);
      }
      retriesRef.current++;
      setTimeout(connectWS, delay);
    };

    ws.onerror = () => { /* onclose handles retry */ };
  }, [apiUrl]);

  useEffect(() => {
    fetchIncidents();
    connectWS();
    return () => { wsRef.current?.close(); };
  }, [fetchIncidents, connectWS]);

  const updateStatus = async (id: number, status: string) => {
    await fetch(`${apiUrl}/${id}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ status }),
    });
  };

  return { incidents, loading, refresh: fetchIncidents, updateStatus };
}

// ─── INVENTORY HOOK ────────────────────────────────────────────────────────

const BASE = (apiUrl: string) => apiUrl.replace('/api/incidents', '');

export function useInventory(apiUrl: string) {
  const [inventory, setInventory] = useState<ResourceItem[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchInventory = useCallback(async () => {
    try {
      const res = await fetch(`${BASE(apiUrl)}/api/inventory`);
      if (res.ok) setInventory(await res.json());
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [apiUrl]);

  useEffect(() => { fetchInventory(); }, [fetchInventory]);

  const updateItem = async (id: number, operativos: number, estado: string) => {
    const today = new Date().toISOString().split('T')[0];
    await fetch(`${BASE(apiUrl)}/api/inventory/${id}`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ operativos, estado, ultima_revision: today }),
    });
    await fetchInventory();
  };

  return { inventory, loading, updateItem, refresh: fetchInventory };
}

// ─── BRIGADES HOOK ─────────────────────────────────────────────────────────

export function useBrigades(apiUrl: string) {
  const [brigades, setBrigades] = useState<BrigadeUnit[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchBrigades = useCallback(async () => {
    try {
      const res = await fetch(`${BASE(apiUrl)}/api/brigades`);
      if (res.ok) setBrigades(await res.json());
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [apiUrl]);

  useEffect(() => { fetchBrigades(); }, [fetchBrigades]);

  const updateStatus = async (id: number, estado: string) => {
    await fetch(`${BASE(apiUrl)}/api/brigades/${id}/status`, {
      method: 'PATCH',
      headers: getAuthHeaders(),
      body: JSON.stringify({ estado }),
    });
    await fetchBrigades();
  };

  return { brigades, loading, updateStatus, refresh: fetchBrigades };
}

// ─── ANALYTICS HOOK ────────────────────────────────────────────────────────

export function useAnalytics(apiUrl: string) {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchAnalytics = useCallback(async () => {
    try {
      const res = await fetch(`${BASE(apiUrl)}/api/analytics`);
      if (res.ok) setData(await res.json());
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [apiUrl]);

  useEffect(() => {
    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 30000); // refresh every 30s
    return () => clearInterval(interval);
  }, [fetchAnalytics]);

  return { data, loading, refresh: fetchAnalytics };
}

// ─── AUDIT HOOK ────────────────────────────────────────────────────────────

export function useAuditLog(apiUrl: string) {
  const [entries, setEntries] = useState<AuditEntry[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchAudit = useCallback(async () => {
    try {
      const res = await fetch(`${BASE(apiUrl)}/api/audit`, { headers: getAuthHeaders() });
      if (res.ok) setEntries(await res.json());
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  }, [apiUrl]);

  useEffect(() => { fetchAudit(); }, [fetchAudit]);

  return { entries, loading, refresh: fetchAudit };
}
