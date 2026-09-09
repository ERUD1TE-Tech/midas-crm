// src/data/customers.js — Trade accounts (workshops) + retail customers

export const customers = [
  {
    id: 'cust-001', type: 'trade', name: 'RaceTech Auto Repairs', contactName: 'Deon Fourie',
    accountNo: 'TRD-40118', email: 'parts@racetech.co.za', phone: '+27 82 551 2210',
    branchId: 'br-paarl', creditLimit: 80000, balance: 42350, terms: '30 days',
    channels: ['whatsapp', 'phone', 'counter'], status: 'active', rating: 'A',
    ytdSpend: 486200, orders: 128, initials: 'RT', avatarColor: '#E4002B',
    vehicles: [
      { make: 'Toyota', model: 'Hilux', year: 2018, reg: 'CA 214-671' },
      { make: 'Ford', model: 'Ranger', year: 2020, reg: 'CA 552-119' },
    ],
    tags: ['workshop', 'vip', 'fleet'],
  },
  {
    id: 'cust-002', type: 'trade', name: 'Southern Suburbs Motors', contactName: 'Yolanda Peters',
    accountNo: 'TRD-40233', email: 'orders@ssmotors.co.za', phone: '+27 83 447 9921',
    branchId: 'br-paarl', creditLimit: 60000, balance: 18900, terms: '30 days',
    channels: ['email', 'phone'], status: 'active', rating: 'A',
    ytdSpend: 372800, orders: 94, initials: 'SS', avatarColor: '#3B82F6',
    vehicles: [
      { make: 'Volkswagen', model: 'Polo', year: 2019, reg: 'CF 118-902' },
    ],
    tags: ['workshop', 'repeat'],
  },
  {
    id: 'cust-003', type: 'trade', name: 'Kani Fleet Services', contactName: 'Wandile Kani',
    accountNo: 'TRD-40567', email: 'admin@kanifleet.co.za', phone: '+27 84 220 3345',
    branchId: 'br-bredasdorp', creditLimit: 120000, balance: 96700, terms: '60 days',
    channels: ['email', 'counter', 'whatsapp'], status: 'watch', rating: 'B',
    ytdSpend: 611400, orders: 156, initials: 'KF', avatarColor: '#F59E0B',
    vehicles: [
      { make: 'Mercedes', model: 'Sprinter', year: 2018, reg: 'ND 771-233' },
      { make: 'Isuzu', model: 'KB / D-Max', year: 2017, reg: 'ND 209-887' },
    ],
    tags: ['fleet', 'high-balance'],
  },
  {
    id: 'cust-004', type: 'retail', name: 'Sipho Ndlovu', contactName: 'Sipho Ndlovu',
    accountNo: 'RET-88201', email: 'sipho.ndlovu@gmail.com', phone: '+27 71 903 4412',
    branchId: 'br-midrand', creditLimit: 0, balance: 0, terms: 'COD',
    channels: ['whatsapp', 'web'], status: 'active', rating: '—',
    ytdSpend: 8450, orders: 6, initials: 'SN', avatarColor: '#22C55E',
    vehicles: [
      { make: 'Volkswagen', model: 'Golf', year: 2013, reg: 'NP 442-118' },
    ],
    tags: ['diy', 'online'],
  },
  {
    id: 'cust-005', type: 'trade', name: 'Silverton Panelbeaters', contactName: 'Lerato Mahlangu',
    accountNo: 'TRD-40890', email: 'quotes@silvertonpanel.co.za', phone: '+27 82 118 7756',
    branchId: 'br-paarl', creditLimit: 50000, balance: 12100, terms: '30 days',
    channels: ['phone', 'counter', 'email'], status: 'active', rating: 'A',
    ytdSpend: 288900, orders: 71, initials: 'SP', avatarColor: '#8B5CF6',
    vehicles: [
      { make: 'BMW', model: '3 Series (E90/F30)', year: 2015, reg: 'GP 88-DR-GP' },
    ],
    tags: ['panel', 'body-parts'],
  },
  {
    id: 'cust-006', type: 'retail', name: 'Fatima Adams', contactName: 'Fatima Adams',
    accountNo: 'RET-88544', email: 'fatima.a@outlook.com', phone: '+27 60 774 2201',
    branchId: 'br-midrand', creditLimit: 0, balance: 0, terms: 'COD',
    channels: ['web', 'email'], status: 'active', rating: '—',
    ytdSpend: 3120, orders: 3, initials: 'FA', avatarColor: '#06B6D4',
    vehicles: [
      { make: 'Hyundai', model: 'i20', year: 2020, reg: 'CA 990-114' },
    ],
    tags: ['diy'],
  },
  {
    id: 'cust-007', type: 'trade', name: 'Highveld Diesel & Auto', contactName: 'Riaan Steyn',
    accountNo: 'TRD-41002', email: 'parts@highvelddiesel.co.za', phone: '+27 82 665 1129',
    branchId: 'br-bredasdorp', creditLimit: 90000, balance: 31500, terms: '30 days',
    channels: ['whatsapp', 'phone', 'email'], status: 'active', rating: 'A',
    ytdSpend: 442100, orders: 112, initials: 'HD', avatarColor: '#EF4444',
    vehicles: [
      { make: 'Toyota', model: 'Fortuner', year: 2019, reg: 'FS 220-661' },
      { make: 'Nissan', model: 'Navara', year: 2021, reg: 'FS 118-904' },
    ],
    tags: ['diesel', 'fleet'],
  },
  {
    id: 'cust-008', type: 'retail', name: 'Themba Mokoena', contactName: 'Themba Mokoena',
    accountNo: 'RET-88910', email: 'themba.m@gmail.com', phone: '+27 73 220 8890',
    branchId: 'br-bredasdorp', creditLimit: 0, balance: 0, terms: 'COD',
    channels: ['counter', 'whatsapp'], status: 'active', rating: '—',
    ytdSpend: 5640, orders: 4, initials: 'TM', avatarColor: '#F59E0B',
    vehicles: [
      { make: 'Ford', model: 'Fiesta', year: 2013, reg: 'GP 220-887' },
    ],
    tags: ['diy', 'walk-in'],
  },
];

export const customersById = Object.fromEntries(customers.map(c => [c.id, c]));
