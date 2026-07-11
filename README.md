# 🌾 Bio-Waste Management Marketplace & Ledger

A digital prototype portal connecting **Farmers** (sellers of crop bio-waste), **NGOs/Processors** (collectors and fuel converters), and **Companies** (biofuel buyers) through a transparent, tamper-evident profit-sharing ledger.

Built as a mobile-responsive portal to simplify bio-waste management in rural areas — offering a clear, end-to-end workflow from waste listing to biofuel delivery and payout.

![Status](https://img.shields.io/badge/status-prototype-yellow)
![Stack](https://img.shields.io/badge/stack-React%20%2B%20Express%20%2B%20SQLite-blue)
![License](https://img.shields.io/badge/license-MIT-green)

---

## 📑 Table of Contents

- [Overview](#-overview)
- [Key Features](#-key-features)
- [Tech Stack](#-tech-stack)
- [Repository Structure](#-repository-structure)
- [Local Setup](#️-local-setup)
- [Environment Variables](#-environment-variables)
- [Demo Guide](#-demo-guide)
- [Core Workflow](#-core-workflow)
- [API Overview](#-api-overview)
- [Known Limitations](#-known-limitations--roadmap)
- [Contributing](#-contributing)
- [License](#-license)

---

## 🌱 Overview

India generates hundreds of millions of tonnes of crop residue every year. Most of it is burned in-field or discarded for lack of an efficient buyer network — while industries actively seek renewable biofuel alternatives to fossil fuels. This project is a working prototype of a **three-sided marketplace** — Farmer → NGO/Processor → Company — with a shared, auditable ledger that tracks every rupee from the first waste sale through to the final biofuel purchase and profit-share payout.

This repo is intended as a **local development / demo prototype**, not a production deployment. It's meant to demonstrate the core workflow, data model, and ledger logic end-to-end.

---

## 🚀 Key Features

| Feature | Description |
|---|---|
| **Yield Forecast Panel** | Automatically estimates biofuel output from crop waste listings using standardized conversion tables. |
| **Waste Collection Route Optimizer** | Groups nearby listings into simple, optimized collection routes for transport teams. |
| **Moisture-Adjusted Dynamic Pricing** | Computes estimated payouts using a transparent formula based on crop quality, depot distance, and market demand. |
| **Local Alert Prompts** | Dashboard banners nudging farmers to list bio-waste instead of burning it. |
| **Tamper-Evident Ledger** | A cryptographically chained SHA-256 ledger logs and audits every transaction — advances, final payments, and downstream profit-share splits. |
| **Role-Based Dashboards** | Separate views for Farmers, NGOs/Processors, Companies, and Admins, each scoped to their own workflow. |
| **Clean, Accessible UI** | Styled like a government utility portal — high contrast, simple layouts, optimized for low digital literacy and mobile use. |

---

## 🛠️ Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React (Vite) + Tailwind CSS |
| Backend | Node.js + Express |
| Database | SQLite |
| Ledger | Custom SHA-256 hash-chained transaction log |
| Dev Tooling | `concurrently` (monorepo dev server launcher) |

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

## ⚙️ Local Setup

**Prerequisites:** Node.js 18+ and npm installed locally.

1. **Clone the repository**
   ```bash
   git clone https://github.com/<your-org>/bio-waste-management-marketplace.git
   cd bio-waste-management-marketplace
   ```

2. **Install dependencies** (installs root, backend, and frontend packages)
   ```bash
   npm run install:all
   ```

3. **Seed the database** (preloaded demo accounts & sample listings)
   ```bash
   npm run seed
   ```

4. **Start development servers** (backend + frontend concurrently)
   ```bash
   npm run dev
   ```

   Then open **http://localhost:5173** in your browser.

> 💡 The backend API runs separately (default `http://localhost:5000`) — check `backend/server.js` for the exact port if you need to hit the API directly.

---

## 🔐 Environment Variables

Create a `.env` file inside `backend/` for local configuration:

```env
PORT=5000
DB_PATH=./data/biowealth.sqlite
JWT_SECRET=replace-with-a-strong-local-secret
NODE_ENV=development
```

> ⚠️ Never commit real secrets to version control. `.env` should already be listed in `.gitignore`.

---

## 📈 Demo Guide

Use these seeded accounts (password: `password123` unless noted) to explore each role:

| Role | Email | What to try |
|---|---|---|
| **Farmer** | `harpreet@gmail.com` | List available crop waste, view yield forecast & estimated payout, track pickup status. |
| **NGO / Processor** | `contact@punjabbio.org` | Group listed waste into collection routes, log collections, record biofuel processing output. |
| **Company** | `procurement@ecopower.com` | Browse available biofuel supply, place purchase orders, track deliveries, download sustainability impact certificates. |
| **Admin** | `admin@biowealth.org` | Approve/verify user roles, run ledger integrity checks, view platform-wide analytics. |

You can also register a brand-new account for any role directly from the login screen.

---

## 🔄 Core Workflow

```
Farmer lists crop waste
        ↓
NGO discovers listing → schedules collection → pays farmer      [Ledger Entry: NGO → Farmer]
        ↓
NGO processes waste into biofuel (yield logged via conversion table)
        ↓
Company purchases biofuel from NGO                              [Ledger Entry: Company → NGO]
        ↓
Platform calculates profit-share split
        ↓
Farmer receives profit-share top-up                             [Ledger Entry: Platform → Farmer]
        ↓
All parties can view the complete, tamper-evident transaction trail
```

---

## 🔌 API Overview

> High-level summary — see `backend/server.js` for full route definitions and request/response shapes.

| Endpoint group | Purpose |
|---|---|
| `POST /api/auth/*` | Registration & login for all roles |
| `GET/POST /api/listings` | Create and browse bio-waste listings |
| `POST /api/routes/optimize` | Generate optimized collection routes for NGOs |
| `POST /api/pricing/estimate` | Return moisture-adjusted dynamic price estimate |
| `POST /api/orders` | Company biofuel purchase orders |
| `GET /api/ledger` | Retrieve the full or filtered transaction ledger |
| `GET /api/ledger/verify` | Run the SHA-256 chain integrity check |

---

## 🧭 Known Limitations & Roadmap

This is an early-stage prototype. Known gaps, by design, for now:

- No real payment gateway integration (UPI/Razorpay) — payouts are simulated in the ledger.
- Route optimization uses a simplified clustering approach, not live traffic/logistics data.
- No SMS/regional-language notifications yet (planned for farmer accessibility).
- Ledger is hash-chained for tamper-evidence, but not yet distributed/replicated across nodes.
- No automated test suite yet — see [Contributing](#-contributing) if you'd like to help add one.

---

## 🤝 Contributing

Contributions, issues, and feature suggestions are welcome.

1. Fork the repo and create a feature branch: `git checkout -b feature/your-feature`
2. Commit your changes with clear messages
3. Push and open a Pull Request describing what you changed and why

Please open an issue first for larger changes so we can discuss approach before you invest significant time.

---

## 📄 License

This project is licensed under the MIT License — see the `LICENSE` file for details.
