import bcrypt from 'bcryptjs';
import { initDb, dbRun, dbGet } from './db.js';

const seed = async () => {
  console.log('Seeding database...');
  await initDb();

  // Clear existing data (optional but good for a clean seed)
  await dbRun('DELETE FROM users');
  await dbRun('DELETE FROM listings');
  await dbRun('DELETE FROM clusters');
  await dbRun('DELETE FROM conversion_logs');
  await dbRun('DELETE FROM biofuel_supplies');
  await dbRun('DELETE FROM demand_requests');
  await dbRun('DELETE FROM orders');
  await dbRun('DELETE FROM ledger_entries');
  await dbRun('DELETE FROM fire_hotspots');
  await dbRun('DELETE FROM notifications');

  const salt = await bcrypt.genSalt(10);
  const passwordHash = await bcrypt.hash('password123', salt);

  // 1. Create Users
  // Admin
  await dbRun(`
    INSERT INTO users (role, name, phone, email, password_hash, kyc_status, lat, long, address, district, state)
    VALUES ('ADMIN', 'Global Admin', '9999999999', 'admin@biowealth.org', ?, 'VERIFIED', 28.6139, 77.2090, 'HQ New Delhi', 'New Delhi', 'Delhi')
  `, [passwordHash]);

  // Farmers
  // Farmer 1 - Ludhiana (Punjab)
  await dbRun(`
    INSERT INTO users (role, name, phone, email, password_hash, kyc_status, lat, long, address, district, state, wallet_balance)
    VALUES ('FARMER', 'Harpreet Singh', '9876543210', 'harpreet@gmail.com', ?, 'VERIFIED', 30.902, 75.858, 'Village Gill, Ludhiana', 'Ludhiana', 'Punjab', 0.0)
  `, [passwordHash]);

  // Farmer 2 - Ludhiana (Punjab)
  await dbRun(`
    INSERT INTO users (role, name, phone, email, password_hash, kyc_status, lat, long, address, district, state, wallet_balance)
    VALUES ('FARMER', 'Gurdev Singh', '9876543211', 'gurdev@gmail.com', ?, 'VERIFIED', 30.915, 75.845, 'Village Threeke, Ludhiana', 'Ludhiana', 'Punjab', 0.0)
  `, [passwordHash]);

  // Farmer 3 - Karnal (Haryana)
  await dbRun(`
    INSERT INTO users (role, name, phone, email, password_hash, kyc_status, lat, long, address, district, state, wallet_balance)
    VALUES ('FARMER', 'Ramesh Kumar', '9876543212', 'ramesh@gmail.com', ?, 'VERIFIED', 29.686, 76.991, 'Sector 4, Karnal', 'Karnal', 'Haryana', 0.0)
  `, [passwordHash]);

  // Farmer 4 - Karnal (Haryana) (Pending Verification)
  await dbRun(`
    INSERT INTO users (role, name, phone, email, password_hash, kyc_status, lat, long, address, district, state, wallet_balance)
    VALUES ('FARMER', 'Satish Yadav', '9876543213', 'satish@gmail.com', ?, 'PENDING', 29.695, 76.980, 'Taraori, Karnal', 'Karnal', 'Haryana', 0.0)
  `, [passwordHash]);

  // NGOs
  // NGO 1 - Ludhiana Biofuel Processors
  await dbRun(`
    INSERT INTO users (role, name, phone, email, password_hash, kyc_status, lat, long, address, district, state, wallet_balance)
    VALUES ('NGO', 'Punjab Bio-Energy NGO', '8888888881', 'contact@punjabbio.org', ?, 'VERIFIED', 30.890, 75.870, 'Industrial Area, Ludhiana', 'Ludhiana', 'Punjab', 100000.0)
  `, [passwordHash]);

  // NGO 2 - Karnal Green Energy Solution
  await dbRun(`
    INSERT INTO users (role, name, phone, email, password_hash, kyc_status, lat, long, address, district, state, wallet_balance)
    VALUES ('NGO', 'Haryana Green Energy', '8888888882', 'info@harianagreen.org', ?, 'VERIFIED', 29.670, 77.010, 'GT Road, Karnal', 'Karnal', 'Haryana', 150000.0)
  `, [passwordHash]);

  // Companies
  // Company 1 - PepsiCo Boiler Plant (Ludhiana)
  await dbRun(`
    INSERT INTO users (role, name, phone, email, password_hash, kyc_status, lat, long, address, district, state, wallet_balance)
    VALUES ('COMPANY', 'EcoPower Ind', '7777777771', 'procurement@ecopower.com', ?, 'VERIFIED', 30.950, 75.900, 'Focal Point Phase V, Ludhiana', 'Ludhiana', 'Punjab', 500000.0)
  `, [passwordHash]);

  // Get User IDs
  const f1 = (await dbGet("SELECT id FROM users WHERE email='harpreet@gmail.com'")).id;
  const f2 = (await dbGet("SELECT id FROM users WHERE email='gurdev@gmail.com'")).id;
  const f3 = (await dbGet("SELECT id FROM users WHERE email='ramesh@gmail.com'")).id;
  const ngo1 = (await dbGet("SELECT id FROM users WHERE email='contact@punjabbio.org'")).id;

  // 2. Create Listings
  // Listing 1: Paddy Straw, 15 tonnes, Ludhiana
  await dbRun(`
    INSERT INTO listings (farmer_id, crop_type, quantity_tonnes, moisture_pct, status, yield_estimate_min, yield_estimate_max, price_estimate_min, price_estimate_max, lat, long, available_from)
    VALUES (?, 'Paddy straw', 15.0, 14.0, 'LISTED', 3750, 4500, 33000, 40000, 30.902, 75.858, '2026-10-15')
  `, [f1]);

  // Listing 2: Paddy Straw, 10 tonnes, Ludhiana
  await dbRun(`
    INSERT INTO listings (farmer_id, crop_type, quantity_tonnes, moisture_pct, status, yield_estimate_min, yield_estimate_max, price_estimate_min, price_estimate_max, lat, long, available_from)
    VALUES (?, 'Paddy straw', 10.0, 16.0, 'LISTED', 2500, 3000, 22000, 27000, 30.915, 75.845, '2026-10-16')
  `, [f2]);

  // Listing 3: Wheat Straw, 8 tonnes, Karnal
  await dbRun(`
    INSERT INTO listings (farmer_id, crop_type, quantity_tonnes, moisture_pct, status, yield_estimate_min, yield_estimate_max, price_estimate_min, price_estimate_max, lat, long, available_from)
    VALUES (?, 'Wheat straw', 8.0, 11.0, 'LISTED', 1840, 2160, 19000, 23000, 29.686, 76.991, '2026-10-18')
  `, [f3]);

  // 3. Create Fire Hotspots (near Ludhiana to trigger alerts for Harpreet/Gurdev)
  // Inside 15km of Harpreet (lat: 30.902, long: 75.858)
  await dbRun(`
    INSERT INTO fire_hotspots (lat, long, confidence, detected_at, source)
    VALUES (30.898, 75.860, 92.5, datetime('now', '-1 day'), 'MOCK')
  `);
  // Another hotspot
  await dbRun(`
    INSERT INTO fire_hotspots (lat, long, confidence, detected_at, source)
    VALUES (29.680, 76.985, 88.0, datetime('now', '-2 days'), 'MOCK')
  `);

  // 4. Create initial notifications
  await dbRun(`
    INSERT INTO notifications (user_id, type, message)
    VALUES (?, 'FIRE_ALERT', 'ALERT: Satellite hotspot detected within 5km of your village. Convert crop residue into fuel instead of burning and earn up to ₹40,000!')
  `, [f1]);

  console.log('Seeded database successfully.');
};

seed().catch(console.error);
