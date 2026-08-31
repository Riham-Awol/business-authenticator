# Terra — Verified Business Directory

A hand‑verified directory of real local businesses. Users browse and search;
business owners get authenticated by an admin; admins control everything and
run a paid advertising / boost system.

The design is inspired by the **Lumora** aesthetic — warm cream, forest &
sage green, blush accents, and a Fraunces serif — with a **React** frontend
and a **Node/Express** backend. The admin area follows a dashboard layout.

```
client/   React + Vite front end (the storefront + admin dashboard)
server/   Express API + JSON-file store (auth, businesses, ads, admin)
```

## Run it

```bash
npm run install:all      # install server + client deps

# Terminal 1 — API on :4000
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

**Advertising & payments**
- Owners pick a plan (Basic / Boost / Spotlight), pay via a demo checkout, and
  the ad enters the admin review queue before going live and boosting the
  listing into the Featured rail.

## Tech

- **Frontend:** React 18, Vite, React Router, plain CSS design system.
- **Backend:** Node + Express, `bcryptjs` (password hashing), `jsonwebtoken`
  (auth), JSON‑file persistence (`server/data.json`, git‑ignored, seeded on
  first run).

## API (summary)

| Method | Path | Notes |
|-------|------|-------|
| POST | `/api/auth/signup` · `/api/auth/verify` | accounts + step‑1 verify |
| GET | `/api/businesses` | `?q=&category=&sort=` |
| GET | `/api/businesses/:id` · `/api/ads/active` | detail · featured rail |
| POST | `/api/businesses/request` | step‑2 authentication (auth) |
| POST | `/api/ads` | buy an ad (auth) |
| GET/POST | `/api/admin/*` | overview, requests, businesses, ads, users (admin) |

> This is a prototype: passwords are hashed and auth uses JWT, but the store is
> a JSON file and the checkout is simulated. Move to a real database and
> payment provider before production.
