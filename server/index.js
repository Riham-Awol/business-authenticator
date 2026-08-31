// index.js — Terra API (Express)
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { existsSync } from "node:fs";

import { load, save, reset, db, helpers, CATEGORIES, AD_PLANS } from "./store.js";
import { sign, publicUser, authOptional, requireAuth, requireAdmin } from "./auth.js";

const { uid, now, DAY } = helpers;
const __dirname = dirname(fileURLToPath(import.meta.url));

load();

const app = express();
app.use(cors());
app.use(express.json());
app.use(authOptional);

const findUser = (email) =>
  db().users.find((u) => u.email.toLowerCase() === String(email || "").toLowerCase());
const plan = (id) => AD_PLANS.find((p) => p.id === id);

// ---------- meta ----------
app.get("/api/meta", (_req, res) => res.json({ categories: CATEGORIES, adPlans: AD_PLANS }));

// ---------- auth ----------
app.post("/api/auth/signup", (req, res) => {
  const { name, email, password, role } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: "All fields are required." });
  if (findUser(email)) return res.status(409).json({ error: "Email already registered." });
  const user = {
    id: uid("usr"), name: name.trim(), email: email.trim(),
    pass: bcrypt.hashSync(password, 8),
    role: role === "business" ? "business" : "user",
    emailVerified: true, createdAt: now(),
  };
  db().users.push(user);
  save();
  res.json({ token: sign(user), user: publicUser(user), needsAuthentication: user.role === "business" });
});

// Step 1: verify email + password. Returns token and whether a business
// account still needs to submit an authentication request.
app.post("/api/auth/verify", (req, res) => {
  const { email, password } = req.body || {};
  const user = findUser(email);
  if (!user) return res.status(404).json({ error: "No account for that email." });
  if (!bcrypt.compareSync(password || "", user.pass)) return res.status(401).json({ error: "Wrong password." });

  const hasApproved = db().businesses.some(
    (b) => b.ownerEmail?.toLowerCase() === user.email.toLowerCase() && b.status === "approved"
  );
  const pending = db().requests.some(
    (r) => r.ownerEmail.toLowerCase() === user.email.toLowerCase() && r.status === "pending"
  );
  res.json({
    token: sign(user),
    user: publicUser(user),
    needsAuthentication: user.role === "business" && !hasApproved,
    pendingAuthentication: pending,
  });
});

