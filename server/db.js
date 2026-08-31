// db.js — SQLite data layer (better-sqlite3) + schema + seed
import Database from "better-sqlite3";
import bcrypt from "bcryptjs";
import { randomUUID } from "node:crypto";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { mkdirSync } from "node:fs";
import { DAY } from "./constants.js";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = process.env.DATABASE_FILE || join(__dirname, "data.db");
try { mkdirSync(dirname(FILE), { recursive: true }); } catch { /* ignore */ }

const sql = new Database(FILE);
sql.pragma("journal_mode = WAL");
sql.pragma("foreign_keys = ON");

sql.exec(`
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, name TEXT, email TEXT UNIQUE, pass TEXT,
  role TEXT, emailVerified INTEGER DEFAULT 1, createdAt INTEGER
);
CREATE TABLE IF NOT EXISTS businesses (
  id TEXT PRIMARY KEY, ownerEmail TEXT, name TEXT, type TEXT, tagline TEXT,
  description TEXT, address TEXT, phone TEXT, website TEXT, price TEXT,
  status TEXT, verified INTEGER, boostUntil INTEGER, boostTier INTEGER,
  rating REAL, reviews INTEGER, createdAt INTEGER, socials TEXT, accounts TEXT
);
CREATE TABLE IF NOT EXISTS ads (
  id TEXT PRIMARY KEY, businessId TEXT, plan TEXT, status TEXT,
  amount INTEGER, provider TEXT, orderId TEXT, createdAt INTEGER, expiresAt INTEGER
);
CREATE TABLE IF NOT EXISTS requests (
  id TEXT PRIMARY KEY, userId TEXT, ownerEmail TEXT, status TEXT,
  createdAt INTEGER, business TEXT
);
`);

const uid = (p) => `${p}_${randomUUID().slice(0, 8)}`;
const now = () => Date.now();

// ---- (de)serialization ----
const bizFromRow = (r) => r && {
  ...r, verified: !!r.verified,
  socials: JSON.parse(r.socials || "{}"), accounts: JSON.parse(r.accounts || "{}"),
};
const reqFromRow = (r) => r && { ...r, business: JSON.parse(r.business || "{}") };

const insertBiz = sql.prepare(`INSERT INTO businesses
  (id,ownerEmail,name,type,tagline,description,address,phone,website,price,status,verified,boostUntil,boostTier,rating,reviews,createdAt,socials,accounts)
  VALUES (@id,@ownerEmail,@name,@type,@tagline,@description,@address,@phone,@website,@price,@status,@verified,@boostUntil,@boostTier,@rating,@reviews,@createdAt,@socials,@accounts)`);

function bizParams(b) {
  return {
    id: b.id, ownerEmail: b.ownerEmail || null, name: b.name, type: b.type,
    tagline: b.tagline || "", description: b.description || "", address: b.address || "",
    phone: b.phone || "", website: b.website || "", price: b.price || "$$",
    status: b.status || "pending", verified: b.verified ? 1 : 0,
    boostUntil: b.boostUntil || 0, boostTier: b.boostTier || 0,
    rating: b.rating || 0, reviews: b.reviews || 0, createdAt: b.createdAt || now(),
    socials: JSON.stringify(b.socials || {}), accounts: JSON.stringify(b.accounts || {}),
  };
}

// ---- repositories ----
export const users = {
  byEmail: (email) => sql.prepare("SELECT * FROM users WHERE lower(email)=lower(?)").get(email),
  byId: (id) => sql.prepare("SELECT * FROM users WHERE id=?").get(id),
  all: () => sql.prepare("SELECT * FROM users ORDER BY createdAt").all(),
  create: (u) => { sql.prepare("INSERT INTO users (id,name,email,pass,role,emailVerified,createdAt) VALUES (@id,@name,@email,@pass,@role,@emailVerified,@createdAt)").run(u); return u; },
  setRole: (id, role) => sql.prepare("UPDATE users SET role=? WHERE id=?").run(role, id),
};

