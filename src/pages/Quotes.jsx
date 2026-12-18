// src/pages/Quotes.jsx — Quote → Order pipeline
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { FileText, Send, CheckCircle2, X, ArrowRight, Building2, Car, Printer } from 'lucide-react';
import { quoteTotal } from '../utils/quoteTotal';

import { useMidas } from '../context/MidasContext';
import QuotePrint from '../components/QuotePrint';

const statusMeta = {
  draft:    { label: 'Draft',    cls: 'badge-neutral' },
  sent:     { label: 'Sent',     cls: 'badge-steel' },
  accepted: { label: 'Accepted', cls: 'badge-success' },
  declined: { label: 'Declined', cls: 'badge-danger' },
};

export default function Quotes() {
  const navigate = useNavigate();
  const { branches, quotes, scope, setQuoteStatus, convertQuoteToOrder } = useMidas();
  const branchMap=Object.fromEntries(branches.map(b=>[b.id,b]));
  const scoped = scope(quotes);
  const [open, setOpen] = useState(null);
  const [printQuote, setPrintQuote] = useState(null);

  const q = quotes.find(x => x.id === open);

  const doPrint = (quote) => {
    setPrintQuote(quote);
    setTimeout(() => window.print(), 60);
  };

  return (
    <div className="page">
      <div className="page-header">
        <div className="page-header-left">
          <h2>Quotes</h2>
          <p>{scoped.length} quotes · draft → sent → accepted → converted to order</p>
        </div>
        <div className="page-header-actions">
          <button className="btn btn-secondary btn-sm" onClick={() => navigate('/parts-finder')}><FileText size={14} /> New via Parts Finder</button>
        </div>
      </div>

      <div className="table-wrapper">
        <table>
          <thead>
            <tr>
              <th>Quote #</th><th>Customer</th><th>Vehicle</th><th>Branch</th><th>Lines</th><th>Total (incl VAT)</th><th>Status</th><th></th>
            </tr>
          </thead>
          <tbody>
            {scoped.map(quote => {
              const { total } = quoteTotal(quote);
              return (
                <tr key={quote.id} onClick={() => setOpen(quote.id)}>
                  <td className="td-primary mono">{quote.id}</td>
                  <td>{quote.customerName}</td>
                  <td style={{ color: 'var(--t3)' }}><Car size={12} style={{ verticalAlign: -1, marginRight: 4 }} />{quote.vehicle}</td>
                  <td style={{ color: 'var(--t4)' }}>{branchMap[quote.branchId]?.name}</td>
                  <td>{quote.lines.length}</td>
                  <td className="td-primary">R {total.toLocaleString(undefined, { maximumFractionDigits: 0 })}</td>
                  <td><span className={`badge ${statusMeta[quote.status]?.cls}`}>{statusMeta[quote.status]?.label}</span></td>
                  <td style={{ textAlign: 'right' }}>
                    {quote.status === 'accepted'
                      ? <button className="btn btn-primary btn-sm" onClick={(e) => { e.stopPropagation(); convertQuoteToOrder(quote.id); }}>Confirm order <ArrowRight size={12} /></button>
                      : <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); setOpen(quote.id); }}>View</button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* Quote detail modal */}
      {q && (
        <div className="modal-overlay" onClick={() => setOpen(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <div className="modal-title mono">{q.id}</div>
                <div style={{ display: 'flex', gap: 12, marginTop: 6, fontSize: 12, color: 'var(--t4)', flexWrap: 'wrap' }}>
                  <span>{q.customerName}</span>
                  <span><Car size={12} style={{ verticalAlign: -1 }} /> {q.vehicle}</span>
                  <span><Building2 size={12} style={{ verticalAlign: -1 }} /> {branchMap[q.branchId]?.name}</span>
                </div>
              </div>
              <button className="btn btn-icon btn-ghost" onClick={() => setOpen(null)}><X size={16} /></button>
            </div>

            <div className="table-wrapper mb-16">
              <table>
                <thead><tr><th>Part No</th><th>Description</th><th style={{ textAlign: 'right' }}>Qty</th><th style={{ textAlign: 'right' }}>Unit</th><th style={{ textAlign: 'right' }}>Line</th></tr></thead>
                <tbody>
                  {q.lines.length === 0 && <tr><td colSpan={5} style={{ textAlign: 'center', color: 'var(--t5)' }}>No lines yet — add parts from the Parts Finder.</td></tr>}
                  {q.lines.map((l, i) => (
                    <tr key={i} style={{ cursor: 'default' }}>
                      <td className="mono" style={{ color: 'var(--t4)' }}>{l.partNo}</td>
                      <td className="td-primary">{l.desc}</td>
                      <td style={{ textAlign: 'right' }}>{l.qty}</td>
                      <td style={{ textAlign: 'right' }}>R {l.unit.toLocaleString()}</td>
                      <td style={{ textAlign: 'right', fontWeight: 700, color: 'var(--t1)' }}>R {(l.qty * l.unit).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {(() => { const t = quoteTotal(q); return (
              <div style={{ marginLeft: 'auto', width: 260 }}>
                <div className="stat-row"><span className="stat-row-label">Subtotal</span><span className="stat-row-value">R {t.sub.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span></div>
                <div className="stat-row"><span className="stat-row-label">VAT (15%)</span><span className="stat-row-value">R {t.vat.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span></div>
                <div className="stat-row"><span className="stat-row-label" style={{ fontWeight: 700, color: 'var(--t1)' }}>Total</span><span className="stat-row-value" style={{ fontSize: 16, color: 'var(--brand-soft)' }}>R {t.total.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span></div>
              </div>
            ); })()}

            <div style={{ display: 'flex', gap: 10, marginTop: 22, flexWrap: 'wrap' }}>
              <button className="btn btn-secondary" onClick={() => { setQuoteStatus(q.id, 'sent'); }}><Send size={14} /> Mark as sent</button>
              <button className="btn btn-secondary" onClick={() => setQuoteStatus(q.id, 'accepted')}><CheckCircle2 size={14} /> Mark accepted</button>
              <button className="btn btn-secondary" onClick={() => doPrint(q)}><Printer size={14} /> Print / PDF</button>
              {q.status === 'accepted' && (
                <button className="btn btn-primary" style={{ marginLeft: 'auto' }} onClick={() => { convertQuoteToOrder(q.id); setOpen(null); }}>
                  Confirm order <ArrowRight size={14} />
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <QuotePrint branchInfo={branchMap[printQuote?.branchId]} quote={printQuote} />
    </div>
  );
}
