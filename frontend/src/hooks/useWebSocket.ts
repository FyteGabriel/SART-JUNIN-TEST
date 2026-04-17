import { useEffect, useState, useCallback } from 'react';
import type { Incident } from '../types';

export function useWebsocketsAndIncidents(apiUrl: string) {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchIncidents = useCallback(async () => {
    try {
      const res = await fetch(apiUrl);
      if (res.ok) {
        setIncidents(await res.json());
      }
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [apiUrl]);

  useEffect(() => {
    fetchIncidents();
    
    // Convert http:// URL to ws:// or use relative protocol
    let wsUrl = '';
    if (apiUrl.startsWith('http')) {
      wsUrl = apiUrl.replace(/^http/, 'ws').replace('/api/incidents', '/ws');
    } else {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      wsUrl = `${protocol}//${window.location.host}/ws`;
    }
    const ws = new WebSocket(wsUrl);

    ws.onopen = () => console.log("WebSocket Connected");
    
    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "NEW_INCIDENT") {
          setIncidents(prev => [...prev, msg.data]);
        } else if (msg.type === "STATUS_UPDATE") {
          setIncidents(prev => prev.map(inc => inc.id === msg.data.id ? msg.data : inc));
        }
      } catch (e) {
        console.error("WS Parse error", e);
      }
    };

    ws.onclose = () => console.log("WebSocket Disconnected");

    return () => ws.close();
  }, [apiUrl, fetchIncidents]);

  const updateStatus = async (id: number, status: string) => {
    try {
      await fetch(`${apiUrl}/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status })
      });
    } catch (e) {
      console.error(e);
      throw e;
    }
  };

  return { incidents, loading, refresh: fetchIncidents, updateStatus };
}
