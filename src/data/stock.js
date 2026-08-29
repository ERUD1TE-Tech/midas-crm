// src/data/stock.js — MIDAS / Motus Aftermarket Parts distribution network
// 9 warehouses incl. 2 national import DCs (JHB + Durban). Live stock lookup is mocked
// deterministically so the same SKU always shows the same network availability.

export const distributionCentres = [
  { id: 'dc-lin', code: 'LIN', name: 'Linbro Park DC', city: 'Johannesburg', type: 'National Import DC', region: 'Gauteng' },
  { id: 'dc-mob', code: 'MOB', name: 'Mobeni DC',      city: 'Durban',       type: 'National Import DC', region: 'KwaZulu-Natal' },
  { id: 'dc-mtg', code: 'MTG', name: 'Montague Gardens DC', city: 'Cape Town', type: 'Regional DC', region: 'Western Cape' },
  { id: 'dc-mrk', code: 'MRK', name: 'Markman DC',     city: 'Gqeberha',     type: 'Regional DC', region: 'Eastern Cape' },
  { id: 'dc-sil', code: 'SIL', name: 'Silverton DC',   city: 'Pretoria',     type: 'Regional DC', region: 'Gauteng' },
  { id: 'dc-pnt', code: 'PNT', name: 'Pinetown DC',    city: 'Pinetown',     type: 'Satellite DC', region: 'KwaZulu-Natal' },
  { id: 'dc-blm', code: 'BLM', name: 'Bloemfontein DC', city: 'Bloemfontein', type: 'Satellite DC', region: 'Free State' },
  { id: 'dc-nel', code: 'NEL', name: 'Nelspruit DC',   city: 'Mbombela',     type: 'Satellite DC', region: 'Mpumalanga' },
  { id: 'dc-elo', code: 'ELO', name: 'East London DC', city: 'East London',  type: 'Satellite DC', region: 'Eastern Cape' },
];

function hash(str) { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0); }

// Deterministic stock for a part across the whole network.
export function stockAcross(partNo) {
  const rows = distributionCentres.map(dc => {
    const v = hash(partNo + dc.code) % 100;
    // National import DCs hold deeper stock
    const cap = dc.type.startsWith('National') ? 120 : dc.type === 'Regional DC' ? 60 : 30;
    const qty = v > 84 ? 0 : Math.round((v / 100) * cap);
    return { ...dc, qty, eta: dc.type.startsWith('National') ? 'Same day' : dc.type === 'Regional DC' ? 'Next day' : '1–2 days' };
  });
  const total = rows.reduce((s, r) => s + r.qty, 0);
  return { rows, total };
}
