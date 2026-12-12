// src/data/enquiries.js — Omnichannel conversations for Midas Bredasdorp (Respond.io-style).
// Every customer message across WhatsApp, Facebook, Instagram, TikTok, Email & Webchat in one inbox.
// conversation status: open → pending → closed. Sales stage kept as a lightweight lifecycle tag.

const baseEnquiries = [
  {
    id: 'enq-1001', ref: 'ENQ-1001',
    customerId: 'cust-001', customerName: 'RaceTech Auto Repairs', initials: 'RT', avatarColor: '#E4002B',
    channel: 'whatsapp', channelDetail: 'WhatsApp Business',
    branchId: 'br-paarl', assignedTo: 'Johan Pretorius',
    vehicle: { make: 'Toyota', model: 'Hilux', year: 2018, reg: 'CA 214-671' },
    subject: 'Front brake pads + discs for Hilux 2.4GD',
    stage: 'quoting', priority: 'high', unread: true,
    estValue: 3850, receivedAt: '2026-07-18T07:12:00Z', lastActivity: '2026-07-18T08:40:00Z',
    tags: ['trade', 'braking'],
    thread: [
      { at: '07:12', dir: 'inbound', channel: 'whatsapp', text: 'Morning Johan, need front pads and discs for a 2018 Hilux 2.4GD6. Customer waiting, how quick can you do it?' },
      { at: '07:15', dir: 'auto', channel: 'whatsapp', text: '🤖 Auto-ack: Thanks RaceTech! Your enquiry ENQ-1001 is with the Midrand trade desk. Fitment lookup started for Toyota Hilux 2018.' },
      { at: '08:40', dir: 'outbound', channel: 'whatsapp', text: 'Hi Deon — pulling Ferodo pads + ATE discs now, both in stock. Building your quote, 2 min.' },
    ],
  },
  {
    id: 'enq-1002', ref: 'ENQ-1002',
    customerId: 'cust-003', customerName: 'Kani Fleet Services', initials: 'KF', avatarColor: '#F59E0B',
    channel: 'email', channelDetail: 'Outlook / parts@',
    branchId: 'br-bredasdorp', assignedTo: 'Wandile Kani',
    vehicle: { make: 'Mercedes', model: 'Sprinter', year: 2018, reg: 'ND 771-233' },
    subject: 'Major service kit x3 Sprinter fleet',
    stage: 'quoted', priority: 'high', unread: false,
    estValue: 14200, receivedAt: '2026-07-17T14:05:00Z', lastActivity: '2026-07-18T06:30:00Z',
    tags: ['fleet', 'filters'],
    thread: [
      { at: 'Jul 17, 14:05', dir: 'inbound', channel: 'email', text: 'Please quote 3x major service kits for our 2018 Sprinter panel vans. Also need oil — 15L of 5W-40.' },
      { at: 'Jul 17, 15:20', dir: 'outbound', channel: 'email', text: 'Quote QUO-2041 attached: 3x MANN service kits + 15L Castrol. Total R14,200 incl VAT on your 60-day account.' },
      { at: 'Jul 18, 06:30', dir: 'inbound', channel: 'email', text: 'Approved. Please allocate stock, we collect Friday.' },
    ],
  },
  {
    id: 'enq-1003', ref: 'ENQ-1003',
    customerId: 'cust-004', customerName: 'Sipho Ndlovu', initials: 'SN', avatarColor: '#22C55E',
    channel: 'web', channelDetail: 'Online Parts Finder',
    branchId: 'br-midrand', assignedTo: null,
    vehicle: { make: 'Volkswagen', model: 'Golf', year: 2013, reg: 'NP 442-118' },
    subject: 'Battery for VW Golf 6 1.4 — which one fits?',
    stage: 'new', priority: 'normal', unread: true,
    estValue: 1650, receivedAt: '2026-07-18T09:02:00Z', lastActivity: '2026-07-18T09:02:00Z',
    tags: ['retail', 'battery'],
    thread: [
      { at: '09:02', dir: 'inbound', channel: 'web', text: 'Hi, my Golf 6 1.4 (2013) battery is dead. Which battery do I need and what does it cost? Can I collect in Pinetown today?' },
    ],
  },
  {
    id: 'enq-1004', ref: 'ENQ-1004',
    customerId: 'cust-005', customerName: 'Silverton Panelbeaters', initials: 'SP', avatarColor: '#8B5CF6',
    channel: 'phone', channelDetail: 'Trade desk call',
    branchId: 'br-paarl', assignedTo: 'Lerato Mahlangu',
    vehicle: { make: 'BMW', model: '3 Series (E90/F30)', year: 2015, reg: 'GP 88-DR-GP' },
    subject: 'LH headlight assembly F30 + front bumper',
    stage: 'quoting', priority: 'normal', unread: false,
    estValue: 9800, receivedAt: '2026-07-18T08:15:00Z', lastActivity: '2026-07-18T08:55:00Z',
    tags: ['panel', 'body'],
    thread: [
      { at: '08:15', dir: 'inbound', channel: 'phone', text: '☎ Call logged: Needs LH headlight assembly + front bumper for F30 320i 2015. Insurance job, needs quote on letterhead.' },
      { at: '08:55', dir: 'system', channel: 'phone', text: 'Checking DEPO headlight availability across Gauteng DCs — Linbro Park has 2.' },
    ],
  },
  {
    id: 'enq-1005', ref: 'ENQ-1005',
    customerId: 'cust-007', customerName: 'Highveld Diesel & Auto', initials: 'HD', avatarColor: '#EF4444',
    channel: 'whatsapp', channelDetail: 'WhatsApp Business',
    branchId: 'br-bredasdorp', assignedTo: 'Riaan Steyn',
    vehicle: { make: 'Nissan', model: 'Navara', year: 2021, reg: 'FS 118-904' },
    subject: 'Clutch kit + shocks Navara 2.5DDTi',
    stage: 'won', priority: 'high', unread: false,
    estValue: 11450, receivedAt: '2026-07-16T10:20:00Z', lastActivity: '2026-07-17T11:00:00Z',
    tags: ['fleet', 'clutch', 'converted'],
    thread: [
      { at: 'Jul 16, 10:20', dir: 'inbound', channel: 'whatsapp', text: 'Need a Sachs clutch kit and 2x front shocks for 2021 Navara. What we looking at?' },
      { at: 'Jul 16, 10:45', dir: 'outbound', channel: 'whatsapp', text: 'Sachs 3-piece kit R6,900 + 2x Monroe fronts R2,275ea. Quote QUO-2038 = R11,450.' },
      { at: 'Jul 17, 11:00', dir: 'system', channel: 'whatsapp', text: '✅ Quote accepted — converted to Order ORD-5061. Stock allocated at Bloemfontein.' },
    ],
  },
  {
    id: 'enq-1006', ref: 'ENQ-1006',
    customerId: 'cust-006', customerName: 'Fatima Adams', initials: 'FA', avatarColor: '#06B6D4',
    channel: 'web', channelDetail: 'Online Parts Finder',
    branchId: 'br-midrand', assignedTo: 'Ashwin Daniels',
    vehicle: { make: 'Hyundai', model: 'i20', year: 2020, reg: 'CA 990-114' },
    subject: 'Wiper blades + cabin filter i20',
    stage: 'quoted', priority: 'low', unread: false,
    estValue: 620, receivedAt: '2026-07-17T16:40:00Z', lastActivity: '2026-07-18T07:05:00Z',
    tags: ['retail', 'service'],
    thread: [
      { at: 'Jul 17, 16:40', dir: 'inbound', channel: 'web', text: 'Looking for wiper blades and a cabin/pollen filter for my 2020 i20. Do you deliver to Milnerton?' },
      { at: 'Jul 18, 07:05', dir: 'outbound', channel: 'email', text: 'Bosch wipers R240 + MANN cabin filter R180. Total R620 incl VAT. Free delivery over R500 — yes we deliver to Milnerton.' },
    ],
  },
  {
    id: 'enq-1007', ref: 'ENQ-1007',
    customerId: 'cust-002', customerName: 'Southern Suburbs Motors', initials: 'SS', avatarColor: '#3B82F6',
    channel: 'email', channelDetail: 'Outlook / orders@',
    branchId: 'br-paarl', assignedTo: 'Ashwin Daniels',
    vehicle: { make: 'Volkswagen', model: 'Polo', year: 2019, reg: 'CF 118-902' },
    subject: 'Timing belt kit + water pump Polo TSI',
    stage: 'new', priority: 'high', unread: true,
    estValue: 4300, receivedAt: '2026-07-18T08:50:00Z', lastActivity: '2026-07-18T08:50:00Z',
    tags: ['trade', 'engine'],
    thread: [
      { at: '08:50', dir: 'inbound', channel: 'email', text: 'Urgent — timing belt kit and water pump for 2019 Polo 1.0 TSI. Car is stripped on the ramp. Can you fit today?' },
    ],
  },
  {
    id: 'enq-1008', ref: 'ENQ-1008',
    customerId: 'cust-008', customerName: 'Themba Mokoena', initials: 'TM', avatarColor: '#F59E0B',
    channel: 'counter', channelDetail: 'Walk-in counter',
    branchId: 'br-bredasdorp', assignedTo: 'Johan Pretorius',
    vehicle: { make: 'Ford', model: 'Fiesta', year: 2013, reg: 'GP 220-887' },
    subject: 'Oil + oil filter for Fiesta service',
    stage: 'lost', priority: 'low', unread: false,
    estValue: 480, receivedAt: '2026-07-16T13:10:00Z', lastActivity: '2026-07-16T13:35:00Z',
    tags: ['retail', 'walk-in'],
    thread: [
      { at: 'Jul 16, 13:10', dir: 'inbound', channel: 'counter', text: '🏪 Walk-in: wants 5W-30 + oil filter for 2013 Fiesta 1.4.' },
      { at: 'Jul 16, 13:35', dir: 'system', channel: 'counter', text: '❌ Lost — customer left to compare price down the road. Follow-up SMS scheduled.' },
    ],
  },
];

