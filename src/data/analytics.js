// src/data/analytics.js — Dashboard + analytics mock series

export const revenueByMonth = [
  { month: 'Jan', revenue: 5940000, orders: 1820, quotes: 2610 },
  { month: 'Feb', revenue: 6120000, orders: 1905, quotes: 2740 },
  { month: 'Mar', revenue: 6780000, orders: 2110, quotes: 2980 },
  { month: 'Apr', revenue: 6410000, orders: 1998, quotes: 2870 },
  { month: 'May', revenue: 7050000, orders: 2240, quotes: 3120 },
  { month: 'Jun', revenue: 7320000, orders: 2331, quotes: 3260 },
  { month: 'Jul', revenue: 7737000, orders: 2456, quotes: 3410 },
];

// Where enquiries come from
export const channelAttribution = [
  { channel: 'WhatsApp', value: 31, color: '#25D366' },
  { channel: 'Trade Desk / Phone', value: 27, color: '#F59E0B' },
  { channel: 'Walk-in', value: 18, color: '#F5631E' },
  { channel: 'Online', value: 15, color: '#3B82F6' },
  { channel: 'Email', value: 9, color: '#818CF8' },
];

// Revenue by real MIDAS product category
export const categoryRevenue = [
  { category: 'Accessories & Car Care', value: 26, color: '#F5631E' },
  { category: 'Tools', value: 23, color: '#1E293B' },
  { category: 'Breakdown & Emergency', value: 14, color: '#DC2626' },
  { category: 'Lubricants & Additives', value: 13, color: '#7C3AED' },
  { category: 'Auto Electrical', value: 11, color: '#F59E0B' },
  { category: 'Workshop & Garage', value: 8, color: '#0F766E' },
  { category: 'Anti-Freeze', value: 5, color: '#0EA5E9' },
];

// Top vehicles by parts demand
export const topVehicles = [
  { vehicle: 'Toyota Hilux', share: 18, enquiries: 214 },
  { vehicle: 'Ford Ranger', share: 14, enquiries: 168 },
  { vehicle: 'VW Polo', share: 12, enquiries: 141 },
  { vehicle: 'Toyota Corolla', share: 9, enquiries: 108 },
  { vehicle: 'Isuzu KB / D-Max', share: 8, enquiries: 96 },
  { vehicle: 'VW Golf', share: 7, enquiries: 84 },
];

// Live activity feed for dashboard
export const activityFeed = [
  { id: 'a1', contact: 'RaceTech Auto Repairs', avatar: 'RT', color: '#E4002B', msg: 'Front pads + discs enquiry — Hilux 2018', time: '3m ago', channel: 'whatsapp', kind: 'enquiry' },
  { id: 'a2', contact: 'Kani Fleet Services', avatar: 'KF', color: '#F59E0B', msg: 'Accepted quote QUO-2041 (R14,200)', time: '12m ago', channel: 'email', kind: 'won' },
  { id: 'a3', contact: 'Sipho Ndlovu', avatar: 'SN', color: '#22C55E', msg: 'Battery fitment enquiry — Golf 6 1.4', time: '18m ago', channel: 'web', kind: 'enquiry' },
  { id: 'a4', contact: 'Highveld Diesel', avatar: 'HD', color: '#EF4444', msg: 'Order ORD-5061 moved to Picking', time: '34m ago', channel: 'whatsapp', kind: 'order' },
  { id: 'a5', contact: 'Southern Suburbs Motors', avatar: 'SS', color: '#3B82F6', msg: 'Urgent timing belt kit — Polo TSI', time: '41m ago', channel: 'email', kind: 'enquiry' },
  { id: 'a6', contact: 'Silverton Panelbeaters', avatar: 'SP', color: '#8B5CF6', msg: 'Headlight + bumper quote drafting', time: '58m ago', channel: 'phone', kind: 'quote' },
];
