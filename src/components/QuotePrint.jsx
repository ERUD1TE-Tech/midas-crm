// src/components/QuotePrint.jsx — print-ready, MIDAS-branded quotation document.
// Rendered off-screen; the print stylesheet reveals only this on window.print().
import React from 'react';
import { quoteTotal } from '../data/quotes';
import { branchMap } from '../data/branches';

const zar = (n) => 'R ' + n.toLocaleString('en-ZA', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function QuotePrint({ quote }) {
  if (!quote) return null;
  const t = quoteTotal(quote);
  const branch = branchMap[quote.branchId] || {};
  const today = new Date().toLocaleDateString('en-ZA', { day: '2-digit', month: 'short', year: 'numeric' });

  return (
    <div className="print-root">
      <div className="qdoc">
        <div className="qdoc-head">
          <div>
            <img src="/brand/midas-logo-slogan.webp" alt="MIDAS" className="qdoc-logo" />
            <div className="qdoc-org">Part of Motus Aftermarket Parts · {branch.name || 'MIDAS'}</div>
            <div className="qdoc-org">{branch.region} · Tel {branch.phone || '086 036 7463'}</div>
          </div>
          <div className="qdoc-meta">
            <div className="qdoc-doctype">QUOTATION</div>
            <table>
              <tbody>
                <tr><td>Quote No</td><td>{quote.id}</td></tr>
                <tr><td>Date</td><td>{today}</td></tr>
                <tr><td>Valid until</td><td>{quote.validUntil}</td></tr>
                <tr><td>Branch</td><td>{branch.code}</td></tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="qdoc-parties">
          <div>
            <div className="qdoc-label">Prepared for</div>
            <div className="qdoc-cust">{quote.customerName}</div>
            <div className="qdoc-sub">Vehicle: {quote.vehicle || '—'}</div>
          </div>
          <div>
            <div className="qdoc-label">Fulfilment</div>
            <div className="qdoc-sub">Same-day from national DC · free delivery to workshop</div>
          </div>
        </div>

        <table className="qdoc-lines">
          <thead>
            <tr><th>Part No</th><th>Description</th><th className="r">Qty</th><th className="r">Unit</th><th className="r">Amount</th></tr>
          </thead>
          <tbody>
            {quote.lines.length === 0
              ? <tr><td colSpan={5} className="c">No line items on this quote.</td></tr>
              : quote.lines.map((l, i) => (
                <tr key={i}>
                  <td className="mono">{l.partNo}</td>
                  <td>{l.desc}</td>
                  <td className="r">{l.qty}</td>
                  <td className="r">{zar(l.unit)}</td>
                  <td className="r">{zar(l.qty * l.unit)}</td>
                </tr>
              ))}
          </tbody>
        </table>

        <div className="qdoc-totals">
          <div className="row"><span>Subtotal</span><span>{zar(t.sub)}</span></div>
          <div className="row"><span>VAT @ 15%</span><span>{zar(t.vat)}</span></div>
          <div className="row grand"><span>Total due</span><span>{zar(t.total)}</span></div>
        </div>

        <div className="qdoc-terms">
          <div className="qdoc-label">Terms</div>
          <p>Prices excl. VAT (VAT added at 15%, see total above) and valid until the date shown. E&amp;OE. Goods remain the property of MIDAS until paid in full. Trade accounts per agreed terms. Fitment subject to confirmation of vehicle details.</p>
        </div>

        <div className="qdoc-foot">
          <span className="brand">MIDAS</span>
          <span className="slogan">For the love of cars.</span>
        </div>
      </div>
    </div>
  );
}
