import React from 'react';
import { HardHat, MapPin, Flame, Wrench, Shield, Users, Stethoscope, ChevronRight, Clock } from 'lucide-react';
import type { BrigadeUnit } from '../types';

interface Props {
  brigades: BrigadeUnit[];
  onUpdateStatus?: (id: number, estado: string) => Promise<void>;
}

const estadoStyle: Record<string, { bg: string; color: string; border: string }> = {
  'En Base':    { bg: '#f0fdf4', color: '#16a34a', border: '#bbf7d0' },
  'Desplegado': { bg: '#fffbeb', color: '#d97706', border: '#fde68a' },
  'En Camino':  { bg: '#eff6ff', color: '#2563eb', border: '#bfdbfe' },
  'Descanso':   { bg: '#fef2f2', color: '#dc2626', border: '#fecaca' },
};

const tipoIcon: Record<string, React.ReactNode> = {
  'Incendios':    <Flame size={14} color="#ef4444" />,
  'Rescate':      <Users size={14} color="#3b82f6" />,
  'Defensa Civil':<Shield size={14} color="#6366f1" />,
  'Soporte':      <Wrench size={14} color="#6b7280" />,
  'Medica':       <Stethoscope size={14} color="#10b981" />,
  'Médica':       <Stethoscope size={14} color="#10b981" />,
};

const BrigadesPanel: React.FC<Props> = ({ brigades, onUpdateStatus }) => {
  return (
    <div className="brigades-panel">
      <div className="brigades-summary">
        <div className="brig-stat">
          <span className="brig-stat-val" style={{ color: '#16a34a' }}>
            {brigades.filter(b => b.estado === 'En Base').length}
          </span>
          <span className="brig-stat-lbl">En Base</span>
        </div>
        <div className="brig-stat">
          <span className="brig-stat-val" style={{ color: '#d97706' }}>
            {brigades.filter(b => b.estado === 'Desplegado').length}
          </span>
          <span className="brig-stat-lbl">Desplegadas</span>
        </div>
        <div className="brig-stat">
          <span className="brig-stat-val" style={{ color: '#dc2626' }}>
            {brigades.filter(b => b.estado === 'Descanso').length}
          </span>
          <span className="brig-stat-lbl">Descanso</span>
        </div>
      </div>

      <div className="brigades-list">
        {brigades.map(b => {
          const style = estadoStyle[b.estado] || estadoStyle['En Base'];
          const icon = tipoIcon[b.tipo] || <Users size={14} color="#6b7280" />;
          return (
            <div key={b.id} className="brig-card">
              <div className="brig-card-top">
                <div className="brig-icon-wrap">
                  {icon}
                </div>
                <div className="brig-info">
                  <strong className="brig-name">{b.nombre}</strong>
                  <span className="brig-tipo">{b.tipo}</span>
                </div>
                <span className="brig-estado-badge" style={{ background: style.bg, color: style.color, border: `1px solid ${style.border}` }}>
                  {b.estado}
                </span>
              </div>

              <div className="brig-meta">
                <span><HardHat size={11} /> {b.personal} efectivos</span>
                {b.lat && b.lng && (
                  <span><MapPin size={11} /> {b.lat.toFixed(3)}, {b.lng.toFixed(3)}</span>
                )}
              </div>

              {onUpdateStatus && (
                <div className="brig-actions">
                  {b.estado === 'En Base' && (
                    <button className="brig-action-btn deploy" onClick={() => onUpdateStatus(b.id, 'Desplegado')}>
                      <ChevronRight size={12} /> Desplegar
                    </button>
                  )}
                  {b.estado === 'Desplegado' && (
                    <button className="brig-action-btn recall" onClick={() => onUpdateStatus(b.id, 'En Base')}>
                      Retirar a Base
                    </button>
                  )}
                  {b.estado === 'Descanso' && (
                    <button className="brig-action-btn" onClick={() => onUpdateStatus(b.id, 'En Base')} style={{ background: '#eff6ff', color: '#2563eb' }}>
                      <Clock size={12} /> Activar
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default BrigadesPanel;
