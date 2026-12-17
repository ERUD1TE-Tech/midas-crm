-- server/db/seed.sql — demo tenants for multi-tenant verification.
-- Three branches so isolation is proven to generalize, not just hold for a
-- hardcoded pair: the two the user named directly (Paarl, Bredasdorp) plus
-- one more (Midrand) already referenced elsewhere in this project's mock
-- data (src/data/branches.js) for continuity.

INSERT INTO branches (id, name, region) VALUES
  ('br-paarl',       'Midas Paarl',       'Western Cape'),
  ('br-bredasdorp',  'Midas Bredasdorp',  'Western Cape'),
  ('br-midrand',     'Midas Midrand',     'Gauteng')
ON CONFLICT (id) DO NOTHING;

-- Demo users, one staff account per branch + one hq_admin.
-- Password for every seed account is "demo1234" — bcrypt hash generated at
-- seed-script run time (see server/db/seedUsers.js), NOT hardcoded here,
-- so this file never carries a real-looking credential (security rule:
-- never put secret-shaped data in source, even a fake/demo one).

-- Demo customers/enquiries per branch, so a login can show visibly
-- different data per tenant.
INSERT INTO customers (id, branch_id, name, email, phone) VALUES
  ('cust-paarl-1',      'br-paarl',      'Deon Fourie',     'deon@paarlmotors.co.za',    '+27 82 111 2222'),
  ('cust-paarl-2',      'br-paarl',      'Yolanda Peters',  'yolanda@ssmotors.co.za',    '+27 83 333 4444'),
  ('cust-bredasdorp-1', 'br-bredasdorp', 'Anmari Botha',    'anmari@ccauto.co.za',       '+27 84 555 6666'),
  ('cust-bredasdorp-2', 'br-bredasdorp', 'Sipho Ndlovu',    'sipho.n@gmail.com',         '+27 85 777 8888'),
  ('cust-midrand-1',    'br-midrand',    'Johan Pretorius', 'johan@midrandtrade.co.za',  '+27 86 999 0000')
ON CONFLICT (id) DO NOTHING;

INSERT INTO enquiries (id, branch_id, customer_id, customer_name, channel, subject, status) VALUES
  ('enq-paarl-1',      'br-paarl',      'cust-paarl-1',      'Deon Fourie',     'whatsapp', 'Front brake pads for Hilux',        'open'),
  ('enq-paarl-2',      'br-paarl',      'cust-paarl-2',      'Yolanda Peters',  'email',    'Service kit for Polo fleet',         'open'),
  ('enq-bredasdorp-1', 'br-bredasdorp', 'cust-bredasdorp-1', 'Anmari Botha',    'facebook', 'Battery check availability',         'open'),
  ('enq-bredasdorp-2', 'br-bredasdorp', 'cust-bredasdorp-2', 'Sipho Ndlovu',    'whatsapp', 'Golf 6 battery replacement',         'open'),
  ('enq-midrand-1',    'br-midrand',    'cust-midrand-1',    'Johan Pretorius', 'email',    'Clutch kit for Ranger',              'open')
ON CONFLICT (id) DO NOTHING;

-- Channel bindings: which provider receive-address belongs to which branch,
-- so an inbound webhook can be routed to the right tenant (server/db/messages.js).
INSERT INTO channel_bindings (branch_id, provider_key, channel) VALUES
  ('br-paarl',      '106540352242922', 'whatsapp'),    -- demo WhatsApp phone_number_id
  ('br-paarl',      'display 27211112222', 'whatsapp'), -- display_phone_number form
  ('br-bredasdorp', 'display 27285556666', 'whatsapp'),
  ('br-midrand',    'display 27269888888', 'whatsapp'),
  ('br-paarl',      'support@paarl.midas.co.za', 'email'),
  ('br-bredasdorp', 'support@bredasdorp.midas.co.za', 'email'),
  ('br-midrand',    'support@midrand.midas.co.za', 'email')
ON CONFLICT (channel, provider_key) DO NOTHING;