app.get("/api/auth/me", requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

// ---------- businesses (public) ----------
app.get("/api/businesses", (req, res) => {
  const { q = "", category = "all", sort = "featured" } = req.query;
  let list = db().businesses.filter((b) => b.status === "approved");
  if (category !== "all") list = list.filter((b) => b.type === category);
  if (String(q).trim()) {
    const needle = String(q).toLowerCase();
    list = list.filter((b) =>
      [b.name, b.tagline, b.description, b.address, b.type].filter(Boolean).join(" ").toLowerCase().includes(needle)
    );
  }
  const boost = (b) => (b.boostUntil > now() ? b.boostTier : 0);
  const sorters = {
    featured: (a, b) => boost(b) - boost(a) || b.rating - a.rating,
    rating: (a, b) => b.rating - a.rating,
    reviews: (a, b) => b.reviews - a.reviews,
    newest: (a, b) => b.createdAt - a.createdAt,
    az: (a, b) => a.name.localeCompare(b.name),
  };
  list = [...list].sort(sorters[sort] || sorters.featured);
  res.json({ businesses: list });
});

app.get("/api/businesses/:id", (req, res) => {
  const b = db().businesses.find((x) => x.id === req.params.id && x.status === "approved");
  if (!b) return res.status(404).json({ error: "Not found." });
  res.json({ business: b });
});

// active ads joined with their business (for the featured rail)
app.get("/api/ads/active", (_req, res) => {
  const ads = db().ads
    .filter((a) => a.status === "active" && a.expiresAt > now())
    .map((a) => ({ ...a, business: db().businesses.find((b) => b.id === a.businessId) }))
    .filter((a) => a.business && a.business.status === "approved");
  res.json({ ads });
});

// ---------- owner actions ----------
// Step 2: a business account submits an authentication request.
app.post("/api/businesses/request", requireAuth, (req, res) => {
  const u = req.user;
  const body = req.body || {};
  if (!body.name || !String(body.name).trim()) return res.status(400).json({ error: "Business name is required." });
  if (db().requests.some((r) => r.ownerEmail.toLowerCase() === u.email.toLowerCase() && r.status === "pending"))
    return res.status(409).json({ error: "You already have a pending request." });

  if (u.role !== "business") { u.role = "business"; }
  const request = {
    id: uid("req"), userId: u.id, ownerEmail: u.email, status: "pending", createdAt: now(),
    business: {
      id: uid("biz"), ownerEmail: u.email, status: "pending", verified: false,
      boostUntil: 0, boostTier: 0, rating: 0, reviews: 0, createdAt: now(),
      name: String(body.name).trim(),
      type: body.type || "services",
      tagline: (body.tagline || "").trim(),
      description: (body.description || "").trim(),
      address: (body.address || "").trim(),
      phone: (body.phone || "").trim(),
      website: (body.website || "").trim(),
      price: body.price || "$$",
      socials: { instagram: (body.instagram || "").trim() },
      accounts: { payment: (body.payment || "").trim() },
    },
  };
  db().requests.push(request);
  save();
  res.json({ request });
});

app.get("/api/businesses/mine/list", requireAuth, (req, res) => {
  const email = req.user.email.toLowerCase();
  res.json({
    businesses: db().businesses.filter((b) => b.ownerEmail?.toLowerCase() === email),
    pending: db().requests.filter((r) => r.ownerEmail.toLowerCase() === email && r.status === "pending"),
  });
});

// Pay for an advertisement (demo checkout — no real charge).
app.post("/api/ads", requireAuth, (req, res) => {
  const { businessId, planId, card } = req.body || {};
  const biz = db().businesses.find((b) => b.id === businessId);
  if (!biz || biz.ownerEmail?.toLowerCase() !== req.user.email.toLowerCase())
    return res.status(403).json({ error: "That is not your business." });
  const p = plan(planId);
  if (!p) return res.status(400).json({ error: "Unknown plan." });
  if (!card || String(card).replace(/\s/g, "").length < 12) return res.status(400).json({ error: "Enter a card number." });
  const ad = {
    id: uid("ad"), businessId, plan: p.id, status: "pending", amount: p.price,
    createdAt: now(), expiresAt: now() + p.days * DAY,
  };
  db().ads.push(ad);
  save();
  res.json({ ad });
});

// ---------- admin ----------
app.get("/api/admin/overview", requireAuth, requireAdmin, (_req, res) => {
  const d = db();
  res.json({
    businesses: d.businesses.filter((b) => b.status === "approved").length,
    verified: d.businesses.filter((b) => b.verified).length,
    pending: d.requests.filter((r) => r.status === "pending").length,
    activeAds: d.ads.filter((a) => a.status === "active" && a.expiresAt > now()).length,
    revenue: d.ads.filter((a) => a.status !== "rejected").reduce((s, a) => s + (a.amount || 0), 0),
    users: d.users.length,
    pendingAds: d.ads.filter((a) => a.status === "pending").length,
  });
});

app.get("/api/admin/requests", requireAuth, requireAdmin, (_req, res) => res.json({ requests: db().requests }));

app.post("/api/admin/requests/:id/:action", requireAuth, requireAdmin, (req, res) => {
  const r = db().requests.find((x) => x.id === req.params.id);
  if (!r) return res.status(404).json({ error: "Not found." });
  if (req.params.action === "approve") {
    r.status = "approved";
    db().businesses.push({ ...r.business, status: "approved", verified: true });
  } else {
    r.status = "rejected";
  }
  save();
  res.json({ ok: true });
});

app.get("/api/admin/businesses", requireAuth, requireAdmin, (_req, res) =>
  res.json({ businesses: [...db().businesses].sort((a, b) => b.createdAt - a.createdAt) }));

app.post("/api/admin/businesses/:id/:action", requireAuth, requireAdmin, (req, res) => {
  const d = db();
  const b = d.businesses.find((x) => x.id === req.params.id);
  const act = req.params.action;
  if (act === "delete") {
    d.businesses = d.businesses.filter((x) => x.id !== req.params.id);
    d.ads = d.ads.filter((a) => a.businessId !== req.params.id);
    save();
    return res.json({ ok: true });
  }
  if (!b) return res.status(404).json({ error: "Not found." });
  if (act === "verify") { b.verified = !b.verified; if (b.verified) b.status = "approved"; }
  if (act === "boost") {
    const on = b.boostUntil > now();
    b.boostUntil = on ? 0 : now() + 14 * DAY;
    b.boostTier = on ? 0 : 2;
  }
  save();
  res.json({ ok: true, business: b });
});

app.get("/api/admin/ads", requireAuth, requireAdmin, (_req, res) => {
  const ads = [...db().ads].sort((a, b) => b.createdAt - a.createdAt)
    .map((a) => ({ ...a, business: db().businesses.find((x) => x.id === a.businessId) }));
  res.json({ ads });
});

app.post("/api/admin/ads/:id/:action", requireAuth, requireAdmin, (req, res) => {
  const a = db().ads.find((x) => x.id === req.params.id);
  if (!a) return res.status(404).json({ error: "Not found." });
  if (req.params.action === "approve") {
    a.status = "active";
    const p = plan(a.plan) || { days: 14, boost: 2 };
    a.expiresAt = now() + p.days * DAY;
    const b = db().businesses.find((x) => x.id === a.businessId);
    if (b) { b.boostUntil = a.expiresAt; b.boostTier = p.boost; }
  } else {
    a.status = "rejected";
    a.expiresAt = now();
  }
  save();
  res.json({ ok: true });
});

app.get("/api/admin/users", requireAuth, requireAdmin, (_req, res) =>
  res.json({ users: db().users.map(publicUser) }));

app.post("/api/admin/reset", requireAuth, requireAdmin, (_req, res) => { reset(); res.json({ ok: true }); });

// ---------- serve built client in production ----------
const clientDist = join(__dirname, "..", "client", "dist");
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(join(clientDist, "index.html")));
}

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Terra API on http://localhost:${PORT}`));
