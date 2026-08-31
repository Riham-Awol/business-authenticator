# Deploying Terra

Terra is a single Node service: Express serves the API **and** the built React
client from one process. These steps deploy it to **Render** with a **SQLite**
database and **PayPal** checkout.

---

## 1. Push to GitHub

Make sure this repo is on GitHub (it already is if you're reading this there).

## 2. Get PayPal credentials (sandbox first)

1. Go to <https://developer.paypal.com/dashboard/applications> and sign in.
2. Under **Apps & Credentials → Sandbox**, create an app (or open the default).
3. Copy the **Client ID** and **Secret**.
4. Keep **Sandbox** for testing; you'll create a **Live** app the same way when
   you're ready to take real money, then set `PAYPAL_ENV=live` with the live keys.

Test buyers live under **Sandbox → Accounts** (PayPal gives you fake buyer logins).

## 3. Deploy on Render

1. In Render: **New + → Blueprint**, and connect this repository.
2. Render reads [`render.yaml`](./render.yaml) and creates the web service:
   - **Build:** installs server + client and builds the client.
   - **Start:** `npm start --prefix server` (Express serves API + client).
   - **Health check:** `/api/health`.
   - `JWT_SECRET` is auto-generated.
3. When prompted, fill in the two secret env vars:
   - `PAYPAL_CLIENT_ID`
   - `PAYPAL_SECRET`
   (Leave them blank to launch with the built-in demo checkout instead.)
4. Click **Apply**. First build takes a few minutes. Your site is the
   `onrender.com` URL Render assigns.

### Make the database durable (recommended)

The **free** plan uses an ephemeral disk — the SQLite file resets on each deploy
or restart. To keep data between deploys:

1. In `render.yaml`, change `plan: free` to `plan: starter`.
2. Uncomment the `disk:` block at the bottom (it mounts a 1 GB volume at
   `/var/data`, matching `DATABASE_FILE`).
3. Commit and redeploy.

> Prefer a managed database instead? Point `DATABASE_FILE` at a mounted disk, or
> migrate the `server/db.js` layer to Postgres and set `DATABASE_URL`.

## 4. Go live with PayPal

When ready for real payments:

1. Create a **Live** REST app in the PayPal dashboard.
2. In Render → your service → **Environment**, set:
   - `PAYPAL_ENV = live`
   - `PAYPAL_CLIENT_ID = <live client id>`
   - `PAYPAL_SECRET = <live secret>`
3. Save — Render redeploys automatically.

---

## Environment variables

| Var | Purpose | Default |
|-----|---------|---------|
| `PORT` | HTTP port | `4000` |
| `JWT_SECRET` | Signs login tokens | dev fallback (set in prod!) |
| `DATABASE_FILE` | SQLite file path | `server/data.db` |
| `PAYPAL_ENV` | `sandbox` or `live` | `sandbox` |
| `PAYPAL_CLIENT_ID` | PayPal REST client id | _(empty → demo checkout)_ |
| `PAYPAL_SECRET` | PayPal REST secret | _(empty → demo checkout)_ |

## Deploy anywhere else

Any host that runs Node works. Build once, then start:

```bash
npm run build      # installs deps + builds the client into client/dist
npm start          # Express serves API + client on $PORT
```

Set the env vars above in the host's dashboard. Give the SQLite file a path on
persistent storage.
