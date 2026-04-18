import React, { useState } from 'react';
import { Package, Truck, Stethoscope, Tent, Wrench, Edit3, CheckCircle2, X } from 'lucide-react';
import type { ResourceItem } from '../types';

interface Props {
  inventory: ResourceItem[];
  onUpdate: (id: number, operativos: number, estado: string) => Promise<void>;
}

const categoryIcon: Record<string, React.ElementType> = {
  vehiculo: Truck,
  medico: Stethoscope,
  equipamiento: Wrench,
  refugio: Tent,
};

const estadoColor: Record<string, string> = {
  'Óptimo': '#16a34a',
  'Escaso': '#d97706',
  'Mantenimiento': '#dc2626',
};

const InventoryPanel: React.FC<Props> = ({ inventory, onUpdate }) => {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editValues, setEditValues] = useState<{ operativos: number; estado: string }>({ operativos: 0, estado: 'Óptimo' });
  const [saving, setSaving] = useState(false);

  const startEdit = (item: ResourceItem) => {
    setEditingId(item.id);
    setEditValues({ operativos: item.operativos, estado: item.estado });
  };

  const handleSave = async (id: number) => {
    setSaving(true);
    await onUpdate(id, editValues.operativos, editValues.estado);
    setSaving(false);
    setEditingId(null);
  };

  const groupedByCategory = inventory.reduce<Record<string, ResourceItem[]>>((acc, item) => {
    const cat = item.categoria || 'equipamiento';
    if (!acc[cat]) acc[cat] = [];
    acc[cat].push(item);
    return acc;
  }, {});

  const catLabels: Record<string, string> = {
    vehiculo: 'Flota Vehicular',
    medico: 'Suministros Médicos',
    equipamiento: 'Equipamiento Operativo',
    refugio: 'Materiales de Refugio',
  };

  return (
    <div className="inventory-panel">
      {Object.entries(groupedByCategory).map(([cat, items]) => {
        const Icon = categoryIcon[cat] || Package;
        return (
          <div key={cat} className="inv-category">
            <div className="inv-cat-header">
              <Icon size={14} />
              <span>{catLabels[cat] || cat}</span>
            </div>
            {items.map(item => {
              const pct = item.total > 0 ? Math.round((item.operativos / item.total) * 100) : 0;
              const barColor = item.estado === 'Óptimo' ? '#16a34a' : item.estado === 'Escaso' ? '#d97706' : '#dc2626';
              const isEditing = editingId === item.id;

              return (
                <div key={item.id} className={`inv-item ${isEditing ? 'editing' : ''}`}>
                  <div className="inv-item-header">
                    <span className="inv-name">{item.nombre}</span>
                    <div className="inv-actions">
                      {isEditing ? (
                        <>
                          <button className="inv-btn save" onClick={() => handleSave(item.id)} disabled={saving}>
                            {saving ? '...' : <CheckCircle2 size={14} />}
                          </button>
                          <button className="inv-btn cancel" onClick={() => setEditingId(null)}>
                            <X size={14} />
                          </button>
                        </>
                      ) : (
                        <button className="inv-btn edit" onClick={() => startEdit(item)}>
                          <Edit3 size={13} />
                        </button>
                      )}
                    </div>
                  </div>

                  {isEditing ? (
                    <div className="inv-edit-form">
                      <div className="inv-edit-row">
                        <label>Operativos</label>
                        <input
                          type="number" min={0} max={item.total}
                          value={editValues.operativos}
                          onChange={e => setEditValues(v => ({ ...v, operativos: Number(e.target.value) }))}
                          className="inv-input"
                        />
                        <span className="inv-total">/ {item.total}</span>
                      </div>
                      <div className="inv-edit-row">
                        <label>Estado</label>
                        <select
                          value={editValues.estado}
                          onChange={e => setEditValues(v => ({ ...v, estado: e.target.value }))}
                          className="inv-select"
                        >
                          <option>Óptimo</option>
                          <option>Escaso</option>
                          <option>Mantenimiento</option>
                        </select>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="inv-progress-row">
                        <span className="inv-count">{item.operativos}/{item.total}</span>
                        <span className="inv-status" style={{ color: estadoColor[item.estado] }}>
                          {item.estado}
                        </span>
                      </div>
                      <div className="inv-bar-bg">
                        <div className="inv-bar-fill" style={{ width: `${pct}%`, background: barColor }} />
                      </div>
                      <div className="inv-revision">
                        Revisado: {item.ultima_revision}
                      </div>
                    </>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}

      {inventory.length === 0 && (
        <div className="analytics-empty">
          <Package size={28} strokeWidth={1.5} />
          <p>Sin recursos registrados</p>
        </div>
      )}
    </div>
  );
};

export default InventoryPanel;
