// src/pages/PartsFinder.jsx — Browse the real MIDAS catalogue (category-driven),
// with an optional "shopping for this vehicle" context.
import React, { useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Car, Plus, ShoppingCart, X, FileText, Package, Warehouse } from 'lucide-react';
import { vehicleCatalogue, makes, partCategories, findFitment } from '../data/catalogue';
import { useMidas } from '../context/MidasContext';
import StockLocator from '../components/StockLocator';

const rand = (n) => 'R ' + n.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function yearsFor(make, model) {
  const mv = vehicleCatalogue[make]?.find(m => m.model === model);
  if (!mv) return [];
  const min = mv.years[0], max = mv.years[mv.years.length - 1];
  const out = []; for (let y = max; y >= min; y--) out.push(y); return out;
}

export default function PartsFinder() {
  const navigate = useNavigate();
  const { createQuote, customers, showToast } = useMidas();

  const [vehicleMode, setVehicleMode] = useState(false);
  const [make, setMake] = useState('Toyota');
  const [model, setModel] = useState('Hilux');
  const [year, setYear] = useState(2018);
  const [category, setCategory] = useState('');
  const [query, setQuery] = useState('');
  const [cart, setCart] = useState([]);
  const [stockPart, setStockPart] = useState(null);

  const models = vehicleCatalogue[make] || [];
  const years = yearsFor(make, model);

  const results = useMemo(
    () => findFitment({ make: vehicleMode ? make : null, model: vehicleMode ? model : null, category, query }),
    [vehicleMode, make, model, category, query]
  );

  const onMakeChange = (m) => { setMake(m); const fm = vehicleCatalogue[m][0].model; setModel(fm); setYear(yearsFor(m, fm)[0]); };
  const onModelChange = (m) => { setModel(m); setYear(yearsFor(make, m)[0]); };

  const addToCart = (p) => {
    if (cart.find(c => c.id === p.id)) { showToast('Already in quote basket', 'info'); return; }
    setCart(prev => [...prev, { ...p, qty: 1 }]);
    showToast(`${p.name} added to basket`, 'success');
  };
  const removeFromCart = (id) => setCart(prev => prev.filter(c => c.id !== id));
  const setQty = (id, qty) => setCart(prev => prev.map(c => c.id === id ? { ...c, qty: Number.isFinite(qty) ? Math.max(1, qty) : 1 } : c));
  const basketTotal = cart.reduce((s, c) => s + c.price * c.qty, 0);

  const buildQuote = () => {
    if (!cart.length) { showToast('Basket is empty', 'error'); return; }
    const cust = customers[0];
    createQuote({
      customerId: cust.id, customerName: cust.name, branchId: cust.branchId,
      vehicle: vehicleMode ? `${make} ${model} ${year}` : 'Counter sale',
      lines: cart.map(c => ({ partNo: c.partNo, desc: `${c.brand} ${c.name}`, qty: c.qty, unit: c.price })),
    });
    setCart([]);
    navigate('/quotes');
  };

  const activeCat = partCategories.find(c => c.id === category);

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <h2>Parts Finder</h2>
          <p>Browse the live MIDAS catalogue by category — real stock, brands & pricing</p>
        </div>
      </div>

      {/* Search + optional vehicle */}
      <div className="card card-p mb-20">
        <div style={{ display: 'flex', gap: 12, alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div className="input-group" style={{ flex: 1, minWidth: 260 }}>
            <label className="input-label">Search catalogue</label>
            <div className="input-icon-wrap">
              <Search size={15} className="icon" />
              <input className="input" placeholder="Part name, SKU or brand — e.g. 5W-40, MI5W40, Osram…" value={query} onChange={e => setQuery(e.target.value)} />
            </div>
          </div>
          <button className={`btn btn-sm ${vehicleMode ? 'btn-primary' : 'btn-secondary'}`} style={{ height: 40 }} onClick={() => setVehicleMode(v => !v)}>
            <Car size={15} /> {vehicleMode ? 'Vehicle context on' : 'Shopping for a vehicle?'}
          </button>
        </div>

        {vehicleMode && (
          <div className="fit-selector" style={{ marginTop: 14 }}>
            <div className="input-group">
              <label className="input-label">Make</label>
              <select className="select" value={make} onChange={e => onMakeChange(e.target.value)}>{makes.map(m => <option key={m}>{m}</option>)}</select>
            </div>
            <div className="input-group">
              <label className="input-label">Model</label>
              <select className="select" value={model} onChange={e => onModelChange(e.target.value)}>{models.map(m => <option key={m.model} value={m.model}>{m.model}</option>)}</select>
            </div>
            <div className="input-group">
              <label className="input-label">Year</label>
              <select className="select" value={year} onChange={e => setYear(Number(e.target.value))}>{years.map(y => <option key={y}>{y}</option>)}</select>
            </div>
            <div style={{ gridColumn: 'span 2', fontSize: 12, color: 'var(--t4)', alignSelf: 'center' }}>
              Shows universal-fit stock plus parts specific to this vehicle. Vehicle is tagged on the quote.
            </div>
          </div>
        )}

      </div>

      {/* Real MIDAS category tiles */}
      <div className="cat-tiles mb-20">
        <button className={`cat-tile all ${category === '' ? 'active' : ''}`} onClick={() => setCategory('')}>
          <span className="cat-tile-emoji">🗂️</span>
          <span className="cat-tile-label">All Products</span>
        </button>
        {partCategories.map(c => (
          <button key={c.id} className={`cat-tile ${category === c.id ? 'active' : ''}`} onClick={() => setCategory(c.id)}>
            <img src={c.img} alt={c.label} loading="lazy" />
            <span className="cat-tile-overlay" />
            <span className="cat-tile-label">{c.label}</span>
          </button>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: cart.length ? '1fr 340px' : '1fr', gap: 20 }}>
        <div className="card" style={{ overflow: 'hidden' }}>
          <div className="widget-header">
            <div className="widget-title">
              <Package size={15} color="var(--brand)" />
              {activeCat ? activeCat.label : 'All products'}{vehicleMode && ` · ${make} ${model} ${year}`}
              <span className="badge badge-neutral" style={{ marginLeft: 6 }}>{results.length} items</span>
            </div>
          </div>
          {results.length === 0 ? (
            <div className="empty-state"><div className="empty-icon"><Search size={26} color="var(--t4)" /></div><h4>No matching products</h4><p>Try another category or clear your search.</p></div>
          ) : (
            <div>
              {results.map(p => (
                <div key={p.id} className="part-row">
                  <div className="part-thumb">{p.img ? <img src={p.img} alt={p.name} loading="lazy" onError={e => { e.currentTarget.style.display = 'none'; e.currentTarget.parentNode.textContent = p.emoji; }} /> : p.emoji}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--t1)' }}>{p.name}</div>
                    <div style={{ fontSize: 11.5, color: 'var(--t4)', marginTop: 2 }}>
                      <span style={{ color: 'var(--brand)', fontWeight: 700 }}>{p.brand}</span> · <span className="mono">{p.partNo}</span> · {p.fitment === 'universal' ? 'Universal fit' : `${p.fitment.make} ${p.fitment.model}${p.fitment.yearFrom ? ' ' + p.fitment.yearFrom + '+' : ''}`}
                    </div>
                  </div>
                  <button className="stock-pill-btn" title="Check stock across all 9 DCs" onClick={() => setStockPart(p)}>
                    <span className={`stock-pill ${p.stockStatus}`}>{p.stockStatus === 'in' ? `${p.stock} here` : p.stockStatus === 'low' ? `${p.stock} left` : 'Out here'}</span>
                    <Warehouse size={13} color="var(--t4)" />
                  </button>
                  <div style={{ width: 110, textAlign: 'right', fontWeight: 900, color: 'var(--t1)' }}>{rand(p.price)}</div>
                  <button className="btn btn-secondary btn-sm" onClick={() => addToCart(p)}><Plus size={13} /> Add</button>
                </div>
              ))}
            </div>
          )}
        </div>

        {cart.length > 0 && (
          <div className="card card-p" style={{ height: 'fit-content', position: 'sticky', top: 84 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
              <ShoppingCart size={16} color="var(--brand)" />
              <h3 style={{ fontSize: 15 }}>Quote Basket</h3>
              <span className="badge badge-primary" style={{ marginLeft: 'auto' }}>{cart.length}</span>
            </div>
            {cart.map(c => (
              <div key={c.id} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--b1)' }}>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--t1)' }} className="truncate">{c.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--t5)' }}>{rand(c.price)} ea</div>
                </div>
                <input type="number" min="1" value={c.qty} onChange={e => setQty(c.id, Number(e.target.value))} className="input" style={{ width: 56, padding: '6px 8px', textAlign: 'center' }} />
                <button className="btn btn-icon btn-ghost" onClick={() => removeFromCart(c.id)}><X size={14} /></button>
              </div>
            ))}
            <div className="flex-between mt-16 mb-16">
              <span style={{ color: 'var(--t3)', fontSize: 13 }}>Subtotal (excl VAT)</span>
              <span style={{ fontWeight: 900, fontSize: 16, color: 'var(--t1)' }}>{rand(basketTotal)}</span>
            </div>
            <button className="btn btn-primary w-full" onClick={buildQuote}><FileText size={15} /> Create Quote</button>
          </div>
        )}
      </div>

      {stockPart && <StockLocator part={stockPart} onClose={() => setStockPart(null)} />}
    </div>
  );
}
