// db.js — Postgres data layer (pg) + schema + seed
import pg from "pg";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { DAY } from "./constants.js";

// Return BIGINT (int8) as a JS number — our values are ms-epoch, well under 2^53.
pg.types.setTypeParser(20, (v) => (v === null ? null : parseInt(v, 10)));

const { Pool } = pg;

const connectionString = process.env.DATABASE_URL || "postgres://postgres@127.0.0.1:5432/terra";
// Managed providers (Neon/Supabase/Render) require SSL; local sockets do not.
const needsSSL = /sslmode=require/.test(connectionString) ||
  (process.env.DATABASE_URL && !/localhost|127\.0\.0\.1/.test(connectionString) && process.env.PGSSL !== "disable");

export const pool = new Pool({
  connectionString,
  ssl: needsSSL ? { rejectUnauthorized: false } : false,
});

const q = (text, params) => pool.query(text, params);
const uid = (p) => `${p}_${randomUUID().slice(0, 8)}`;
const now = () => Date.now();

// ---- row -> object mappers (DB columns are snake/lowercase) ----
const userFromRow = (r) => r && {
  id: r.id, name: r.name, email: r.email, pass: r.pass, role: r.role,
  emailVerified: r.email_verified, createdAt: r.created_at,
};
const bizFromRow = (r) => r && {
  id: r.id, ownerEmail: r.owner_email, name: r.name, type: r.type, tagline: r.tagline,
  description: r.description, address: r.address, phone: r.phone, website: r.website,
  price: r.price, status: r.status, verified: r.verified, boostUntil: r.boost_until,
  boostTier: r.boost_tier, rating: r.rating, reviews: r.reviews, createdAt: r.created_at,
  socials: r.socials || {}, accounts: r.accounts || {},
};
const adFromRow = (r) => r && {
  id: r.id, businessId: r.business_id, plan: r.plan, status: r.status, amount: r.amount,
  provider: r.provider, orderId: r.order_id, createdAt: r.created_at, expiresAt: r.expires_at,
};
const reqFromRow = (r) => r && {
  id: r.id, userId: r.user_id, ownerEmail: r.owner_email, status: r.status,
  createdAt: r.created_at, business: r.business || {},
};

// ---- repositories (all async) ----
export const users = {
  async byEmail(email) { return userFromRow((await q("SELECT * FROM users WHERE lower(email)=lower($1)", [email])).rows[0]); },
  async byId(id) { return userFromRow((await q("SELECT * FROM users WHERE id=$1", [id])).rows[0]); },
  async all() { return (await q("SELECT * FROM users ORDER BY created_at")).rows.map(userFromRow); },
  async create(u) {
    await q(`INSERT INTO users (id,name,email,pass,role,email_verified,created_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7)`,
      [u.id, u.name, u.email, u.pass, u.role, !!u.emailVerified, u.createdAt]);
    return userFromRow({ id: u.id, name: u.name, email: u.email, pass: u.pass, role: u.role, email_verified: !!u.emailVerified, created_at: u.createdAt });
  },
  async setRole(id, role) { await q("UPDATE users SET role=$1 WHERE id=$2", [role, id]); },
};

const BIZ_COLS = "id,owner_email,name,type,tagline,description,address,phone,website,price,status,verified,boost_until,boost_tier,rating,reviews,created_at,socials,accounts";
const bizValues = (b) => [
  b.id, b.ownerEmail || null, b.name, b.type, b.tagline || "", b.description || "", b.address || "",
  b.phone || "", b.website || "", b.price || "$$", b.status || "pending", !!b.verified,
  b.boostUntil || 0, b.boostTier || 0, b.rating || 0, b.reviews || 0, b.createdAt || now(),
  JSON.stringify(b.socials || {}), JSON.stringify(b.accounts || {}),
];

export const businesses = {
  async all() { return (await q("SELECT * FROM businesses")).rows.map(bizFromRow); },
  async approved() { return (await q("SELECT * FROM businesses WHERE status='approved'")).rows.map(bizFromRow); },
  async byId(id) { return bizFromRow((await q("SELECT * FROM businesses WHERE id=$1", [id])).rows[0]); },
  async byOwner(email) { return (await q("SELECT * FROM businesses WHERE lower(owner_email)=lower($1)", [email])).rows.map(bizFromRow); },
  async create(b) {
    await q(`INSERT INTO businesses (${BIZ_COLS}) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)`, bizValues(b));
    return businesses.byId(b.id);
  },
  async save(b) {
    await q(`UPDATE businesses SET name=$2,type=$3,tagline=$4,description=$5,address=$6,phone=$7,
      website=$8,price=$9,status=$10,verified=$11,boost_until=$12,boost_tier=$13,rating=$14,
      reviews=$15,socials=$16,accounts=$17 WHERE id=$1`,
      [b.id, b.name, b.type, b.tagline || "", b.description || "", b.address || "", b.phone || "",
       b.website || "", b.price || "$$", b.status, !!b.verified, b.boostUntil || 0, b.boostTier || 0,
       b.rating || 0, b.reviews || 0, JSON.stringify(b.socials || {}), JSON.stringify(b.accounts || {})]);
    return businesses.byId(b.id);
  },
  async remove(id) {
    await q("DELETE FROM ads WHERE business_id=$1", [id]);
    await q("DELETE FROM businesses WHERE id=$1", [id]);
  },
};

