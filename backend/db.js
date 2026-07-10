import sqlite3 from 'sqlite3';
import { fileURLToPath } from 'url';
import path from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, 'biowealth.db');

const db = new sqlite3.Database(dbPath, (err) => {
  if (err) {
    console.error('Database connection error:', err.message);
  } else {
    console.log('Connected to the SQLite database.');
  }
});

// Helper to run query as promise
export const dbRun = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve(this);
    });
  });
};

// Helper to get single row as promise
export const dbGet = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

// Helper to get all rows as promise
export const dbAll = (sql, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

export const initDb = async () => {
  // Users Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      role TEXT CHECK(role IN ('FARMER', 'NGO', 'COMPANY', 'ADMIN')) NOT NULL,
      name TEXT NOT NULL,
      phone TEXT UNIQUE,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      kyc_status TEXT CHECK(kyc_status IN ('PENDING', 'VERIFIED', 'REJECTED')) DEFAULT 'PENDING',
      kyc_docs TEXT, -- JSON array of file paths or links
      lat REAL,
      long REAL,
      address TEXT,
      district TEXT,
      state TEXT,
      wallet_balance REAL DEFAULT 0.0,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Listings Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS listings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      farmer_id INTEGER NOT NULL,
      crop_type TEXT NOT NULL,
      quantity_tonnes REAL NOT NULL,
      moisture_pct REAL NOT NULL,
      status TEXT CHECK(status IN ('LISTED', 'SCHEDULED', 'COLLECTED', 'PROCESSED', 'PAID', 'CANCELLED')) DEFAULT 'LISTED',
      yield_estimate_min REAL,
      yield_estimate_max REAL,
      price_estimate_min REAL,
      price_estimate_max REAL,
      lat REAL,
      long REAL,
      available_from TEXT,
      photo_url TEXT,
      cluster_id INTEGER,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(farmer_id) REFERENCES users(id),
      FOREIGN KEY(cluster_id) REFERENCES clusters(id)
    )
  `);

  // Clusters Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS clusters (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ngo_id INTEGER NOT NULL,
      status TEXT CHECK(status IN ('PROPOSED', 'CONFIRMED', 'COMPLETED')) DEFAULT 'PROPOSED',
      total_tonnage REAL NOT NULL,
      route_order TEXT, -- JSON array of listing_ids
      route_polyline TEXT, -- polyline coordinates/string
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(ngo_id) REFERENCES users(id)
    )
  `);

  // Conversion Log Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS conversion_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ngo_id INTEGER NOT NULL,
      listing_ids TEXT, -- JSON array of listing_ids
      crop_type TEXT NOT NULL,
      input_tonnage REAL NOT NULL,
      output_quantity REAL NOT NULL,
      output_unit TEXT NOT NULL, -- litres or m3
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(ngo_id) REFERENCES users(id)
    )
  `);

  // Biofuel Supply Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS biofuel_supplies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      ngo_id INTEGER NOT NULL,
      grade TEXT NOT NULL,
      quantity_available REAL NOT NULL,
      price_per_unit REAL NOT NULL,
      unit TEXT NOT NULL, -- litres or m3
      status TEXT CHECK(status IN ('OPEN', 'PARTIALLY_SOLD', 'SOLD_OUT')) DEFAULT 'OPEN',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(ngo_id) REFERENCES users(id)
    )
  `);

  // Demand Request Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS demand_requests (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company_id INTEGER NOT NULL,
      biofuel_grade TEXT NOT NULL,
      volume_needed REAL NOT NULL,
      delivery_deadline TEXT,
      delivery_location TEXT,
      status TEXT CHECK(status IN ('OPEN', 'MATCHED', 'CLOSED')) DEFAULT 'OPEN',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(company_id) REFERENCES users(id)
    )
  `);

  // Orders Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      demand_request_id INTEGER NOT NULL,
      supply_id INTEGER NOT NULL,
      company_id INTEGER NOT NULL,
      ngo_id INTEGER NOT NULL,
      quantity REAL NOT NULL,
      agreed_price REAL NOT NULL,
      status TEXT CHECK(status IN ('PLACED', 'CONFIRMED', 'IN_TRANSIT', 'DELIVERED', 'PAID')) DEFAULT 'PLACED',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      delivered_at TEXT,
      FOREIGN KEY(demand_request_id) REFERENCES demand_requests(id),
      FOREIGN KEY(supply_id) REFERENCES biofuel_supplies(id),
      FOREIGN KEY(company_id) REFERENCES users(id),
      FOREIGN KEY(ngo_id) REFERENCES users(id)
    )
  `);

  // Ledger Table (Tamper-evident, hash-chained)
  await dbRun(`
    CREATE TABLE IF NOT EXISTS ledger_entries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      entry_type TEXT CHECK(entry_type IN ('FARMER_PAYOUT', 'NGO_MARGIN', 'PLATFORM_COMMISSION', 'PROFIT_SHARE_TOPUP')) NOT NULL,
      from_party_id INTEGER,
      to_party_id INTEGER,
      amount REAL NOT NULL,
      currency TEXT DEFAULT 'INR',
      related_order_id INTEGER,
      related_listing_id INTEGER,
      prev_entry_hash TEXT,
      entry_hash TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(from_party_id) REFERENCES users(id),
      FOREIGN KEY(to_party_id) REFERENCES users(id),
      FOREIGN KEY(related_order_id) REFERENCES orders(id),
      FOREIGN KEY(related_listing_id) REFERENCES listings(id)
    )
  `);

  // Fire Hotspots Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS fire_hotspots (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      lat REAL NOT NULL,
      long REAL NOT NULL,
      confidence REAL,
      detected_at TEXT NOT NULL,
      source TEXT CHECK(source IN ('FIRMS', 'MOCK')) DEFAULT 'MOCK'
    )
  `);

  // Notifications Table
  await dbRun(`
    CREATE TABLE IF NOT EXISTS notifications (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER NOT NULL,
      type TEXT NOT NULL,
      message TEXT NOT NULL,
      read_bool INTEGER DEFAULT 0, -- 0 for false, 1 for true
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY(user_id) REFERENCES users(id)
    )
  `);

  // Platform Config Table (Singleton row)
  await dbRun(`
    CREATE TABLE IF NOT EXISTS platform_configs (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      profit_split_farmer_pct REAL NOT NULL DEFAULT 40.0,
      profit_split_ngo_pct REAL NOT NULL DEFAULT 40.0,
      profit_split_platform_pct REAL NOT NULL DEFAULT 20.0,
      base_rate_per_crop TEXT NOT NULL, -- JSON string
      emission_factor_per_crop TEXT NOT NULL, -- JSON string
      advance_payment_pct REAL NOT NULL DEFAULT 30.0,
      default_moisture_baseline_per_crop TEXT NOT NULL -- JSON string
    )
  `);

  // Populate config if missing
  const configExists = await dbGet('SELECT 1 FROM platform_configs WHERE id = 1');
  if (!configExists) {
    const baseRates = {
      'Paddy straw': 2500, // ₹ per tonne
      'Sugarcane bagasse': 3000,
      'Cotton stalks': 2200,
      'Wheat straw': 2700,
      'Maize stover': 2000
    };
    const emissionFactors = {
      'Paddy straw': 1.6, // tonnes CO2 avoided per tonne
      'Sugarcane bagasse': 1.5,
      'Cotton stalks': 1.7,
      'Wheat straw': 1.6,
      'Maize stover': 1.5
    };
    const moistureBaselines = {
      'Paddy straw': 15,
      'Sugarcane bagasse': 50,
      'Cotton stalks': 12,
      'Wheat straw': 12,
      'Maize stover': 15
    };

    await dbRun(`
      INSERT INTO platform_configs (
        id, profit_split_farmer_pct, profit_split_ngo_pct, profit_split_platform_pct,
        base_rate_per_crop, emission_factor_per_crop, advance_payment_pct, default_moisture_baseline_per_crop
      ) VALUES (1, 40.0, 40.0, 20.0, ?, ?, 30.0, ?)
    `, [JSON.stringify(baseRates), JSON.stringify(emissionFactors), JSON.stringify(moistureBaselines)]);
  }

  console.log('Database tables verified/created successfully.');
};

export default db;
