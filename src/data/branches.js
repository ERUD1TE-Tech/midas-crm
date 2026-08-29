// src/data/branches.js — MIDAS franchise network (HQ view)

export const branches = [
  {
    id: 'br-mid', code: 'MID', name: 'Midas Midrand', region: 'Gauteng',
    manager: 'Johan Pretorius', phone: '011 312 4455', dc: 'Linbro Park DC',
    lat: -25.99, lng: 28.13, staff: 14, tradeAccounts: 168,
    monthRevenue: 1842000, monthTarget: 1750000, openEnquiries: 12, fillRate: 96.4, status: 'active',
  },
  {
    id: 'br-cpt', code: 'CPT', name: 'Midas Paarden Eiland', region: 'Western Cape',
    manager: 'Ashwin Daniels', phone: '021 510 8890', dc: 'Montague Gardens DC',
    lat: -33.90, lng: 18.48, staff: 11, tradeAccounts: 142,
    monthRevenue: 1523000, monthTarget: 1600000, openEnquiries: 9, fillRate: 93.1, status: 'active',
  },
  {
    id: 'br-dbn', code: 'DBN', name: 'Midas Pinetown', region: 'KwaZulu-Natal',
    manager: 'Previn Naidoo', phone: '031 701 2234', dc: 'Mobeni DC',
    lat: -29.81, lng: 30.87, staff: 9, tradeAccounts: 97,
    monthRevenue: 1104000, monthTarget: 1200000, openEnquiries: 7, fillRate: 91.8, status: 'active',
  },
  {
    id: 'br-pta', code: 'PTA', name: 'Midas Silverton', region: 'Gauteng',
    manager: 'Lerato Mahlangu', phone: '012 804 5567', dc: 'Linbro Park DC',
    lat: -25.74, lng: 28.30, staff: 10, tradeAccounts: 121,
    monthRevenue: 1310000, monthTarget: 1250000, openEnquiries: 8, fillRate: 95.2, status: 'active',
  },
  {
    id: 'br-plz', code: 'PLZ', name: 'Midas Port Elizabeth', region: 'Eastern Cape',
    manager: 'Wandile Kani', phone: '041 453 7712', dc: 'Markman DC',
    lat: -33.96, lng: 25.60, staff: 8, tradeAccounts: 78,
    monthRevenue: 842000, monthTarget: 950000, openEnquiries: 5, fillRate: 89.7, status: 'watch',
  },
  {
    id: 'br-blm', code: 'BLM', name: 'Midas Bloemfontein', region: 'Free State',
    manager: 'Riaan Steyn', phone: '051 447 9980', dc: 'Bloem Satellite DC',
    lat: -29.12, lng: 26.21, staff: 7, tradeAccounts: 64,
    monthRevenue: 716000, monthTarget: 700000, openEnquiries: 4, fillRate: 92.5, status: 'active',
  },
];

export const branchMap = Object.fromEntries(branches.map(b => [b.id, b]));