// A few extra conversations to show off the omnichannel inbox (Facebook / Instagram / TikTok / Webchat).
const extraConversations = [
  {
    id: 'enq-1009', ref: 'CNV-1009',
    customerId: null, customerName: 'Elmarie van Zyl', initials: 'EV', avatarColor: '#E1306C',
    channel: 'instagram', channelDetail: 'Instagram DM · @CC Auto Spares',
    branchId: 'br-midrand', assignedTo: null,
    vehicle: { make: 'Volkswagen', model: 'Polo', year: 2016, reg: 'CBD' },
    subject: 'Seat covers seen on your Reel',
    stage: 'new', priority: 'normal', unread: true,
    estValue: 700, receivedAt: '2026-07-19T08:20:00Z', lastActivity: '2026-07-19T08:20:00Z',
    tags: ['retail', 'social'],
    thread: [
      { at: '08:20', dir: 'inbound', channel: 'instagram', text: 'Hi! Saw the Sparco seat covers on your reel 😍 do you have them in red and how much?' },
    ],
  },
  {
    id: 'enq-1010', ref: 'CNV-1010',
    customerId: null, customerName: 'Johan Botha', initials: 'JB', avatarColor: '#1877F2',
    channel: 'facebook', channelDetail: 'Facebook Messenger',
    branchId: 'br-paarl', assignedTo: 'Anmari (Counter)',
    vehicle: { make: 'Toyota', model: 'Hilux', year: 2012, reg: 'CY' },
    subject: 'Battery for Hilux — do you check for free?',
    stage: 'quoting', priority: 'high', unread: false,
    estValue: 1650, receivedAt: '2026-07-19T07:40:00Z', lastActivity: '2026-07-19T08:05:00Z',
    tags: ['retail', 'battery'],
    thread: [
      { at: '07:40', dir: 'inbound', channel: 'facebook', text: 'Môre, my Hilux se battery is pap. Doen julle gratis battery toets?' },
      { at: '07:45', dir: 'auto', channel: 'facebook', text: '🤖 Auto-reply: Môre Johan! Ja — gratis battery-toets in die winkel. Ons het Willard 652 in voorraad. Wil jy hê ons hou een reg?' },
      { at: '08:05', dir: 'inbound', channel: 'facebook', text: 'Ja asseblief, ek kom nou-nou verby.' },
    ],
  },
  {
    id: 'enq-1011', ref: 'CNV-1011',
    customerId: null, customerName: 'TikTok viewer', initials: 'TT', avatarColor: '#000000',
    channel: 'tiktok', channelDetail: 'TikTok comment/DM · @CC Auto Spares',
    branchId: 'br-bredasdorp', assignedTo: null,
    vehicle: { make: '', model: '', year: '', reg: '' },
    subject: 'Do you deliver to Napier?',
    stage: 'new', priority: 'low', unread: true,
    estValue: 0, receivedAt: '2026-07-19T09:10:00Z', lastActivity: '2026-07-19T09:10:00Z',
    tags: ['retail', 'delivery'],
    thread: [
      { at: '09:10', dir: 'inbound', channel: 'tiktok', text: 'Love the wiper-blade hack vid 🙌 do you deliver to Napier or only Bredasdorp?' },
    ],
  },
  {
    id: 'enq-1012', ref: 'CNV-1012',
    customerId: null, customerName: 'Susan Adams', initials: 'SA', avatarColor: '#0EA5E9',
    channel: 'webchat', channelDetail: 'Website live chat',
    branchId: 'br-midrand', assignedTo: 'Anmari (Counter)',
    vehicle: { make: 'Ford', model: 'Fiesta', year: 2015, reg: 'CEM' },
    subject: 'Wiper blades + globe for Fiesta',
    stage: 'closed', priority: 'low', unread: false,
    estValue: 320, receivedAt: '2026-07-18T15:30:00Z', lastActivity: '2026-07-18T15:52:00Z',
    tags: ['retail', 'resolved'],
    thread: [
      { at: 'Jul 18, 15:30', dir: 'inbound', channel: 'webchat', text: 'Hi, do you have wiper blades and a headlight globe for a 2015 Fiesta?' },
      { at: 'Jul 18, 15:38', dir: 'outbound', channel: 'webchat', text: 'Hi Susan! Yes — Bosch wipers R240 and an Osram H4 globe R95. Both in stock, collect anytime before 17:30.' },
      { at: 'Jul 18, 15:52', dir: 'inbound', channel: 'webchat', text: 'Perfect, thank you! Popping in now.' },
    ],
  },
];

