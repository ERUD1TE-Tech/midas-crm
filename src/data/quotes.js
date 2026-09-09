// src/data/quotes.js — Quotes and Orders (quote → order pipeline)

export const quotesData = [
  {
    id: 'QUO-2041', enquiryId: 'enq-1002', customerId: 'cust-003', customerName: 'Kani Fleet Services',
    branchId: 'br-bredasdorp', vehicle: 'Mercedes Sprinter 2018', status: 'accepted',
    createdAt: '2026-07-17T15:20:00Z', validUntil: '2026-07-31',
    lines: [
      { partNo: 'FI-MER-1442', desc: 'MANN Major Service Kit', qty: 3, unit: 3400, },
      { partNo: 'EN-MER-1450', desc: 'Castrol 5W-40 Synthetic 5L', qty: 3, unit: 665 },
    ],
    vat: true,
  },
  {
    id: 'QUO-2044', enquiryId: 'enq-1006', customerId: 'cust-006', customerName: 'Fatima Adams',
    branchId: 'br-midrand', vehicle: 'Hyundai i20 2020', status: 'sent',
    createdAt: '2026-07-18T07:05:00Z', validUntil: '2026-07-25',
    lines: [
      { partNo: 'EL-HYU-1620', desc: 'Bosch Wiper Blade Set', qty: 1, unit: 240 },
      { partNo: 'FI-HYU-1610', desc: 'MANN Cabin/Pollen Filter', qty: 1, unit: 180 },
    ],
    vat: true,
  },
  {
    id: 'QUO-2038', enquiryId: 'enq-1005', customerId: 'cust-007', customerName: 'Highveld Diesel & Auto',
    branchId: 'br-bredasdorp', vehicle: 'Nissan Navara 2021', status: 'accepted',
    createdAt: '2026-07-16T10:45:00Z', validUntil: '2026-07-30',
    lines: [
      { partNo: 'CL-NIS-1533', desc: 'Sachs Clutch Kit 3-piece', qty: 1, unit: 6900 },
      { partNo: 'SU-NIS-1520', desc: 'Monroe Front Shock Absorber', qty: 2, unit: 2275 },
    ],
    vat: true,
  },
  {
    id: 'QUO-2045', enquiryId: 'enq-1004', customerId: 'cust-005', customerName: 'Silverton Panelbeaters',
    branchId: 'br-paarl', vehicle: 'BMW 320i F30 2015', status: 'draft',
    createdAt: '2026-07-18T08:55:00Z', validUntil: '2026-08-01',
    lines: [
      { partNo: 'BO-BMW-1588', desc: 'DEPO Headlight Assembly LH', qty: 1, unit: 6400 },
      { partNo: 'BO-BMW-1590', desc: 'TYC Front Bumper', qty: 1, unit: 3400 },
    ],
    vat: true,
  },
];

export const ordersData = [
  {
    id: 'ORD-5061', quoteId: 'QUO-2038', customerId: 'cust-007', customerName: 'Highveld Diesel & Auto',
    branchId: 'br-bredasdorp', vehicle: 'Nissan Navara 2021', total: 11450,
    status: 'picking', placedAt: '2026-07-17T11:00:00Z', fulfilment: 'collect',
    lines: 3, backorder: false, eta: '2026-07-18',
  },
  {
    id: 'ORD-5058', quoteId: 'QUO-2029', customerId: 'cust-001', customerName: 'RaceTech Auto Repairs',
    branchId: 'br-paarl', vehicle: 'Ford Ranger 2020', total: 5240,
    status: 'delivered', placedAt: '2026-07-15T09:30:00Z', fulfilment: 'delivery',
    lines: 4, backorder: false, eta: '2026-07-15',
  },
  {
    id: 'ORD-5063', quoteId: 'QUO-2041', customerId: 'cust-003', customerName: 'Kani Fleet Services',
    branchId: 'br-bredasdorp', vehicle: 'Mercedes Sprinter 2018', total: 14200,
    status: 'allocated', placedAt: '2026-07-18T06:35:00Z', fulfilment: 'collect',
    lines: 6, backorder: true, eta: '2026-07-19',
  },
  {
    id: 'ORD-5055', quoteId: 'QUO-2021', customerId: 'cust-002', customerName: 'Southern Suburbs Motors',
    branchId: 'br-paarl', vehicle: 'VW Polo 2019', total: 2890,
    status: 'delivered', placedAt: '2026-07-14T14:10:00Z', fulfilment: 'delivery',
    lines: 2, backorder: false, eta: '2026-07-14',
  },
  {
    id: 'ORD-5064', quoteId: 'QUO-2033', customerId: 'cust-005', customerName: 'Silverton Panelbeaters',
    branchId: 'br-paarl', vehicle: 'BMW X3 2017', total: 7620,
    status: 'confirmed', placedAt: '2026-07-18T07:50:00Z', fulfilment: 'collect',
    lines: 3, backorder: false, eta: '2026-07-19',
  },
];

export const orderStatuses = [
  { id: 'confirmed', label: 'Confirmed', color: '#3B82F6' },
  { id: 'allocated', label: 'Allocated', color: '#8B5CF6' },
  { id: 'picking',   label: 'Picking',   color: '#F59E0B' },
  { id: 'delivered', label: 'Delivered', color: '#22C55E' },
];

export function quoteTotal(q) {
  const sub = q.lines.reduce((s, l) => s + l.qty * l.unit, 0);
  const vat = q.vat ? sub * 0.15 : 0;
  return { sub, vat, total: sub + vat };
}

// Two seed orders above (ORD-5061, ORD-5063) were hardcoded with totals that
// didn't reconcile with their linked quote's actual VAT-inclusive total
// (found 2026-08-29 — one had VAT silently dropped, the other an unrelated
// number). Deriving them from quoteTotal() here, once, keeps the seed data
// internally consistent without duplicating the math by hand again.
for (const order of ordersData) {
  const quote = quotesData.find(q => q.id === order.quoteId);
  if (quote) order.total = Math.round(quoteTotal(quote).total * 100) / 100;
}