export const businesses = {
  all: () => sql.prepare("SELECT * FROM businesses").all().map(bizFromRow),
  approved: () => sql.prepare("SELECT * FROM businesses WHERE status='approved'").all().map(bizFromRow),
  byId: (id) => bizFromRow(sql.prepare("SELECT * FROM businesses WHERE id=?").get(id)),
  byOwner: (email) => sql.prepare("SELECT * FROM businesses WHERE lower(ownerEmail)=lower(?)").all(email).map(bizFromRow),
  create: (b) => { insertBiz.run(bizParams(b)); return businesses.byId(b.id); },
  save: (b) => {
    sql.prepare(`UPDATE businesses SET name=@name,type=@type,tagline=@tagline,description=@description,
      address=@address,phone=@phone,website=@website,price=@price,status=@status,verified=@verified,
      boostUntil=@boostUntil,boostTier=@boostTier,rating=@rating,reviews=@reviews,socials=@socials,accounts=@accounts
      WHERE id=@id`).run(bizParams(b));
    return businesses.byId(b.id);
  },
  remove: (id) => { sql.prepare("DELETE FROM ads WHERE businessId=?").run(id); sql.prepare("DELETE FROM businesses WHERE id=?").run(id); },
};

export const ads = {
  all: () => sql.prepare("SELECT * FROM ads").all(),
  byId: (id) => sql.prepare("SELECT * FROM ads WHERE id=?").get(id),
  active: () => sql.prepare("SELECT * FROM ads WHERE status='active' AND expiresAt>?").all(now()),
  create: (a) => { sql.prepare("INSERT INTO ads (id,businessId,plan,status,amount,provider,orderId,createdAt,expiresAt) VALUES (@id,@businessId,@plan,@status,@amount,@provider,@orderId,@createdAt,@expiresAt)").run(a); return a; },
  setStatus: (id, status, expiresAt) => sql.prepare("UPDATE ads SET status=?, expiresAt=? WHERE id=?").run(status, expiresAt, id),
};

export const requests = {
  all: () => sql.prepare("SELECT * FROM requests ORDER BY createdAt DESC").all().map(reqFromRow),
  byId: (id) => reqFromRow(sql.prepare("SELECT * FROM requests WHERE id=?").get(id)),
  pending: () => sql.prepare("SELECT * FROM requests WHERE status='pending'").all().map(reqFromRow),
  pendingByOwner: (email) => reqFromRow(sql.prepare("SELECT * FROM requests WHERE lower(ownerEmail)=lower(?) AND status='pending'").get(email)),
  create: (r) => { sql.prepare("INSERT INTO requests (id,userId,ownerEmail,status,createdAt,business) VALUES (@id,@userId,@ownerEmail,@status,@createdAt,@business)").run({ ...r, business: JSON.stringify(r.business) }); return r; },
  setStatus: (id, status) => sql.prepare("UPDATE requests SET status=? WHERE id=?").run(status, id),
};

export const helpers = { uid, now };

// ---- seed ----
export function seedIfEmpty() {
  const count = sql.prepare("SELECT COUNT(*) n FROM users").get().n;
  if (count > 0) return;
  runSeed();
}

export function reset() {
  sql.exec("DELETE FROM ads; DELETE FROM requests; DELETE FROM businesses; DELETE FROM users;");
  runSeed();
}