// Sales stage → conversation status; add notes/status defaults deterministically.
const stageToStatus = { new: 'open', quoting: 'open', quoted: 'pending', won: 'closed', lost: 'closed' };
export const enquiries = [...baseEnquiries, ...extraConversations].map(c => ({
  ...c,
  status: c.status || stageToStatus[c.stage] || 'open',
  notes: c.notes || [],
}));

export const stages = [
  { id: 'new',     label: 'New',       color: '#3B82F6', icon: 'Inbox' },
  { id: 'quoting', label: 'Quoting',   color: '#F59E0B', icon: 'FileText' },
  { id: 'quoted',  label: 'Quoted',    color: '#8B5CF6', icon: 'Send' },
  { id: 'won',     label: 'Won',       color: '#22C55E', icon: 'CheckCircle2' },
  { id: 'lost',    label: 'Lost',      color: '#6B7683', icon: 'XCircle' },
];

// Respond.io-style conversation lifecycle
export const conversationStatuses = [
  { id: 'open',    label: 'Open',    color: '#F5631E' },
  { id: 'pending', label: 'Pending', color: '#D8973E' },
  { id: 'closed',  label: 'Closed',  color: '#55B67A' },
];

export const channelMeta = {
  whatsapp:  { label: 'WhatsApp',  emoji: '💬', color: '#25D366', cls: 'whatsapp' },
  facebook:  { label: 'Facebook',  emoji: '📘', color: '#1877F2', cls: 'web' },
  instagram: { label: 'Instagram', emoji: '📸', color: '#E1306C', cls: 'counter' },
  tiktok:    { label: 'TikTok',    emoji: '🎵', color: '#F5631E', cls: 'counter' },
  email:     { label: 'Email',     emoji: '✉️', color: '#818CF8', cls: 'email' },
  webchat:   { label: 'Web Chat',  emoji: '🌐', color: '#3B82F6', cls: 'web' },
  phone:     { label: 'Phone',     emoji: '📞', color: '#F59E0B', cls: 'phone' },
  counter:   { label: 'Walk-in',   emoji: '🏪', color: '#F5631E', cls: 'counter' },
  web:       { label: 'Online',    emoji: '🌐', color: '#3B82F6', cls: 'web' },
  sms:       { label: 'SMS',       emoji: '📩', color: '#8B9BBD', cls: 'web' },
  system:    { label: 'System',    emoji: '⚙️', color: '#6B7683', cls: 'neutral' },
  auto:      { label: 'Automation',emoji: '🤖', color: '#6B7CA0', cls: 'web' },
};

// Bredasdorp store profile
export const store = {
  name: 'Midas Bredasdorp',
  trading: 'Power Rush Trading',
  address: 'Cnr All Saints Rd & Buitekant St, Bredasdorp, 7280',
  phone: '(028) 424 1361',
  email: 'info@midas-bredasdorp.co.za',
  hours: 'Mon–Fri 07:30–17:30 · Sat 08:00–13:00',
  socials: '@CC Auto Spares',
  since: 2008,
};

// The store's team (for assignment)
export const agents = ['Anmari (Counter)', 'Ruan (Sales)', 'Elna (Owner)'];
