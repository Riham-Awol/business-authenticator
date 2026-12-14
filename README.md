<div align="center">

# Terra — Verified Business Directory

**Hand-verified directory of real local businesses: admins authenticate owners so users can tell legit businesses from fake ones.**

![React](https://img.shields.io/badge/React-20232A?style=flat-square&logo=react&logoColor=white) ![Vite](https://img.shields.io/badge/Vite-646CFF?style=flat-square&logo=vite&logoColor=white) ![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white) ![Express](https://img.shields.io/badge/Express-000000?style=flat-square&logo=express&logoColor=white) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat-square&logo=postgresql&logoColor=white) ![Render](https://img.shields.io/badge/Render-46E3B7?style=flat-square&logo=render&logoColor=white)

</div>

---
A hand‑verified directory of real local businesses. Users browse and search;
business owners get authenticated by an admin; admins control everything and
run a paid advertising / boost system.

The design is inspired by the **Lumora** aesthetic — warm cream, forest &
sage green, blush accents, and a Fraunces serif — with a **React** frontend and
a **Node/Express** backend on a **Postgres** database, with **PayPal** checkout.
The admin area follows a dashboard layout.

```
client/   React + Vite front end (the storefront + admin dashboard)
server/   Express API + Postgres (pg) + PayPal
render.yaml, DEPLOY.md   one-click hosting on Render (web service + managed Postgres)
```

## Run it

You need a **Postgres** database. Use a free managed one (Neon/Supabase) or a
local install, then put its URL in `server/.env`.

```bash
npm run install:all              # install server + client deps
cp .env.example server/.env      # set DATABASE_URL (+ optional JWT_SECRET / PayPal keys)

# Terminal 1 — API on :4000 (creates tables + seeds sample data on first run)
npm run server

# Terminal 2 — Vite dev server on :5173 (proxies /api to :4000)
npm run client
```

Open **http://localhost:5173**.

### One process (production style)

```bash
npm run build            # build the client into client/dist
npm start                # Express serves the API *and* the built client on :4000
```

Open **http://localhost:4000**.

## Demo accounts

| Role     | Email                | Password  |
|----------|----------------------|-----------|
| Admin    | `admin@terra.local`  | `admin123`  |
| Business | `mara@studio.local`  | `owner123`  |

Anyone can also register from **Join**.

## Features

**Directory (users)**
- Serif hero with live search, category filter chips, and sort
  (Featured · Top rated · Most reviewed · Newest · A–Z).
- “Browse by Category” circles with live per‑category counts.
- Featured (sponsored) rail powered by active ads; forest‑green promo banner.
- Business detail sheet: address, phone, website, socials, accounts.
- Newsletter, trust/value strips, full footer.

**Two‑step authenticator (sign‑in)**
1. **Verify** — email + password (bcrypt) → JWT.
2. Business accounts submit an **authentication request** (business details)
   for admin review; plain users go straight in.

**Admin dashboard**
- **Authenticator** — approve (grants the ✓ Verified badge & publishes) or
  reject requests.
- **Businesses** — verify/unverify, boost/unboost, delete.
- **Advertising** — approve/reject paid ads, take live, stop.
- **Users**, **Overview** stats (live/verified counts, revenue, active ads),
  **Settings** (ad plans, reset demo data).

**Advertising & payments (PayPal)**
- Owners pick a plan (Basic / Boost / Spotlight) and pay with **PayPal**. The
  server creates and captures the order (PayPal Orders v2), then the ad enters
  the admin review queue before going live and boosting the listing into the
  Featured rail.
- With no PayPal keys set, the app falls back to a built-in **demo checkout** so
  it runs out of the box. Add `PAYPAL_CLIENT_ID` / `PAYPAL_SECRET` to switch on
  real PayPal (sandbox or live via `PAYPAL_ENV`).

## Tech

- **Frontend:** React 18, Vite, React Router, plain CSS design system, PayPal JS SDK.
- **Backend:** Node + Express, **Postgres** via `pg` (JSONB columns, connection
  pooling, auto SSL for managed hosts), `bcryptjs` (password hashing),
  `jsonwebtoken` (auth), PayPal Orders v2. Tables are created and seeded on
  first run.

## Hosting

One-click deploy to **Render** via [`render.yaml`](./render.yaml) — full steps
(including PayPal credentials and durable storage) in [`DEPLOY.md`](./DEPLOY.md).
Any Node host works: `npm run build` then `npm start`.

## API (summary)

| Method | Path | Notes |
|-------|------|-------|
| POST | `/api/auth/signup` · `/api/auth/verify` | accounts + step‑1 verify |
| GET | `/api/businesses` | `?q=&category=&sort=` |
| GET | `/api/businesses/:id` · `/api/ads/active` | detail · featured rail |
| POST | `/api/businesses/request` | step‑2 authentication (auth) |
| POST | `/api/ads/paypal/order` · `/capture` | PayPal create + capture (auth) |
| POST | `/api/ads` | demo checkout fallback (auth) |
| GET | `/api/config` · `/api/health` | client config · health check |
| GET/POST | `/api/admin/*` | overview, requests, businesses, ads, users (admin) |

> Passwords are hashed (bcrypt), auth uses JWT, data lives in managed Postgres,
> and payments go through PayPal. Before taking real money, deploy with live
> PayPal credentials (see `DEPLOY.md`).

---

## 👩‍💻 Author

**Riham Awol**: Full-Stack Developer

[![GitHub](https://img.shields.io/badge/GitHub-Riham--Awol-181717?style=flat-square&logo=github)](https://github.com/Riham-Awol) [![Portfolio](https://img.shields.io/badge/Portfolio-Visit-E11D48?style=flat-square&logo=googlechrome&logoColor=white)](https://portfolio-psi-five-pybfliaesh.vercel.app)
