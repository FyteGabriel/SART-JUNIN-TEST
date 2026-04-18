import React from 'react';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  AreaChart, Area, PieChart, Pie, Cell, Legend,
} from 'recharts';
import { TrendingUp, Clock, CheckCircle2, AlertTriangle, Activity } from 'lucide-react';
import type { AnalyticsData } from '../types';

interface Props {
  data: AnalyticsData | null;
  loading: boolean;
}

const KpiCard = ({ icon: Icon, label, value, color, sub }: {
  icon: React.ElementType; label: string; value: string | number; color: string; sub?: string;
}) => (
  <div className="kpi-card">
    <div className="kpi-icon" style={{ background: color + '18', color }}>
      <Icon size={18} />
    </div>
    <div className="kpi-body">
      <span className="kpi-value" style={{ color }}>{value}</span>
      <span className="kpi-label">{label}</span>
      {sub && <span className="kpi-sub">{sub}</span>}
    </div>
  </div>
);

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="chart-tooltip">
        <p className="chart-tooltip-label">{label}</p>
        {payload.map((p: any, i: number) => (
          <p key={i} style={{ color: p.color || p.fill }}>{p.name || 'Incidentes'}: <strong>{p.value}</strong></p>
        ))}
      </div>
    );
  }
  return null;
};

const AnalyticsPanel: React.FC<Props> = ({ data, loading }) => {
  if (loading) {
    return (
      <div className="analytics-skeleton">
        {[1, 2, 3, 4].map(i => <div key={i} className="skeleton-block" />)}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="analytics-empty">
        <Activity size={32} strokeWidth={1.5} />
        <p>Sin datos disponibles</p>
      </div>
    );
  }

  const tasaResolucion = data.totalIncidentes > 0
    ? Math.round((data.atendidos / data.totalIncidentes) * 100)
    : 0;

  return (
    <div className="analytics-panel">
      {/* KPI Row */}
      <div className="kpi-grid">
        <KpiCard icon={Activity} label="Total Incidentes" value={data.totalIncidentes} color="#6366f1" />
        <KpiCard icon={AlertTriangle} label="Activos Ahora" value={data.activos} color="#dc2626" />
        <KpiCard icon={CheckCircle2} label="Resueltos" value={data.atendidos} color="#16a34a" />
        <KpiCard icon={TrendingUp} label="Tasa Resolución" value={`${tasaResolucion}%`} color="#0891b2" />
        <KpiCard icon={Clock} label="T° Resp. Prom." value={data.tiempoPromedioRespuesta > 0 ? `${data.tiempoPromedioRespuesta}m` : 'N/A'} color="#d97706" sub="minutos" />
      </div>

      {/* Trend Chart */}
      {data.incidentesPorDia.length > 0 && (
        <div className="chart-section">
          <h4 className="chart-title">Tendencia 7 Días</h4>
          <ResponsiveContainer width="100%" height={140}>
            <AreaChart data={data.incidentesPorDia} margin={{ top: 4, right: 4, left: -28, bottom: 0 }}>
              <defs>
                <linearGradient id="areaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(0,0,0,0.05)" vertical={false} />
              <XAxis dataKey="fecha" tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <Tooltip content={<CustomTooltip />} />
              <Area type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2} fill="url(#areaGrad)" name="Incidentes" dot={{ fill: '#6366f1', r: 3 }} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* By Type Chart */}
      {data.incidentesPorTipo.length > 0 && (
        <div className="chart-section">
          <h4 className="chart-title">Por Tipo de Emergencia</h4>
          <ResponsiveContainer width="100%" height={120}>
            <BarChart data={data.incidentesPorTipo} layout="vertical" margin={{ top: 0, right: 4, left: 4, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="rgba(0,0,0,0.05)" />
              <XAxis type="number" tick={{ fontSize: 10, fill: '#9ca3af' }} axisLine={false} tickLine={false} allowDecimals={false} />
              <YAxis type="category" dataKey="tipo" tick={{ fontSize: 10, fill: '#6b7280' }} axisLine={false} tickLine={false} width={80} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="count" fill="#6366f1" radius={[0, 4, 4, 0]} name="Total" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* By Severity Pie */}
      {data.incidentesPorGravedad.length > 0 && (
        <div className="chart-section">
          <h4 className="chart-title">Distribución por Gravedad</h4>
          <ResponsiveContainer width="100%" height={130}>
            <PieChart>
              <Pie
                data={data.incidentesPorGravedad}
                cx="50%" cy="50%"
                innerRadius={32} outerRadius={50}
                paddingAngle={3}
                dataKey="count"
                nameKey="gravedad"
              >
                {data.incidentesPorGravedad.map((entry, index) => (
                  <Cell key={index} fill={entry.fill} />
                ))}
              </Pie>
              <Legend
                iconType="circle"
                iconSize={8}
                formatter={(v) => <span style={{ fontSize: '0.75rem', color: '#6b7280' }}>{v}</span>}
              />
              <Tooltip content={<CustomTooltip />} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default AnalyticsPanel;
