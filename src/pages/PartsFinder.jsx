import React, { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FileText, Package, Plus, Search, ShoppingCart, X } from 'lucide-react';
import { useMidas } from '../context/MidasContext';

const money = (value) => `R ${Number(value || 0).toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function PartsFinder() {
  const navigate = useNavigate();
  const { state } = useLocation();
  const { parts = [], enquiries = [], createQuote, customers = [], showToast } = useMidas();
  const enquiry = enquiries.find((item) => item.id === state?.enquiryId);
  const [customerId, setCustomerId] = useState(enquiry?.customerId || '');
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState([]);
  const results = useMemo(() => {
    const term = query.trim().toLowerCase();
    return parts.filter((part) => !term || [part.name, part.partNo, part.brand, part.category].some((value) => String(value || '').toLowerCase().includes(term)));
  }, [parts, query]);
  const total = cart.reduce((sum, item) => sum + Number(item.price || 0) * item.qty, 0);

  const add = (part) => {
    setCart((items) => items.some((item) => item.id === part.id)
      ? items.map((item) => item.id === part.id ? { ...item, qty: item.qty + 1 } : item)
      : [...items, { ...part, qty: 1 }]);
  };
  const create = async () => {
    const customer = customers.find((item) => item.id === customerId);
    if (!cart.length) return showToast('Add at least one catalogue item first', 'error');
    if (!customer) return showToast('Select a customer first', 'error');
    if (await createQuote({ enquiryId: enquiry?.id, customerId: customer.id, lines: cart.map((item) => ({ partNo: item.partNo, desc: `${item.brand || ''} ${item.name}`.trim(), qty: item.qty, unit: Number(item.price) })) }) === false) return;
    setCart([]);
    navigate('/quotes');
  };

  return <div className="page">
    <div className="page-header"><div className="page-header-left"><h2>Parts Finder</h2><p>Search catalogue items configured for your branch.</p></div></div>
    <div className="card card-p mb-20">
      <div className="input-group" style={{ maxWidth: 600 }}>
        <label className="input-label">Search catalogue</label>
        <div className="input-icon-wrap"><Search size={15} className="icon" /><input className="input" placeholder="Part name, SKU, brand or category" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
      </div>
    </div>
    <div style={{ display: 'grid', gridTemplateColumns: cart.length ? '1fr 340px' : '1fr', gap: 20 }}>
      <section className="card" style={{ overflow: 'hidden' }}>
        <div className="widget-header"><div className="widget-title"><Package size={15} color="var(--brand)" /> Branch catalogue <span className="badge badge-neutral" style={{ marginLeft: 6 }}>{results.length}</span></div></div>
        {!parts.length ? <div className="empty-state"><div className="empty-icon"><Package size={26} color="var(--t4)" /></div><h4>No catalogue items configured</h4><p>Catalogue records will appear here after they are added for this branch.</p></div>
          : !results.length ? <div className="empty-state"><div className="empty-icon"><Search size={26} color="var(--t4)" /></div><h4>No matching products</h4><p>Try another search.</p></div>
            : results.map((part) => <div key={part.id} className="part-row">
              <div className="part-thumb"><Package size={18} color="var(--t4)" /></div>
              <div style={{ flex: 1, minWidth: 0 }}><div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--t1)' }}>{part.name}</div><div style={{ fontSize: 11.5, color: 'var(--t4)', marginTop: 2 }}><span style={{ color: 'var(--brand)', fontWeight: 700 }}>{part.brand || '—'}</span> · <span className="mono">{part.partNo}</span>{part.category ? ` · ${part.category}` : ''}</div></div>
              <span className={`stock-pill ${part.stockStatus || 'out'}`}>{Number(part.stock || 0)} in branch</span>
              <div style={{ width: 110, textAlign: 'right', fontWeight: 900, color: 'var(--t1)' }}>{money(part.price)}</div>
              <button className="btn btn-secondary btn-sm" onClick={() => add(part)}><Plus size={13} /> Add</button>
            </div>)}
      </section>
      {cart.length > 0 && <aside className="card card-p" style={{ height: 'fit-content', position: 'sticky', top: 84 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}><ShoppingCart size={16} color="var(--brand)" /><h3 style={{ fontSize: 15 }}>Quote basket</h3><span className="badge badge-primary" style={{ marginLeft: 'auto' }}>{cart.length}</span></div>
        {cart.map((item) => <div key={item.id} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--b1)' }}>
          <div style={{ flex: 1, minWidth: 0 }}><div className="truncate" style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--t1)' }}>{item.name}</div><div style={{ fontSize: 11, color: 'var(--t5)' }}>{money(item.price)} each</div></div>
          <input aria-label={`Quantity for ${item.name}`} type="number" min="1" value={item.qty} onChange={(event) => setCart((items) => items.map((row) => row.id === item.id ? { ...row, qty: Math.max(1, Number(event.target.value) || 1) } : row))} className="input" style={{ width: 56, padding: '6px 8px', textAlign: 'center' }} />
          <button className="btn btn-icon btn-ghost" aria-label={`Remove ${item.name}`} onClick={() => setCart((items) => items.filter((row) => row.id !== item.id))}><X size={14} /></button>
        </div>)}
        <div className="flex-between mt-16 mb-16"><span style={{ color: 'var(--t3)', fontSize: 13 }}>Subtotal</span><strong>{money(total)}</strong></div>
        <label className="input-label" htmlFor="quote-customer">Customer</label><select id="quote-customer" className="input mb-16" disabled={!!enquiry?.customerId} value={customerId} onChange={(event) => setCustomerId(event.target.value)}><option value="">Select customer</option>{customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.name}</option>)}</select>
        <button className="btn btn-primary w-full" onClick={create}><FileText size={15} /> Create quote</button>
      </aside>}
    </div>
  </div>;
}
