import React from 'react';
import { Package, X } from 'lucide-react';
import { useMidas } from '../context/MidasContext';

export default function StockLocator({ part, onClose }) {
  const { activeBranch, branches = [] } = useMidas();
  if (!part) return null;
  const branchName = branches.find((branch) => branch.id === activeBranch)?.name || 'Current branch';
  return <div className="modal-overlay" onClick={onClose}><div className="modal" onClick={(event) => event.stopPropagation()} style={{ maxWidth: 520 }}>
    <div className="modal-header"><div style={{ display: 'flex', gap: 13, alignItems: 'center' }}><div className="part-thumb" style={{ width: 46, height: 46 }}><Package size={18} /></div><div><div className="modal-title" style={{ fontSize: 16 }}>{part.name}</div><div style={{ fontSize: 12, color: 'var(--t4)', marginTop: 3 }}>{part.brand || ''} · <span className="mono">{part.partNo}</span></div></div></div><button className="btn btn-icon btn-ghost" onClick={onClose} aria-label="Close"><X size={16} /></button></div>
    <div className="table-wrapper"><table><thead><tr><th>Branch</th><th style={{ textAlign: 'right' }}>On hand</th></tr></thead><tbody><tr><td>{branchName}</td><td style={{ textAlign: 'right' }}>{Number(part.stock || 0)}</td></tr></tbody></table></div>
    <p style={{ marginTop: 14, fontSize: 12, color: 'var(--t4)' }}>Only this branch’s stock is available from the current catalogue API. Network stock and transfer requests are not configured.</p>
  </div></div>;
}
