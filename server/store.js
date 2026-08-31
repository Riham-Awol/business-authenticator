// store.js — JSON-file persistence + seed data
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { randomUUID } from "node:crypto";
import bcrypt from "bcryptjs";

const __dirname = dirname(fileURLToPath(import.meta.url));
const FILE = join(__dirname, "data.json");

export const CATEGORIES = [
  { id: "food", label: "Food & Drink", icon: "🍴" },
  { id: "retail", label: "Retail", icon: "🛍️" },
  { id: "beauty", label: "Beauty", icon: "💈" },
  { id: "health", label: "Health", icon: "🌿" },
  { id: "services", label: "Services", icon: "🔧" },
  { id: "tech", label: "Tech", icon: "💻" },
  { id: "education", label: "Education", icon: "📚" },
  { id: "arts", label: "Arts", icon: "🎨" },
  { id: "home", label: "Home & Living", icon: "🏡" },
  { id: "travel", label: "Travel", icon: "✈️" },
];

export const AD_PLANS = [
  { id: "basic", label: "Basic", price: 9, days: 7, boost: 1, blurb: "7 days · standard slot" },
  { id: "boost", label: "Boost", price: 29, days: 14, boost: 2, blurb: "14 days · top of section" },
  { id: "spotlight", label: "Spotlight", price: 79, days: 30, boost: 3, blurb: "30 days · homepage feature" },
];

const uid = (p) => `${p}_${randomUUID().slice(0, 8)}`;
const now = () => Date.now();
const DAY = 864e5;

function seed() {
  const admin = {
    id: uid("usr"), name: "Admin", email: "admin@terra.local",
    pass: bcrypt.hashSync("admin123", 8), role: "admin", emailVerified: true, createdAt: now(),
  };
  const owner = {
    id: uid("usr"), name: "Mara", email: "mara@studio.local",
    pass: bcrypt.hashSync("owner123", 8), role: "business", emailVerified: true, createdAt: now(),
  };

  const b = (o) => Object.assign({
    id: uid("biz"), ownerEmail: owner.email, status: "approved", verified: true,
    boostUntil: 0, boostTier: 0, rating: 4.6, reviews: 24, createdAt: now(),
    socials: {}, accounts: {},
  }, o);

  const businesses = [
    b({ name: "Olive & Ash", type: "food", tagline: "Slow food, warm room.",
      description: "Seasonal plates and natural wine in a quiet corner of the old quarter.",
      address: "14 Linden St, Riverside", phone: "+1 555 0110", website: "oliveandash.local",
      socials: { instagram: "oliveandash", tiktok: "oliveandash" }, accounts: { paypal: "oliveandash" },
      rating: 4.8, reviews: 132, boostUntil: now() + 7 * DAY, boostTier: 3, price: "$$" }),
    b({ name: "Field Notes Coffee", type: "food", tagline: "Single origin, all day.",
      description: "Roastery and cafe. Beans, brews, and a small pantry.",
      address: "3 Mill Row, Riverside", website: "fieldnotes.local",
      socials: { instagram: "fieldnotescoffee" }, rating: 4.7, reviews: 88, price: "$$" }),
    b({ name: "Cedar Barbershop", type: "beauty", tagline: "Sharp, simple, on time.",
      description: "Cuts, fades, and hot-towel shaves. Walk-ins welcome.",
      address: "88 Oak Ave, Downtown", phone: "+1 555 0143",
      socials: { instagram: "cedarbarber" }, rating: 4.9, reviews: 210,
      boostUntil: now() + 14 * DAY, boostTier: 2, price: "$$" }),
    b({ name: "Green Room Plants", type: "home", tagline: "Grow something.",
      description: "Indoor plants, pots, and repotting workshops.",
      address: "22 Garden Ln, Uptown", socials: { instagram: "greenroomplants", facebook: "greenroomplants" },
      rating: 4.6, reviews: 54, price: "$" }),
    b({ name: "Loom & Thread", type: "retail", tagline: "Made to last.",
      description: "Small-batch clothing and textiles from local makers.",
      address: "5 Weavers Ct, Old Town", website: "loomthread.local",
      socials: { instagram: "loomandthread" }, rating: 4.5, reviews: 41, price: "$$$" }),
    b({ name: "Northlight Studio", type: "arts", tagline: "Film & photo.",
      description: "Portrait, product, and event photography. Studio rental by the hour.",
      address: "9 Harbor Rd, Dockside", socials: { instagram: "northlightstudio", tiktok: "northlight" },
      rating: 4.8, reviews: 67, boostUntil: now() + 4 * DAY, boostTier: 1, price: "$$" }),
    b({ name: "Bright Path Tutoring", type: "education", tagline: "Learn at your pace.",
      description: "Maths, science, and language tutoring for all ages.",
      address: "40 School St, Midtown", phone: "+1 555 0177", rating: 4.7, reviews: 39, price: "$$" }),
    b({ name: "Anchor Web Co.", type: "tech", tagline: "Sites that ship.",
      description: "Web design and development for small businesses.",
      website: "anchorweb.local", address: "Remote · Riverside",
      socials: { linkedin: "anchorweb" }, rating: 4.9, reviews: 28, price: "$$$" }),
    b({ name: "Willow Wellness", type: "health", tagline: "Rest & recover.",
      description: "Massage therapy, physio, and guided recovery sessions.",
      address: "17 Calm Way, Uptown", phone: "+1 555 0190",
      socials: { instagram: "willowwellness" }, rating: 4.8, reviews: 95, price: "$$" }),
    b({ name: "Stonemill Bakery", type: "food", tagline: "Bread, daily.",
      description: "Sourdough, pastries, and coffee from a wood-fired oven.",
      address: "2 Baker's Row, Old Town", socials: { instagram: "stonemill" },
      rating: 4.7, reviews: 158, price: "$" }),
    b({ name: "Atlas Travel Co.", type: "travel", tagline: "Go further.",
      description: "Boutique trip planning and guided small-group tours.",
      website: "atlastravel.local", address: "11 Voyage St, Downtown",
      socials: { instagram: "atlastravel" }, rating: 4.6, reviews: 33, price: "$$$" }),
    b({ name: "Fix & Fettle", type: "services", tagline: "Done right.",
      description: "Home repairs, handywork, and small renovations.",
      address: "Mobile · Riverside", phone: "+1 555 0200", rating: 4.5, reviews: 47, price: "$$" }),
  ];

  const ads = [
    { id: uid("ad"), businessId: businesses[0].id, plan: "spotlight", status: "active",
      amount: 79, createdAt: now(), expiresAt: now() + 30 * DAY },
    { id: uid("ad"), businessId: businesses[2].id, plan: "boost", status: "active",
      amount: 29, createdAt: now(), expiresAt: now() + 14 * DAY },
  ];

  return { users: [admin, owner], businesses, ads, requests: [] };
}

let data;

export function load() {
  if (existsSync(FILE)) {
    try { data = JSON.parse(readFileSync(FILE, "utf8")); return; } catch { /* fall through */ }
  }
  data = seed();
  save();
}

export function save() {
  writeFileSync(FILE, JSON.stringify(data, null, 2));
}

export function reset() { data = seed(); save(); }

export function db() { return data; }
export const helpers = { uid, now, DAY };
