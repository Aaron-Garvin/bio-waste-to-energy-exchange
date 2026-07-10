# Bio-Waste Management Marketplace & Ledger

A digital prototype portal connecting **Farmers** (sellers of crop bio-waste), **NGOs/Processors** (collectors and fuel converters), and **Companies** (biofuel buyers) through a transparent profit-sharing ledger.

The project is structured as a mobile-responsive portal designed to simplify bio-waste management in rural areas, offering a clear workflow from waste listing to biofuel delivery.

---

## 🚀 Key Features

1. **Yield Forecast Panel**: Automatically estimates biofuel outputs from crop waste listings using standardized conversion tables.
2. **Waste Collection Route Optimizer**: Automatically groups local listings into simple, optimized collection routes for transport teams.
3. **Moisture-Adjusted Dynamic Pricing**: Computes estimated payouts using a clear formula based on crop quality, depot distance, and market demand.
4. **Local Alert Prompts**: Provides simple dashboard banners nudging farmers to list bio-waste rather than burning it.
5. **Tamper-Evident Ledger**: Uses a cryptographically chained SHA-256 ledger to log and audit all transactions (advances, final payments, and downstream profit-share splits).
6. **User-Friendly Light Interface**: Styled like a clean government utility portal, optimized for high visibility and ease of use.

---

## 📁 Repository Structure

```
bio-waste-management-marketplace/
├── backend/
│   ├── server.js      # Express API endpoints & business logic
│   ├── db.js          # SQLite database setup & schemas
│   ├── seed.js        # Seed file with mock farmers, NGOs, and listings
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── App.jsx    # React SPA dashboard views
│   │   ├── main.jsx   # App entry point
│   │   └── index.css  # CSS styling
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   └── package.json
└── package.json       # Monorepo concurrently launcher
```

---

## 🛠️ Local Setup

1. **Install Dependencies**:
   ```bash
   npm run install:all
   ```
2. **Seed Database** (preloaded demo accounts):
   ```bash
   npm run seed
   ```
3. **Start Development Servers**:
   ```bash
   npm run dev
   ```
   *Open `http://localhost:5173` in your browser.*

---

## 📈 Demo Guide

- **Farmer Logins**: Register as a farmer or use pre-seeded accounts (`harpreet@gmail.com` / `password123`).
- **NGO Logins**: Group listed waste into routes, log collections, and record processing outputs (`contact@punjabbio.org`).
- **Company Logins**: Purchase biofuel supplies, track orders, and download certified sustainability impact certificates (`procurement@ecopower.com`).
- **Admin Logins**: Approve/verify user roles and verify ledger integrity checks (`admin@biowealth.org`).
