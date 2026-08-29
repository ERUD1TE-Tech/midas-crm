// src/data/catalogue.js — REAL MIDAS catalogue
// Data captured live from midas.co.za (WooCommerce store API), 2026-07-18.
// Prices in ZAR. Images hosted on midas.co.za. See BRAND_RESEARCH.md.

// Real MIDAS top-level categories (hero images downloaded from midas.co.za)
export const partCategories = [
  { id: 'accessories', label: 'Accessories & Car Care',      emoji: '🚗', color: '#ED1B2C', img: '/categories/accessories.webp' },
  { id: 'tools',       label: 'Tools',                        emoji: '🔧', color: '#1E293B', img: '/categories/tools.webp' },
  { id: 'electrical',  label: 'Auto Electrical',              emoji: '💡', color: '#F59E0B', img: '/categories/electrical.webp' },
  { id: 'breakdown',   label: 'Breakdown & Emergency',        emoji: '⚠️', color: '#DC2626', img: '/categories/breakdown.webp' },
  { id: 'lubricants',  label: 'Additives, Sealants & Lubricants', emoji: '🛢️', color: '#7C3AED', img: '/categories/lubricants.webp' },
  { id: 'antifreeze',  label: 'Anti-Freeze',                  emoji: '❄️', color: '#0EA5E9', img: '/categories/lubricants.webp' },
  { id: 'workshop',    label: 'Workshop & Garage',            emoji: '🏭', color: '#0F766E', img: '/categories/workshop.webp' },
];

// House + stocked brands (real)
export const brands = ['Midas', 'Autogear', 'Ampro', 'MidasPro', 'Osram', 'Sparco', 'Hella'];

// Optional vehicle context (make → models → year milestones). Most MIDAS stock is universal-fit.
export const vehicleCatalogue = {
  Toyota:     [{ model: 'Hilux', years: [2005, 2016, 2024] }, { model: 'Corolla', years: [2002, 2014, 2024] }, { model: 'Fortuner', years: [2006, 2016, 2024] }],
  Volkswagen: [{ model: 'Polo', years: [2002, 2018, 2024] }, { model: 'Golf', years: [2004, 2020, 2024] }],
  Ford:       [{ model: 'Ranger', years: [2006, 2016, 2022, 2024] }, { model: 'Fiesta', years: [2004, 2018] }],
  Isuzu:      [{ model: 'KB / D-Max', years: [2004, 2017, 2024] }],
  Nissan:     [{ model: 'NP200', years: [2008, 2024] }, { model: 'Navara', years: [2005, 2016, 2024] }],
  BMW:        [{ model: '3 Series', years: [2005, 2019] }],
  Mercedes:   [{ model: 'Sprinter', years: [2006, 2018, 2024] }],
  Hyundai:    [{ model: 'i20', years: [2008, 2020, 2024] }],
};
export const makes = Object.keys(vehicleCatalogue);

const IMG = '/products/'; // real MIDAS product images, downloaded locally (see BRAND_RESEARCH.md)

