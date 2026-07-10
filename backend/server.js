import express from 'express';
import cors from 'cors';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import PDFDocument from 'pdfkit';
import { dbRun, dbGet, dbAll, initDb } from './db.js';

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = 'biowealth_super_secret_jwt_key_99';

// Initialize Database
initDb().catch(console.error);

// ----------------------------------------------------
// HELPERS
// ----------------------------------------------------

// Calculate Haversine Distance (in km)
function haversineDistance(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
            Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
            Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

// Native JS DBSCAN
function runDbscan(listings, eps = 15, minPts = 1) {
  const visited = new Set();
  const clustered = new Set();
  const clusters = [];

  function getNeighbors(idx) {
    const neighbors = [];
    for (let i = 0; i < listings.length; i++) {
      const dist = haversineDistance(listings[idx].lat, listings[idx].long, listings[i].lat, listings[i].long);
      if (dist <= eps) {
        neighbors.push(i);
      }
    }
    return neighbors;
  }

  for (let i = 0; i < listings.length; i++) {
    if (visited.has(i)) continue;
    visited.add(i);

    const neighbors = getNeighbors(i);
    if (neighbors.length < minPts) {
      continue;
    }

    const cluster = [];
    clusters.push(cluster);

    cluster.push(listings[i]);
    clustered.add(i);

    const queue = [...neighbors];
    for (let j = 0; j < queue.length; j++) {
      const nextIdx = queue[j];
      if (!visited.has(nextIdx)) {
        visited.add(nextIdx);
        const nextNeighbors = getNeighbors(nextIdx);
        if (nextNeighbors.length >= minPts) {
          queue.push(...nextNeighbors.filter(n => !queue.includes(n)));
        }
      }
      if (!clustered.has(nextIdx)) {
        cluster.push(listings[nextIdx]);
        clustered.add(nextIdx);
      }
    }
  }

  return clusters;
}

// Ledger Hashing & Addition Helper
async function addLedgerEntry({ entry_type, from_party_id, to_party_id, amount, related_order_id = null, related_listing_id = null }) {
  const lastEntry = await dbGet('SELECT entry_hash FROM ledger_entries ORDER BY id DESC LIMIT 1');
  const prevHash = lastEntry ? lastEntry.entry_hash : '0000000000000000000000000000000000000000000000000000000000000000';

  const entryContent = `${entry_type}|${from_party_id || ''}|${to_party_id || ''}|${amount}|${related_order_id || ''}|${related_listing_id || ''}|${prevHash}`;
  const entryHash = crypto.createHash('sha256').update(entryContent).digest('hex');

  await dbRun(`
    INSERT INTO ledger_entries (entry_type, from_party_id, to_party_id, amount, related_order_id, related_listing_id, prev_entry_hash, entry_hash)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `, [entry_type, from_party_id, to_party_id, amount, related_order_id, related_listing_id, prevHash, entryHash]);

  // Adjust User Wallet Balances (Simulated Bank Settlement)
  if (from_party_id) {
    await dbRun('UPDATE users SET wallet_balance = wallet_balance - ? WHERE id = ?', [amount, from_party_id]);
  }
  if (to_party_id) {
    await dbRun('UPDATE users SET wallet_balance = wallet_balance + ? WHERE id = ?', [amount, to_party_id]);
  }
}

// Middleware
const authenticateToken = (req, res, next) => {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Access token missing' });

  jwt.verify(token, JWT_SECRET, (err, user) => {
    if (err) return res.status(403).json({ error: 'Invalid token' });
    req.user = user;
    next();
  });
};

// ----------------------------------------------------
// AUTH ENDPOINTS
// ----------------------------------------------------
app.post('/api/auth/signup', async (req, res) => {
  const { role, name, phone, email, password, lat, long, address, district, state } = req.body;
  try {
    const salt = await bcrypt.genSalt(10);
    const passwordHash = await bcrypt.hash(password, salt);
    const kyc_status = (role === 'FARMER' || role === 'ADMIN') ? 'VERIFIED' : 'PENDING';

    await dbRun(`
      INSERT INTO users (role, name, phone, email, password_hash, kyc_status, lat, long, address, district, state, wallet_balance)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0.0)
    `, [role, name, phone, email, passwordHash, kyc_status, lat, long, address, district, state]);

    res.status(201).json({ message: 'User registered successfully. Admin validation pending if NGO or Company.' });
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  try {
    const user = await dbGet('SELECT * FROM users WHERE email = ?', [email]);
    if (!user) return res.status(404).json({ error: 'User not found' });

    const validPassword = await bcrypt.compare(password, user.password_hash);
    if (!validPassword) return res.status(401).json({ error: 'Invalid credentials' });

    const token = jwt.sign({ id: user.id, role: user.role, name: user.name }, JWT_SECRET, { expiresIn: '24h' });
    res.json({ token, role: user.role, name: user.name });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/users/profile', authenticateToken, async (req, res) => {
  try {
    const user = await dbGet('SELECT id, role, name, phone, email, kyc_status, lat, long, address, district, state, wallet_balance FROM users WHERE id = ?', [req.user.id]);
    res.json(user);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// FARMER / LISTINGS ENDPOINTS & DYNAMIC PRICING / YIELD ESTIMATORS
// ----------------------------------------------------
// Internal Helper for Yield & Price Estimation
async function calculateEstimateInternal(crop_type, quantity_tonnes, moisture_pct, lat, long) {
  const config = await dbGet('SELECT * FROM platform_configs WHERE id = 1');
  const baseRates = JSON.parse(config.base_rate_per_crop);
  const moistureBaselines = JSON.parse(config.default_moisture_baseline_per_crop);

  const basePrice = baseRates[crop_type] || 2000;
  const baselineMoisture = moistureBaselines[crop_type] || 15;

  // Yield Estimator Logic
  let yieldFactorMin = 0.8;
  let yieldFactorMax = 0.9;
  if (crop_type === 'Paddy straw' || crop_type === 'Wheat straw') {
    yieldFactorMin = 230; // Litres of Ethanol per Tonne
    yieldFactorMax = 300;
  } else if (crop_type === 'Sugarcane bagasse' || crop_type === 'Maize stover') {
    yieldFactorMin = 80; // m3 Biogas per Tonne
    yieldFactorMax = 110;
  }

  const moisture = moisture_pct || baselineMoisture;
  // Moisture Adjustment: linear penalty, baseline gets 100%, 1% more decreases 0.5% yield
  const moistureAdjustment = Math.max(0.5, 1 - 0.5 * (moisture - baselineMoisture) / 100);

  const yieldEstMin = quantity_tonnes * yieldFactorMin * moistureAdjustment;
  const yieldEstMax = quantity_tonnes * yieldFactorMax * moistureAdjustment;

  // Dynamic Pricing Engine
  // 1. Quality factor: decrease ~1% per 1% moisture above baseline
  const qualityFactor = Math.max(0.7, 1 - 0.01 * Math.max(0, moisture - baselineMoisture));

  // 2. Distance factor: distance to nearest NGO (default 1.0, decreases 2% per 5km beyond 10km, floor 0.6)
  const NGOs = await dbAll("SELECT lat, long FROM users WHERE role = 'NGO' AND kyc_status = 'VERIFIED'");
  let minDistance = 0;
  if (NGOs.length > 0 && lat && long) {
    minDistance = Math.min(...NGOs.map(n => haversineDistance(lat, long, n.lat, n.long)));
  }
  const distanceFactor = minDistance <= 10 ? 1.0 : Math.max(0.6, 1.0 - 0.02 * ((minDistance - 10) / 5));

  // 3. Demand multiplier (mock trailing 14 days, ranges 0.85-1.25)
  const openDemand = await dbGet('SELECT SUM(volume_needed) as total FROM demand_requests WHERE status = "OPEN"');
  const openSupply = await dbGet('SELECT SUM(quantity_available) as total FROM biofuel_supplies WHERE status = "OPEN"');
  const ratio = openSupply?.total > 0 ? (openDemand?.total || 1) / openSupply.total : 1.2;
  const demandMultiplier = Math.min(1.25, Math.max(0.85, 0.85 + (ratio * 0.2)));

  const calculatedPrice = basePrice * qualityFactor * distanceFactor * demandMultiplier;
  const totalPriceEstimate = calculatedPrice * quantity_tonnes;

  return {
    yield_min: Math.round(yieldEstMin),
    yield_max: Math.round(yieldEstMax),
    unit: (crop_type === 'Paddy straw' || crop_type === 'Wheat straw') ? 'Litres (Ethanol)' : (crop_type === 'Sugarcane bagasse' || crop_type === 'Maize stover') ? 'm³ (Biogas)' : 'Tonnes (Briq)',
    price_min: Math.round(totalPriceEstimate * 0.9),
    price_max: Math.round(totalPriceEstimate * 1.1),
    breakdown: {
      base_rate: basePrice,
      quality_factor: qualityFactor.toFixed(2),
      distance_factor: distanceFactor.toFixed(2),
      demand_multiplier: demandMultiplier.toFixed(2),
      min_ngo_dist_km: minDistance.toFixed(1)
    }
  };
}

app.post('/api/listings/estimate', authenticateToken, async (req, res) => {
  const { crop_type, quantity_tonnes, moisture_pct, lat, long } = req.body;
  try {
    const est = await calculateEstimateInternal(crop_type, quantity_tonnes, moisture_pct, lat, long);
    res.json(est);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/listings', authenticateToken, async (req, res) => {
  const { crop_type, quantity_tonnes, moisture_pct, available_from, photo_url, lat, long } = req.body;
  try {
    const est = await calculateEstimateInternal(crop_type, quantity_tonnes, moisture_pct, lat, long);

    await dbRun(`
      INSERT INTO listings (farmer_id, crop_type, quantity_tonnes, moisture_pct, status, yield_estimate_min, yield_estimate_max, price_estimate_min, price_estimate_max, lat, long, available_from, photo_url)
      VALUES (?, ?, ?, ?, 'LISTED', ?, ?, ?, ?, ?, ?, ?, ?)
    `, [req.user.id, crop_type, quantity_tonnes, moisture_pct, est.yield_min, est.yield_max, est.price_min, est.price_max, lat, long, available_from, photo_url]);

    res.status(201).json({ message: 'Listing created successfully!' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/listings', authenticateToken, async (req, res) => {
  try {
    let listings;
    if (req.user.role === 'FARMER') {
      listings = await dbAll('SELECT * FROM listings WHERE farmer_id = ? ORDER BY id DESC', [req.user.id]);
    } else {
      listings = await dbAll(`
        SELECT l.*, u.name as farmer_name, u.phone as farmer_phone 
        FROM listings l 
        JOIN users u ON l.farmer_id = u.id 
        ORDER BY l.id DESC
      `);
    }
    res.json(listings);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// NGO / CLUSTERING & ROUTE BUILDER ENDPOINTS
// ----------------------------------------------------
app.post('/api/clusters/cluster-and-route', authenticateToken, async (req, res) => {
  const { listing_ids } = req.body;
  try {
    if (!listing_ids || listing_ids.length === 0) {
      return res.status(400).json({ error: 'No listings selected' });
    }

    const placeholders = listing_ids.map(() => '?').join(',');
    const listings = await dbAll(`SELECT * FROM listings WHERE id IN (${placeholders}) AND status = 'LISTED'`, listing_ids);

    if (listings.length === 0) {
      return res.status(400).json({ error: 'No valid listed listings found' });
    }

    // DBSCAN clustering (default eps = 15km, minPts = 1 for grouping subsets)
    const clusters = runDbscan(listings, 15, 1);

    // Fetch NGO coordinates as depot
    const ngo = await dbGet('SELECT lat, long FROM users WHERE id = ?', [req.user.id]);

    const formattedClusters = clusters.map((cluster, index) => {
      // Route ordering: Nearest Neighbor TSP heuristic from depot
      let unvisited = [...cluster];
      let currentLat = ngo.lat;
      let currentLong = ngo.long;
      const route = [];

      while (unvisited.length > 0) {
        let nearestIdx = 0;
        let nearestDist = Infinity;
        for (let i = 0; i < unvisited.length; i++) {
          const dist = haversineDistance(currentLat, currentLong, unvisited[i].lat, unvisited[i].long);
          if (dist < nearestDist) {
            nearestDist = dist;
            nearestIdx = i;
          }
        }
        const nextNode = unvisited.splice(nearestIdx, 1)[0];
        route.push(nextNode);
        currentLat = nextNode.lat;
        currentLong = nextNode.long;
      }

      const totalTonnage = route.reduce((sum, item) => sum + item.quantity_tonnes, 0);

      return {
        cluster_id: index + 1,
        listings: route,
        total_tonnage: totalTonnage,
        route_order: route.map(r => r.id)
      };
    });

    res.json(formattedClusters);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/clusters/confirm', authenticateToken, async (req, res) => {
  const { listing_ids, route_order } = req.body;
  try {
    const config = await dbGet('SELECT * FROM platform_configs WHERE id = 1');
    const advancePct = config.advance_payment_pct;

    const placeholders = listing_ids.map(() => '?').join(',');
    const listings = await dbAll(`SELECT * FROM listings WHERE id IN (${placeholders})`, listing_ids);
    const totalTonnage = listings.reduce((sum, l) => sum + l.quantity_tonnes, 0);

    // Create Cluster entry
    const result = await dbRun(`
      INSERT INTO clusters (ngo_id, status, total_tonnage, route_order)
      VALUES (?, 'CONFIRMED', ?, ?)
    `, [req.user.id, totalTonnage, JSON.stringify(route_order)]);

    const clusterId = result.lastID;

    // Update Listings to SCHEDULED and release advance payment
    for (const listing of listings) {
      await dbRun('UPDATE listings SET status = "SCHEDULED", cluster_id = ? WHERE id = ?', [clusterId, listing.id]);

      // Release Advance Payment (e.g. 30% of price_estimate_min)
      const advanceAmount = Math.round((advancePct / 100) * listing.price_estimate_min);

      // Create Ledger Entry: NGO -> Farmer
      await addLedgerEntry({
        entry_type: 'FARMER_PAYOUT',
        from_party_id: req.user.id,
        to_party_id: listing.farmer_id,
        amount: advanceAmount,
        related_listing_id: listing.id
      });

      // Notification to farmer
      await dbRun(`
        INSERT INTO notifications (user_id, type, message)
        VALUES (?, 'STATUS_UPDATE', ?)
      `, [listing.farmer_id, `Your listing for ${listing.crop_type} is scheduled for collection. An advance payment of ₹${advanceAmount} has been credited to your wallet.`]);
    }

    res.status(201).json({ message: 'Route confirmed and advance payments released!', clusterId });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/listings/collect', authenticateToken, async (req, res) => {
  const { listing_id } = req.body;
  try {
    const listing = await dbGet('SELECT * FROM listings WHERE id = ?', [listing_id]);
    if (!listing) return res.status(404).json({ error: 'Listing not found' });

    // Mark as Collected
    await dbRun('UPDATE listings SET status = "COLLECTED" WHERE id = ?', [listing_id]);

    // Pay the remaining 70% of base payment
    const config = await dbGet('SELECT * FROM platform_configs WHERE id = 1');
    const advancePct = config.advance_payment_pct;
    const remainingPct = 100 - advancePct;
    const remainingAmount = Math.round((remainingPct / 100) * listing.price_estimate_min);

    await addLedgerEntry({
      entry_type: 'FARMER_PAYOUT',
      from_party_id: req.user.id,
      to_party_id: listing.farmer_id,
      amount: remainingAmount,
      related_listing_id: listing.id
    });

    // Notify farmer
    await dbRun(`
      INSERT INTO notifications (user_id, type, message)
      VALUES (?, 'STATUS_UPDATE', ?)
    `, [listing.farmer_id, `Your residue has been collected. Remaining balance of ₹${remainingAmount} has been credited to your wallet.`]);

    res.json({ message: 'Residue marked collected and remaining payout complete.' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Conversion Logging
app.post('/api/conversion/log', authenticateToken, async (req, res) => {
  const { listing_ids, crop_type, input_tonnage, output_quantity, output_unit } = req.body;
  try {
    // Log conversion
    await dbRun(`
      INSERT INTO conversion_logs (ngo_id, listing_ids, crop_type, input_tonnage, output_quantity, output_unit)
      VALUES (?, ?, ?, ?, ?, ?)
    `, [req.user.id, JSON.stringify(listing_ids), crop_type, input_tonnage, output_quantity, output_unit]);

    // Update listings status to PROCESSED
    const placeholders = listing_ids.map(() => '?').join(',');
    await dbRun(`UPDATE listings SET status = "PROCESSED" WHERE id IN (${placeholders})`, listing_ids);

    // Auto post biofuel supply
    await dbRun(`
      INSERT INTO biofuel_supplies (ngo_id, grade, quantity_available, price_per_unit, unit)
      VALUES (?, ?, ?, ?, ?)
    `, [req.user.id, crop_type === 'Paddy straw' || crop_type === 'Wheat straw' ? 'Ethanol (2G)' : 'Biogas/CBG', output_quantity, crop_type === 'Paddy straw' || crop_type === 'Wheat straw' ? 55 : 45, output_unit]);

    res.status(201).json({ message: 'Residue conversion logged and biofuel supply listed successfully!' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Biofuel supplies list
app.get('/api/supplies', authenticateToken, async (req, res) => {
  try {
    const supplies = await dbAll(`
      SELECT s.*, u.name as ngo_name, u.lat, u.long 
      FROM biofuel_supplies s 
      JOIN users u ON s.ngo_id = u.id 
      WHERE s.status = 'OPEN' OR s.status = 'PARTIALLY_SOLD'
    `);
    res.json(supplies);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// COMPANY / DEMAND & ORDERS
// ----------------------------------------------------
app.post('/api/demand', authenticateToken, async (req, res) => {
  const { biofuel_grade, volume_needed, delivery_deadline, delivery_location } = req.body;
  try {
    await dbRun(`
      INSERT INTO demand_requests (company_id, biofuel_grade, volume_needed, delivery_deadline, delivery_location, status)
      VALUES (?, ?, ?, ?, ?, 'OPEN')
    `, [req.user.id, biofuel_grade, volume_needed, delivery_deadline, delivery_location]);
    res.status(201).json({ message: 'Demand request posted successfully!' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/demand', authenticateToken, async (req, res) => {
  try {
    const demand = await dbAll('SELECT * FROM demand_requests WHERE company_id = ? ORDER BY id DESC', [req.user.id]);
    res.json(demand);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/orders', authenticateToken, async (req, res) => {
  const { demand_request_id, supply_id, quantity } = req.body;
  try {
    const supply = await dbGet('SELECT * FROM biofuel_supplies WHERE id = ?', [supply_id]);
    if (!supply || supply.quantity_available < quantity) {
      return res.status(400).json({ error: 'Insufficient supply quantity available' });
    }

    const agreedPrice = supply.price_per_unit * quantity;

    const result = await dbRun(`
      INSERT INTO orders (demand_request_id, supply_id, company_id, ngo_id, quantity, agreed_price, status)
      VALUES (?, ?, ?, ?, ?, ?, 'PLACED')
    `, [demand_request_id, supply_id, req.user.id, supply.ngo_id, quantity, agreedPrice]);

    // Hold/reduce supply
    await dbRun('UPDATE biofuel_supplies SET quantity_available = quantity_available - ? WHERE id = ?', [quantity, supply_id]);
    const updatedSupply = await dbGet('SELECT quantity_available FROM biofuel_supplies WHERE id = ?', [supply_id]);
    if (updatedSupply.quantity_available <= 0) {
      await dbRun('UPDATE biofuel_supplies SET status = "SOLD_OUT" WHERE id = ?', [supply_id]);
    } else {
      await dbRun('UPDATE biofuel_supplies SET status = "PARTIALLY_SOLD" WHERE id = ?', [supply_id]);
    }

    res.status(201).json({ message: 'Order placed successfully!', orderId: result.lastID });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/orders', authenticateToken, async (req, res) => {
  try {
    let orders;
    if (req.user.role === 'COMPANY') {
      orders = await dbAll(`
        SELECT o.*, u.name as ngo_name 
        FROM orders o 
        JOIN users u ON o.ngo_id = u.id 
        WHERE o.company_id = ? ORDER BY o.id DESC`, [req.user.id]);
    } else if (req.user.role === 'NGO') {
      orders = await dbAll(`
        SELECT o.*, u.name as company_name 
        FROM orders o 
        JOIN users u ON o.company_id = u.id 
        WHERE o.ngo_id = ? ORDER BY o.id DESC`, [req.user.id]);
    } else {
      orders = await dbAll('SELECT * FROM orders ORDER BY id DESC');
    }
    res.json(orders);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/orders/update-status', authenticateToken, async (req, res) => {
  const { order_id, status } = req.body;
  try {
    await dbRun('UPDATE orders SET status = ? WHERE id = ?', [status, order_id]);

    const order = await dbGet('SELECT * FROM orders WHERE id = ?', [order_id]);

    if (status === 'DELIVERED') {
      await dbRun('UPDATE orders SET delivered_at = datetime("now") WHERE id = ?', [order_id]);
    }

    if (status === 'PAID') {
      // ----------------------------------------------------
      // LEDGER SPLIT LOGIC (§7.1)
      // ----------------------------------------------------
      const config = await dbGet('SELECT * FROM platform_configs WHERE id = 1');
      const farmerSplitPct = config.profit_split_farmer_pct;
      const ngoSplitPct = config.profit_split_ngo_pct;
      const platformSplitPct = config.profit_split_platform_pct;

      // Find all listings that contributed to the NGO's supplies in this order
      // We look for conversion logs by this NGO of crop types corresponding to biofuel grade
      // For simplicity in MVP, we track the listing IDs in conversion_logs, and associate them.
      // Pro-rata distribution based on listing quantity contributed
      const logs = await dbAll('SELECT * FROM conversion_logs WHERE ngo_id = ?', [order.ngo_id]);
      let contributingListings = [];
      for (const log of logs) {
        const lids = JSON.parse(log.listing_ids);
        const placeholders = lids.map(() => '?').join(',');
        const listings = await dbAll(`SELECT * FROM listings WHERE id IN (${placeholders})`, lids);
        contributingListings.push(...listings);
      }

      const totalContributedTonnage = contributingListings.reduce((sum, l) => sum + l.quantity_tonnes, 0) || 1;

      // Calculate total payments already made to farmers
      const totalFarmerBasePayout = contributingListings.reduce((sum, l) => sum + l.price_estimate_min, 0);

      // Estimated NGO processing cost (mocked at ₹500 per ton)
      const estimatedNgoCost = totalContributedTonnage * 500;

      // Profit = Company payment - (Farmer Base Payout + NGO processing cost)
      const profit = order.agreed_price - (totalFarmerBasePayout + estimatedNgoCost);

      const farmerProfitShareTotal = Math.max(0, profit * (farmerSplitPct / 100));
      const ngoShareTotal = Math.max(0, profit * (ngoSplitPct / 100)) + estimatedNgoCost;
      const platformCommission = Math.max(0, profit * (platformSplitPct / 100));

      // 1. Transaction: Company -> Platform (Escrow/Direct processing)
      // For simplicity, Company -> NGO and splits are logged:
      // Ledger Entry 1: Company -> NGO (Raw Order Value)
      await addLedgerEntry({
        entry_type: 'NGO_MARGIN',
        from_party_id: order.company_id,
        to_party_id: order.ngo_id,
        amount: order.agreed_price,
        related_order_id: order.id
      });

      // Ledger Entry 2: NGO -> Platform Commission
      await addLedgerEntry({
        entry_type: 'PLATFORM_COMMISSION',
        from_party_id: order.ngo_id,
        to_party_id: 1, // Admin (Platform) User ID
        amount: platformCommission,
        related_order_id: order.id
      });

      // Ledger Entry 3: NGO -> Farmer Profit-Share Top-Ups
      for (const listing of contributingListings) {
        const farmerProportion = listing.quantity_tonnes / totalContributedTonnage;
        const farmerShare = Math.round(farmerProfitShareTotal * farmerProportion);

        if (farmerShare > 0) {
          await addLedgerEntry({
            entry_type: 'PROFIT_SHARE_TOPUP',
            from_party_id: order.ngo_id,
            to_party_id: listing.farmer_id,
            amount: farmerShare,
            related_listing_id: listing.id,
            related_order_id: order.id
          });

          await dbRun('UPDATE listings SET status = "PAID" WHERE id = ?', [listing.id]);

          // Notify farmer
          await dbRun(`
            INSERT INTO notifications (user_id, type, message)
            VALUES (?, 'STATUS_UPDATE', ?)
          `, [listing.farmer_id, `Downstream biofuel order complete! A profit-share top-up of ₹${farmerShare} has been credited to your wallet.`]);
        }
      }
    }

    res.json({ message: 'Order status updated and ledger processed if paid.' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// LEDGER AND INTEGRITY ENDPOINTS
// ----------------------------------------------------
app.get('/api/ledger', authenticateToken, async (req, res) => {
  try {
    let ledger;
    if (req.user.role === 'ADMIN') {
      ledger = await dbAll(`
        SELECT l.*, f.name as from_name, t.name as to_name 
        FROM ledger_entries l
        LEFT JOIN users f ON l.from_party_id = f.id
        LEFT JOIN users t ON l.to_party_id = t.id
        ORDER BY l.id ASC
      `);
    } else {
      ledger = await dbAll(`
        SELECT l.*, f.name as from_name, t.name as to_name 
        FROM ledger_entries l
        LEFT JOIN users f ON l.from_party_id = f.id
        LEFT JOIN users t ON l.to_party_id = t.id
        WHERE l.from_party_id = ? OR l.to_party_id = ?
        ORDER BY l.id ASC
      `, [req.user.id, req.user.id]);
    }
    res.json(ledger);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/ledger/verify', authenticateToken, async (req, res) => {
  try {
    const entries = await dbAll('SELECT * FROM ledger_entries ORDER BY id ASC');
    let integrity = true;
    let failedEntryId = null;

    let expectedPrevHash = '0000000000000000000000000000000000000000000000000000000000000000';

    for (const entry of entries) {
      if (entry.prev_entry_hash !== expectedPrevHash) {
        integrity = false;
        failedEntryId = entry.id;
        break;
      }

      const entryContent = `${entry.entry_type}|${entry.from_party_id || ''}|${entry.to_party_id || ''}|${entry.amount}|${entry.related_order_id || ''}|${entry.related_listing_id || ''}|${expectedPrevHash}`;
      const recomputedHash = crypto.createHash('sha256').update(entryContent).digest('hex');

      if (entry.entry_hash !== recomputedHash) {
        integrity = false;
        failedEntryId = entry.id;
        break;
      }

      expectedPrevHash = entry.entry_hash;
    }

    res.json({ integrity, failedEntryId });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// FIRE RISK ALERTS (NASA FIRMS & MOCK)
// ----------------------------------------------------
app.get('/api/fire-alerts', authenticateToken, async (req, res) => {
  try {
    const user = await dbGet('SELECT lat, long FROM users WHERE id = ?', [req.user.id]);
    if (!user || !user.lat || !user.long) return res.json([]);

    const hotspots = await dbAll('SELECT * FROM fire_hotspots');
    const alerts = hotspots.filter(h => {
      const dist = haversineDistance(user.lat, user.long, h.lat, h.long);
      return dist <= 15; // 15 km threshold
    });

    res.json(alerts);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/fire-hotspots', authenticateToken, async (req, res) => {
  try {
    const hotspots = await dbAll('SELECT * FROM fire_hotspots');
    res.json(hotspots);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// PDF GENERATION: SUSTAINABILITY CERTIFICATE
// ----------------------------------------------------
app.get('/api/orders/:id/certificate', async (req, res) => {
  const orderId = req.params.id;
  try {
    const order = await dbGet('SELECT * FROM orders WHERE id = ?', [orderId]);
    if (!order) return res.status(404).json({ error: 'Order not found' });

    const company = await dbGet('SELECT name FROM users WHERE id = ?', [order.company_id]);
    const ngo = await dbGet('SELECT name FROM users WHERE id = ?', [order.ngo_id]);

    const doc = new PDFDocument({ margin: 50 });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=sustainability_certificate_${orderId}.pdf`);
    doc.pipe(res);

    // Styling & Content
    doc.rect(20, 20, 570, 750).stroke('#1b4332');

    doc.fontSize(28).fillColor('#1b4332').text('BIO-WEALTH', { align: 'center' });
    doc.fontSize(12).fillColor('#40916c').text('Rural Bio-Waste-to-Fuel Marketplace', { align: 'center' });
    doc.moveDown(2);

    doc.fontSize(20).fillColor('#2d6a4f').text('Sustainability Impact Certificate', { align: 'center' });
    doc.moveDown(1.5);

    doc.fontSize(14).fillColor('#333333').text(`Presented to:`, { align: 'center' });
    doc.fontSize(22).fillColor('#1b4332').text(`${company.name}`, { align: 'center', underline: true });
    doc.moveDown(1.5);

    const avoidedCO2 = (order.quantity * 1.6).toFixed(1); // Standardized metric

    doc.fontSize(14).fillColor('#333333').text(`For purchasing biofuel and actively preventing agricultural stubble burning.`, { align: 'center' });
    doc.moveDown(2);

    doc.fontSize(16).fillColor('#1b4332').text('IMPACT SUMMARY', { align: 'center' });
    doc.moveDown(0.5);

    doc.fontSize(12).fillColor('#333333');
    doc.text(`Biofuel Purchased: ${order.quantity} Litres/m³`, { align: 'left', indent: 100 });
    doc.text(`Crop Residue Diverted from Burning: ${(order.quantity / 250).toFixed(2)} Tonnes`, { align: 'left', indent: 100 });
    doc.text(`Estimated CO₂ Emissions Prevented: ${avoidedCO2} Tonnes CO₂e`, { align: 'left', indent: 100 });
    doc.text(`Sourced via Process Partner: ${ngo.name}`, { align: 'left', indent: 100 });
    doc.moveDown(3);

    doc.fontSize(10).fillColor('#555555').text(`Certificate Reference: BW-ORD-${orderId}`, { align: 'center' });
    doc.text(`Date of Issue: ${new Date().toLocaleDateString()}`, { align: 'center' });

    doc.end();
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// ----------------------------------------------------
// ADMIN CONFIG & ANALYTICS
// ----------------------------------------------------
app.get('/api/admin/config', authenticateToken, async (req, res) => {
  try {
    const config = await dbGet('SELECT * FROM platform_configs WHERE id = 1');
    res.json(config);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/config', authenticateToken, async (req, res) => {
  const { profit_split_farmer_pct, profit_split_ngo_pct, profit_split_platform_pct, base_rate_per_crop, emission_factor_per_crop, advance_payment_pct, default_moisture_baseline_per_crop } = req.body;
  try {
    await dbRun(`
      UPDATE platform_configs
      SET profit_split_farmer_pct = ?,
          profit_split_ngo_pct = ?,
          profit_split_platform_pct = ?,
          base_rate_per_crop = ?,
          emission_factor_per_crop = ?,
          advance_payment_pct = ?,
          default_moisture_baseline_per_crop = ?
      WHERE id = 1
    `, [profit_split_farmer_pct, profit_split_ngo_pct, profit_split_platform_pct, JSON.stringify(base_rate_per_crop), JSON.stringify(emission_factor_per_crop), advance_payment_pct, JSON.stringify(default_moisture_baseline_per_crop)]);

    res.json({ message: 'Configuration updated successfully!' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// KYC Verification queue
app.get('/api/admin/kyc-queue', authenticateToken, async (req, res) => {
  try {
    const queue = await dbAll('SELECT id, name, role, email, phone, kyc_status, kyc_docs FROM users WHERE kyc_status = "PENDING"');
    res.json(queue);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/admin/kyc-verify', authenticateToken, async (req, res) => {
  const { user_id, status } = req.body;
  try {
    await dbRun('UPDATE users SET kyc_status = ? WHERE id = ?', [status, user_id]);
    res.json({ message: `KYC updated to ${status}` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Notifications
app.get('/api/notifications', authenticateToken, async (req, res) => {
  try {
    const notifications = await dbAll('SELECT * FROM notifications WHERE user_id = ? ORDER BY id DESC', [req.user.id]);
    res.json(notifications);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.post('/api/notifications/read', authenticateToken, async (req, res) => {
  try {
    await dbRun('UPDATE notifications SET read_bool = 1 WHERE user_id = ?', [req.user.id]);
    res.json({ message: 'Notifications marked read' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/api/admin/analytics', authenticateToken, async (req, res) => {
  try {
    const totalDiverted = await dbGet('SELECT SUM(quantity_tonnes) as total FROM listings WHERE status = "PROCESSED" OR status = "PAID"');
    const totalPaid = await dbGet('SELECT SUM(amount) as total FROM ledger_entries WHERE entry_type = "FARMER_PAYOUT" OR entry_type = "PROFIT_SHARE_TOPUP"');
    const totalOrders = await dbGet('SELECT COUNT(*) as total FROM orders');

    res.json({
      diverted_tonnes: totalDiverted.total || 0,
      co2_offset: ((totalDiverted.total || 0) * 1.6).toFixed(1),
      farmer_income: totalPaid.total || 0,
      total_orders: totalOrders.total || 0
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Start Server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
