// src/components/StockLocator.jsx — live availability of a part across the DC network
import React from 'react';
import { X, Warehouse, Truck, Check } from 'lucide-react';
import { stockAcross } from '../data/stock';
import { useMidas } from '../context/MidasContext';

const rand = (n) => 'R ' + n.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function StockLocator({ part, onClose }) {
  const { showToast } = useMidas();
  if (!part) return null;
  const { rows, total } = stockAcross(part.partNo);

  const requestTransfer = (dc) => {
    showToast(`Transfer requested: ${part.name} from ${dc.name} → your branch`, 'success');
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal" onClick={e => e.stopPropagation()} style={{ maxWidth: 640 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', gap: 13, alignItems: 'center' }}>
            <div className="part-thumb" style={{ width: 46, height: 46 }}>
              {part.img ? <img src={part.img} alt={part.name} /> : part.emoji}
            </div>
            <div>
              <div className="modal-title" style={{ fontSize: 16 }}>{part.name}</div>
              <div style={{ fontSize: 12, color: 'var(--t4)', marginTop: 3 }}>
                <span style={{ color: 'var(--brand-soft)', fontWeight: 700 }}>{part.brand}</span> · <span className="mono">{part.partNo}</span> · {rand(part.price)}
              </div>
            </div>
          </div>
          <button className="btn btn-icon btn-ghost" onClick={onClose}><X size={16} /></button>
        </div>

        <div className="flex-between mb-16">
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13, color: 'var(--t3)' }}>
            <Warehouse size={15} color="var(--brand-soft)" /> Network availability across 9 distribution centres
          </div>
          <span className="badge badge-success">{total} units nationally</span>
        </div>

        <div className="table-wrapper">
          <table>
            <thead><tr><th>Distribution Centre</th><th>Type</th><th style={{ textAlign: 'right' }}>On hand</th><th>ETA</th><th></th></tr></thead>
            <tbody>
              {rows.map(dc => (
                <tr key={dc.id} style={{ cursor: 'default' }}>
                  <td className="td-primary">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
                      <span style={{ width: 26, height: 26, borderRadius: 6, background: 'var(--brand-faint)', color: 'var(--brand-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 10, fontWeight: 800 }}>{dc.code}</span>
                      <div>
                        <div>{dc.name}</div>
                        <div style={{ fontSize: 10.5, color: 'var(--t5)' }}>{dc.city}</div>
                      </div>
                    </div>
                  </td>
                  <td style={{ color: 'var(--t4)', fontSize: 12 }}>{dc.type.replace(' DC', '')}</td>
                  <td style={{ textAlign: 'right' }} className="tnum">
                    {dc.qty === 0
                      ? <span className="stock-pill out">0</span>
                      : <span className={`stock-pill ${dc.qty < 6 ? 'low' : 'in'}`}>{dc.qty}</span>}
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--t3)' }}>{dc.qty === 0 ? '—' : dc.eta}</td>
                  <td style={{ textAlign: 'right' }}>
                    <button className="btn btn-secondary btn-sm" disabled={dc.qty === 0} style={dc.qty === 0 ? { opacity: 0.4, cursor: 'not-allowed' } : {}} onClick={() => dc.qty > 0 && requestTransfer(dc)}>
                      <Truck size={12} /> Transfer
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div style={{ marginTop: 16, display: 'flex', alignItems: 'center', gap: 8, fontSize: 12, color: 'var(--t4)' }}>
          <Check size={14} color="var(--success)" /> National import DCs (Linbro Park &amp; Mobeni) ship same-day on the owned delivery fleet.
        </div>
      </div>
    </div>
  );
}
