import React, { useState } from 'react';
import { Shield, User, Clock, Filter, ChevronDown } from 'lucide-react';
import { formatDistanceToNow } from 'date-fns';
import { es } from 'date-fns/locale';
import type { AuditEntry } from '../types';

interface Props {
  entries: AuditEntry[];
  loading: boolean;
}

const accionColor: Record<string, string> = {
  LOGIN: '#16a34a',
  CREATE_INCIDENT: '#6366f1',
  STATUS: '#d97706',
  UPDATE_INVENTORY: '#0891b2',
};

const getAccionColor = (accion: string) => {
  for (const [key, color] of Object.entries(accionColor)) {
    if (accion.startsWith(key)) return color;
  }
  return '#6b7280';
};

const AuditLogPanel: React.FC<Props> = ({ entries, loading }) => {
  const [filterUser, setFilterUser] = useState('');
  const [expanded, setExpanded] = useState<number | null>(null);

  const uniqueUsers = [...new Set(entries.map(e => e.usuario))];
  const filtered = filterUser ? entries.filter(e => e.usuario === filterUser) : entries;

  if (loading) {
    return (
      <div className="audit-skeleton">
        {[1,2,3].map(i => <div key={i} className="skeleton-block" />)}
      </div>
    );
  }

  return (
    <div className="audit-panel">
      <div className="audit-filter">
        <Filter size={13} />
        <select value={filterUser} onChange={e => setFilterUser(e.target.value)} className="audit-select">
          <option value="">Todos los usuarios</option>
          {uniqueUsers.map(u => <option key={u}>{u}</option>)}
        </select>
        <ChevronDown size={13} />
      </div>

      <div className="audit-count">{filtered.length} registros</div>

      <div className="audit-list">
        {filtered.map(entry => {
          const color = getAccionColor(entry.accion);
          const isOpen = expanded === entry.id;
          return (
            <div key={entry.id} className="audit-item" onClick={() => setExpanded(isOpen ? null : entry.id)}>
              <div className="audit-dot" style={{ background: color }} />
              <div className="audit-content">
                <div className="audit-top">
                  <span className="audit-accion" style={{ color }}>{entry.accion}</span>
                  <span className="audit-time">
                    <Clock size={10} /> {formatDistanceToNow(entry.timestamp * 1000, { addSuffix: true, locale: es })}
                  </span>
                </div>
                <div className="audit-user">
                  <User size={11} /> {entry.usuario}
                  {entry.incident_id && <span className="audit-inc-ref"> · #INC-{entry.incident_id}</span>}
                </div>
              </div>
            </div>
          );
        })}
        {filtered.length === 0 && (
          <div className="analytics-empty">
            <Shield size={24} strokeWidth={1.5} />
            <p>Sin registros de auditoría</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuditLogPanel;