export const ads = {
  async all() { return (await q("SELECT * FROM ads")).rows.map(adFromRow); },
  async byId(id) { return adFromRow((await q("SELECT * FROM ads WHERE id=$1", [id])).rows[0]); },
  async active() { return (await q("SELECT * FROM ads WHERE status='active' AND expires_at>$1", [now()])).rows.map(adFromRow); },
  async create(a) {
    await q(`INSERT INTO ads (id,business_id,plan,status,amount,provider,order_id,created_at,expires_at)
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
      [a.id, a.businessId, a.plan, a.status, a.amount, a.provider || null, a.orderId || null, a.createdAt, a.expiresAt]);
    return a;
  },
  async setStatus(id, status, expiresAt) { await q("UPDATE ads SET status=$1, expires_at=$2 WHERE id=$3", [status, expiresAt, id]); },
};

export const requests = {
  async all() { return (await q("SELECT * FROM requests ORDER BY created_at DESC")).rows.map(reqFromRow); },
  async byId(id) { return reqFromRow((await q("SELECT * FROM requests WHERE id=$1", [id])).rows[0]); },
  async pending() { return (await q("SELECT * FROM requests WHERE status='pending' ORDER BY created_at DESC")).rows.map(reqFromRow); },
  async pendingByOwner(email) { return reqFromRow((await q("SELECT * FROM requests WHERE lower(owner_email)=lower($1) AND status='pending' LIMIT 1", [email])).rows[0]); },
  async create(r) {
    await q(`INSERT INTO requests (id,user_id,owner_email,status,created_at,business)
      VALUES ($1,$2,$3,$4,$5,$6)`,
      [r.id, r.userId, r.ownerEmail, r.status, r.createdAt, JSON.stringify(r.business)]);
    return r;
  },
  async setStatus(id, status) { await q("UPDATE requests SET status=$1 WHERE id=$2", [status, id]); },
};

export const helpers = { uid, now };

// ---- schema + seed ----
export async function init() {
  await q(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY, name TEXT, email TEXT UNIQUE, pass TEXT,
      role TEXT, email_verified BOOLEAN DEFAULT TRUE, created_at BIGINT
    );
    CREATE TABLE IF NOT EXISTS businesses (
      id TEXT PRIMARY KEY, owner_email TEXT, name TEXT, type TEXT, tagline TEXT,
      description TEXT, address TEXT, phone TEXT, website TEXT, price TEXT,
      status TEXT, verified BOOLEAN, boost_until BIGINT, boost_tier INT,
      rating DOUBLE PRECISION, reviews INT, created_at BIGINT, socials JSONB, accounts JSONB
    );
    CREATE TABLE IF NOT EXISTS ads (
      id TEXT PRIMARY KEY, business_id TEXT, plan TEXT, status TEXT,
      amount INT, provider TEXT, order_id TEXT, created_at BIGINT, expires_at BIGINT
    );
    CREATE TABLE IF NOT EXISTS requests (
      id TEXT PRIMARY KEY, user_id TEXT, owner_email TEXT, status TEXT,
      created_at BIGINT, business JSONB
    );
  `);
  await seedIfEmpty();
}

export async function seedIfEmpty() {
  const { rows } = await q("SELECT COUNT(*)::int AS n FROM users");
  if (rows[0].n > 0) return;
  await runSeed();
}

export async function reset() {
  await q("TRUNCATE ads, requests, businesses, users");
  await runSeed();
}

async function runSeed() {
  await users.create({ id: uid("usr"), name: "Admin", email: "admin@terra.local", pass: bcrypt.hashSync("admin123", 8), role: "admin", emailVerified: true, createdAt: now() });
  const ownerEmail = "mara@studio.local";
  await users.create({ id: uid("usr"), name: "Mara", email: ownerEmail, pass: bcrypt.hashSync("owner123", 8), role: "business", emailVerified: true, createdAt: now() });

  const mk = (o) => Object.assign({
    id: uid("biz"), ownerEmail, status: "approved", verified: true,
    boostUntil: 0, boostTier: 0, rating: 4.6, reviews: 24, createdAt: now(),
    socials: {}, accounts: {}, price: "$$",
  }, o);

  const seed = [
    mk({ name: "Olive & Ash", type: "food", tagline: "Slow food, warm room.", description: "Seasonal plates and natural wine in a quiet corner of the old quarter.", address: "14 Linden St, Riverside", phone: "+1 555 0110", website: "oliveandash.local", socials: { instagram: "oliveandash", tiktok: "oliveandash" }, accounts: { paypal: "oliveandash" }, rating: 4.8, reviews: 132, boostUntil: now() + 7 * DAY, boostTier: 3 }),
    mk({ name: "Field Notes Coffee", type: "food", tagline: "Single origin, all day.", description: "Roastery and cafe. Beans, brews, and a small pantry.", address: "3 Mill Row, Riverside", website: "fieldnotes.local", socials: { instagram: "fieldnotescoffee" }, rating: 4.7, reviews: 88 }),
    mk({ name: "Cedar Barbershop", type: "beauty", tagline: "Sharp, simple, on time.", description: "Cuts, fades, and hot-towel shaves. Walk-ins welcome.", address: "88 Oak Ave, Downtown", phone: "+1 555 0143", socials: { instagram: "cedarbarber" }, rating: 4.9, reviews: 210, boostUntil: now() + 14 * DAY, boostTier: 2 }),
    mk({ name: "Green Room Plants", type: "home", tagline: "Grow something.", description: "Indoor plants, pots, and repotting workshops.", address: "22 Garden Ln, Uptown", socials: { instagram: "greenroomplants", facebook: "greenroomplants" }, rating: 4.6, reviews: 54, price: "$" }),
    mk({ name: "Loom & Thread", type: "retail", tagline: "Made to last.", description: "Small-batch clothing and textiles from local makers.", address: "5 Weavers Ct, Old Town", website: "loomthread.local", socials: { instagram: "loomandthread" }, rating: 4.5, reviews: 41, price: "$$$" }),
    mk({ name: "Northlight Studio", type: "arts", tagline: "Film & photo.", description: "Portrait, product, and event photography. Studio rental by the hour.", address: "9 Harbor Rd, Dockside", socials: { instagram: "northlightstudio", tiktok: "northlight" }, rating: 4.8, reviews: 67, boostUntil: now() + 4 * DAY, boostTier: 1 }),
    mk({ name: "Bright Path Tutoring", type: "education", tagline: "Learn at your pace.", description: "Maths, science, and language tutoring for all ages.", address: "40 School St, Midtown", phone: "+1 555 0177", rating: 4.7, reviews: 39 }),
    mk({ name: "Anchor Web Co.", type: "tech", tagline: "Sites that ship.", description: "Web design and development for small businesses.", website: "anchorweb.local", address: "Remote · Riverside", socials: { linkedin: "anchorweb" }, rating: 4.9, reviews: 28, price: "$$$" }),
    mk({ name: "Willow Wellness", type: "health", tagline: "Rest & recover.", description: "Massage therapy, physio, and guided recovery sessions.", address: "17 Calm Way, Uptown", phone: "+1 555 0190", socials: { instagram: "willowwellness" }, rating: 4.8, reviews: 95 }),
    mk({ name: "Stonemill Bakery", type: "food", tagline: "Bread, daily.", description: "Sourdough, pastries, and coffee from a wood-fired oven.", address: "2 Baker's Row, Old Town", socials: { instagram: "stonemill" }, rating: 4.7, reviews: 158, price: "$" }),
    mk({ name: "Atlas Travel Co.", type: "travel", tagline: "Go further.", description: "Boutique trip planning and guided small-group tours.", website: "atlastravel.local", address: "11 Voyage St, Downtown", socials: { instagram: "atlastravel" }, rating: 4.6, reviews: 33, price: "$$$" }),
    mk({ name: "Fix & Fettle", type: "services", tagline: "Done right.", description: "Home repairs, handywork, and small renovations.", address: "Mobile · Riverside", phone: "+1 555 0200", rating: 4.5, reviews: 47 }),
  ];
  for (const b of seed) await businesses.create(b);

  await ads.create({ id: uid("ad"), businessId: seed[0].id, plan: "spotlight", status: "active", amount: 79, provider: "seed", createdAt: now(), expiresAt: now() + 30 * DAY });
  await ads.create({ id: uid("ad"), businessId: seed[2].id, plan: "boost", status: "active", amount: 29, provider: "seed", createdAt: now(), expiresAt: now() + 14 * DAY });
}