// Real products. price = ZAR. img = local /products/<SKU>.webp. fitment: 'universal' or {make, model, yearFrom}.
const raw = [
  // ── Accessories & Car Care ──
  { sku: 'MA28BK',   name: 'Rubber Mat Set',                    brand: 'Autogear', cat: 'accessories', price: 519,   img: 'MA28BK' },
  { sku: 'RMTH06',   name: 'Hilux D/Cab Rubberised Mat 2016+',  brand: 'Autogear', cat: 'accessories', price: 649,   img: 'RMTH06', fitment: { make: 'Toyota', model: 'Hilux', yearFrom: 2016 } },
  { sku: 'CS15',     name: 'Seat Cushion with Front Pocket',    brand: 'Autogear', cat: 'accessories', price: 1038,  img: 'CS15' },
  { sku: 'SPS470',   name: 'Sparco Seat Cover Set',             brand: 'Sparco',   cat: 'accessories', price: 599 },
  { sku: 'SPS136RD', name: 'Sparco Steering Wheel Cover (Red)', brand: 'Sparco',   cat: 'accessories', price: 199 },
  { sku: 'SWC26',    name: 'Steering Wheel Cover',              brand: 'Autogear', cat: 'accessories', price: 235 },
  { sku: 'CL01',     name: 'Rear Mesh Sunshade',                brand: 'Autogear', cat: 'accessories', price: 185,   img: 'CL01' },
  { sku: 'CC25',     name: 'Waterproof Heavy Duty Car Cover XXL', brand: 'Autogear', cat: 'accessories', price: 831, img: 'CC25' },
  { sku: 'WC1516',   name: 'Spare Wheel Cover 15/16"',          brand: 'Autogear', cat: 'accessories', price: 225,   img: 'WC1516' },
  { sku: 'RR2',      name: 'Gutterless Roof Rack',              brand: 'Autogear', cat: 'accessories', price: 1966,  img: 'RR2' },
  { sku: 'BLSPRAY05',name: 'Degreaser',                         brand: 'Midas',    cat: 'accessories', price: 39 },

  // ── Tools ──
  { sku: 'T47161',   name: 'Ampro 76pc 1/4" & 1/2" Drive Tool Set', brand: 'Ampro',    cat: 'tools', price: 2955, img: 'T47161' },
  { sku: 'SCS12M',   name: 'MidasPro 12pc Spanner Set 6-19mm',  brand: 'MidasPro', cat: 'tools', price: 1225,  img: 'SCS12M' },
  { sku: 'SK46PC',   name: '1/4" Drive Socket Set 46pc',        brand: 'Ampro',    cat: 'tools', price: 606,   img: 'SK46PC' },
  { sku: 'PU68',     name: '56LPM Dual Cylinder Air Compressor w/ LED', brand: 'Autogear', cat: 'tools', price: 927, img: 'PU68' },
  { sku: 'RH15',     name: '15m Retractable Air Hose w/ Fittings', brand: 'Autogear', cat: 'tools', price: 958.80, img: 'RH15' },
  { sku: 'TJC01',    name: 'Trailer Jack Clamp',                brand: 'Autogear', cat: 'tools', price: 289,   img: 'TJC01' },

  // ── Auto Electrical ──
  { sku: '64210CLC', name: 'H7 12V 55W Halogen Globe',          brand: 'Osram',    cat: 'electrical', price: 40,  img: '64210CLC' },
  { sku: '64155',    name: 'H1 24V 70W Globe',                  brand: 'Osram',    cat: 'electrical', price: 45 },
  { sku: '64151',    name: 'H3 12V 55W Globe',                  brand: 'Osram',    cat: 'electrical', price: 35 },
  { sku: 'H4LED',    name: 'H4 LED Globe',                      brand: 'Autogear', cat: 'electrical', price: 958.80 },
  { sku: '1VF-634206-021', name: 'LED Supernova 6" Driving Light', brand: 'Hella', cat: 'electrical', price: 2950 },
  { sku: '2RL-357015-021', name: 'Amber LED Strobe 11-110VDC',  brand: 'Hella',    cat: 'electrical', price: 259, img: '2RL-357015-021' },
  { sku: 'HT2P',     name: '12V Twin Air Horn with Relay',      brand: 'Autogear', cat: 'electrical', price: 668,  img: 'HT2P' },
  { sku: '3AL-012588-001', name: 'Disc Horn S70 High Tone',     brand: 'Hella',    cat: 'electrical', price: 90,  img: '3AL-012588-001' },
  { sku: '8TF-358106-761', name: 'Universal Fuel Pump 12V',     brand: 'Hella',    cat: 'electrical', price: 358.80, img: '8TF-358106-761' },
  { sku: 'FPM-BP',   name: 'Assorted Mini Fuses (blister)',     brand: 'Autogear', cat: 'electrical', price: 37,  img: 'FPM-BP' },

  // ── Breakdown & Emergency ──
  { sku: 'HREP0075A',name: 'Tyreweld Emergency Tyre Repair 600ml', brand: 'Autogear', cat: 'breakdown', price: 189, img: 'HREP0075A' },
  { sku: 'HT5SFKY6', name: 'Tyreweld Emergency Tyre Repair 500ml', brand: 'Autogear', cat: 'breakdown', price: 139, img: 'HREP0075A' },
  { sku: 'HT2Y',     name: 'Tyreweld Emergency Tyre Repair 300ml', brand: 'Autogear', cat: 'breakdown', price: 109, img: 'HREP0075A' },
  { sku: 'WS1205',   name: 'Warning Triangle',                  brand: 'Autogear', cat: 'breakdown', price: 89,   img: 'WS1205' },
  { sku: 'RA0375RL-BP', name: 'Stick-On Reflectors Red (Large)', brand: 'Autogear', cat: 'breakdown', price: 43,  img: 'RA0375RL-BP' },
  { sku: '50070506', name: 'Rat Repellent 200ml',              brand: 'Midas',    cat: 'breakdown', price: 153,  img: '50070506' },

  // ── Additives, Sealants & Lubricants ──
  { sku: 'MI5W40-1', name: 'Midas 5W-40 Fully Synthetic 1L',    brand: 'Midas', cat: 'lubricants', price: 152,  img: 'MI5W40-1' },
  { sku: 'MI5W30-1', name: 'Midas 5W-30 Fully Synthetic 1L',    brand: 'Midas', cat: 'lubricants', price: 173,  img: 'MI5W30-1' },
  { sku: 'MI5W30',   name: 'Midas 5W-30 Fully Synthetic 5L',    brand: 'Midas', cat: 'lubricants', price: 813,  img: 'MI5W30' },
  { sku: 'MI10W-1',  name: 'Midas 10W-40 Semi Synthetic 1L',    brand: 'Midas', cat: 'lubricants', price: 126,  img: 'MI10W-1' },
  { sku: 'MI10W',    name: 'Midas 10W-40 Semi Synthetic 5L',    brand: 'Midas', cat: 'lubricants', price: 551,  img: 'MI10W' },
  { sku: 'MI40TD-1', name: 'Midas 15W-40 Diesel 1L',            brand: 'Midas', cat: 'lubricants', price: 108,  img: 'MI40TD-1' },
  { sku: 'MI20W-1',  name: 'Midas 20W-50 1L',                   brand: 'Midas', cat: 'lubricants', price: 102,  img: 'MI20W-1' },
  { sku: 'MI40-1',   name: 'Midas SAE40 Monograde 1L',          brand: 'Midas', cat: 'lubricants', price: 102,  img: 'MI40-1' },
  { sku: '51010450', name: 'Engine Flush 375ml',               brand: 'Midas', cat: 'lubricants', price: 79 },

  // ── Anti-Freeze ──
  { sku: 'MAF5R',    name: 'Midas Anti-Freeze & Summer Coolant 5L (Red)', brand: 'Midas', cat: 'antifreeze', price: 337, img: 'MAF5R' },
  { sku: 'MAF5G',    name: 'Midas Anti-Freeze & Summer Coolant 5L (Green)', brand: 'Midas', cat: 'antifreeze', price: 337, img: 'MAF5G' },
  { sku: 'MAF5B',    name: 'Midas Anti-Freeze & Summer Coolant 5L (Blue)', brand: 'Midas', cat: 'antifreeze', price: 337, img: 'MAF5B' },

  // ── Workshop & Garage ──
  { sku: 'BT12-680', name: 'Battery Charger & Jump Start 12V',  brand: 'Autogear', cat: 'workshop', price: 1899 },
  { sku: 'TJ2000',   name: '2 Ton Trolley Jack',               brand: 'Ampro',    cat: 'workshop', price: 1450 },
  { sku: 'AXS3',     name: '3 Ton Axle Stands (pair)',         brand: 'Ampro',    cat: 'workshop', price: 690 },
  { sku: 'WL30',     name: 'Rechargeable LED Work Light',      brand: 'Autogear', cat: 'workshop', price: 420 },
];

