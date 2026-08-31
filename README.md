# Terra — Verified Business Directory

A small, hand‑verified directory of legit businesses. Users browse and search;
business owners get authenticated by an admin; admins control everything and
run a paid advertising / boost system.

Minimalist, modern, neutral palette (beige · brown · sage green). No build
step, no backend — pure HTML/CSS/JS with `localStorage` persistence, so it
opens straight in a browser or on GitHub Pages.

## Run

Open `index.html` in a browser, or serve the folder:

```bash
python3 -m http.server 8000   # then visit http://localhost:8000
```

## Demo accounts

| Role     | Email                | Password  |
|----------|----------------------|-----------|
| Admin    | `admin@site.local`   | `admin123`  |
| Business | `mara@studio.local`  | `owner123`  |

New users/businesses can also register from **Join**.

## Features

**Directory (users)**
- Hero search, live text search, category filter chips, and sort
  (Featured · Top rated · Most reviewed · Newest · A–Z).
- Businesses grouped into sections by trade; verified & boosted badges.
- Business detail sheet: address, phone, website, social links, accounts.
- Featured (sponsored) rail powered by active ads.

**Two‑step authenticator (sign‑in)**
1. **Verify** — email + password.
2. If the account is a **business**, it submits an **authentication request**
   (business details) for admin review. Plain **users** go straight in.

**Admin dashboard** — the control center
- **Authenticator** — review, approve (grants the ✓ Verified badge & publishes),
  or reject business requests.
- **Businesses** — verify/unverify, boost/unboost, delete.
- **Advertising** — approve or reject paid ads, take them live, stop them.
- **Users**, **Overview** stats (live/verified counts, revenue, active ads),
  and **Settings** (ad plans, reset demo data).

**Advertising & payments**
- Business owners pick a plan (Basic / Boost / Spotlight), pay via a demo
  checkout, and the ad enters the admin review queue before going live and
  boosting the listing into the Featured rail.

## Structure

```
index.html        app shell + font/style links
css/styles.css    design system (neutral tokens, components)
js/store.js       data layer, seed data, localStorage
js/auth.js        accounts, sessions, two-step authentication
js/app.js         UI helpers, public directory, auth flow, router
js/admin.js       admin dashboard (authenticator + full control)
```

> Passwords are only lightly hashed for the demo — this is a front‑end
> prototype, not a production auth system. Wire it to a real backend before
> handling real accounts or payments.