function runSeed() {
  const tx = sql.transaction(() => {
    users.create({ id: uid("usr"), name: "Admin", email: "admin@terra.local", pass: bcrypt.hashSync("admin123", 8), role: "admin", emailVerified: 1, createdAt: now() });
    const ownerEmail = "mara@studio.local";
    users.create({ id: uid("usr"), name: "Mara", email: ownerEmail, pass: bcrypt.hashSync("owner123", 8), role: "business", emailVerified: 1, createdAt: now() });

    const b = (o) => businesses.create(Object.assign({
      id: uid("biz"), ownerEmail, status: "approved", verified: true,
      boostUntil: 0, boostTier: 0, rating: 4.6, reviews: 24, createdAt: now(),
      socials: {}, accounts: {}, price: "$$",
    }, o));

    const seeded = [
      b({ name: "Olive & Ash", type: "food", tagline: "Slow food, warm room.", description: "Seasonal plates and natural wine in a quiet corner of the old quarter.", address: "14 Linden St, Riverside", phone: "+1 555 0110", website: "oliveandash.local", socials: { instagram: "oliveandash", tiktok: "oliveandash" }, accounts: { paypal: "oliveandash" }, rating: 4.8, reviews: 132, boostUntil: now() + 7 * DAY, boostTier: 3 }),
      b({ name: "Field Notes Coffee", type: "food", tagline: "Single origin, all day.", description: "Roastery and cafe. Beans, brews, and a small pantry.", address: "3 Mill Row, Riverside", website: "fieldnotes.local", socials: { instagram: "fieldnotescoffee" }, rating: 4.7, reviews: 88 }),
      b({ name: "Cedar Barbershop", type: "beauty", tagline: "Sharp, simple, on time.", description: "Cuts, fades, and hot-towel shaves. Walk-ins welcome.", address: "88 Oak Ave, Downtown", phone: "+1 555 0143", socials: { instagram: "cedarbarber" }, rating: 4.9, reviews: 210, boostUntil: now() + 14 * DAY, boostTier: 2 }),
      b({ name: "Green Room Plants", type: "home", tagline: "Grow something.", description: "Indoor plants, pots, and repotting workshops.", address: "22 Garden Ln, Uptown", socials: { instagram: "greenroomplants", facebook: "greenroomplants" }, rating: 4.6, reviews: 54, price: "$" }),
      b({ name: "Loom & Thread", type: "retail", tagline: "Made to last.", description: "Small-batch clothing and textiles from local makers.", address: "5 Weavers Ct, Old Town", website: "loomthread.local", socials: { instagram: "loomandthread" }, rating: 4.5, reviews: 41, price: "$$$" }),
      b({ name: "Northlight Studio", type: "arts", tagline: "Film & photo.", description: "Portrait, product, and event photography. Studio rental by the hour.", address: "9 Harbor Rd, Dockside", socials: { instagram: "northlightstudio", tiktok: "northlight" }, rating: 4.8, reviews: 67, boostUntil: now() + 4 * DAY, boostTier: 1 }),
      b({ name: "Bright Path Tutoring", type: "education", tagline: "Learn at your pace.", description: "Maths, science, and language tutoring for all ages.", address: "40 School St, Midtown", phone: "+1 555 0177", rating: 4.7, reviews: 39 }),
      b({ name: "Anchor Web Co.", type: "tech", tagline: "Sites that ship.", description: "Web design and development for small businesses.", website: "anchorweb.local", address: "Remote · Riverside", socials: { linkedin: "anchorweb" }, rating: 4.9, reviews: 28, price: "$$$" }),
      b({ name: "Willow Wellness", type: "health", tagline: "Rest & recover.", description: "Massage therapy, physio, and guided recovery sessions.", address: "17 Calm Way, Uptown", phone: "+1 555 0190", socials: { instagram: "willowwellness" }, rating: 4.8, reviews: 95 }),
      b({ name: "Stonemill Bakery", type: "food", tagline: "Bread, daily.", description: "Sourdough, pastries, and coffee from a wood-fired oven.", address: "2 Baker's Row, Old Town", socials: { instagram: "stonemill" }, rating: 4.7, reviews: 158, price: "$" }),
      b({ name: "Atlas Travel Co.", type: "travel", tagline: "Go further.", description: "Boutique trip planning and guided small-group tours.", website: "atlastravel.local", address: "11 Voyage St, Downtown", socials: { instagram: "atlastravel" }, rating: 4.6, reviews: 33, price: "$$$" }),
      b({ name: "Fix & Fettle", type: "services", tagline: "Done right.", description: "Home repairs, handywork, and small renovations.", address: "Mobile · Riverside", phone: "+1 555 0200", rating: 4.5, reviews: 47 }),
    ];

    ads.create({ id: uid("ad"), businessId: seeded[0].id, plan: "spotlight", status: "active", amount: 79, provider: "seed", orderId: null, createdAt: now(), expiresAt: now() + 30 * DAY });
    ads.create({ id: uid("ad"), businessId: seeded[2].id, plan: "boost", status: "active", amount: 29, provider: "seed", orderId: null, createdAt: now(), expiresAt: now() + 14 * DAY });
  });
  tx();
}

export default sql;