// Deterministic stock so the same SKU always shows the same availability.
function hashStock(sku) {
  let h = 0; for (let i = 0; i < sku.length; i++) h = (h * 31 + sku.charCodeAt(i)) >>> 0;
  const v = h % 100;
  return v > 82 ? 0 : v % 45;
}

let pid = 1000;
export const parts = raw.map(p => {
  const stock = hashStock(p.sku);
  const catCode = p.cat.slice(0, 2).toUpperCase();
  return {
    id: 'P' + (++pid),
    partNo: p.sku,
    name: p.name,
    category: p.cat,
    brand: p.brand,
    price: p.price,
    cost: Math.round(p.price * 0.66),
    stock,
    stockStatus: stock === 0 ? 'out' : stock < 6 ? 'low' : 'in',
    img: p.img ? IMG + p.img + '.webp' : null,
    emoji: (partCategories.find(c => c.id === p.cat) || {}).emoji || '📦',
    fitment: p.fitment || 'universal',
  };
});

// Filter by real category / search, and optional vehicle context.
export function findFitment({ make, model, category, query }) {
  return parts.filter(p => {
    if (category && p.category !== category) return false;
    if (make && p.fitment !== 'universal') {
      if (p.fitment.make !== make) return false;
      if (model && p.fitment.model !== model) return false;
    }
    if (query) {
      const q = query.toLowerCase();
      if (!p.name.toLowerCase().includes(q) && !p.partNo.toLowerCase().includes(q) && !p.brand.toLowerCase().includes(q)) return false;
    }
    return true;
  });
}

export const partsById = Object.fromEntries(parts.map(p => [p.id, p]));
export const catById = Object.fromEntries(partCategories.map(c => [c.id, c]));
