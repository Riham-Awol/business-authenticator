// index.js — Terra API (Express + SQLite + PayPal)
import "dotenv/config";
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { existsSync } from "node:fs";

import { CATEGORIES, AD_PLANS, DAY, plan } from "./constants.js";
import { users, businesses, ads, requests, helpers, seedIfEmpty, reset } from "./db.js";
import { sign, publicUser, authOptional, requireAuth, requireAdmin } from "./auth.js";
import { paypalConfig, paypalEnabled, createOrder, captureOrder } from "./paypal.js";

const { uid, now } = helpers;
const __dirname = dirname(fileURLToPath(import.meta.url));

seedIfEmpty();

const app = express();
app.use(cors());
app.use(express.json());
app.use(authOptional);

// ---------- meta / health / config ----------
app.get("/api/health", (_req, res) => res.json({ ok: true, ts: now() }));
app.get("/api/meta", (_req, res) => res.json({ categories: CATEGORIES, adPlans: AD_PLANS }));
app.get("/api/config", (_req, res) => {
  const pp = paypalConfig();
  res.json({ paypal: { enabled: pp.enabled, clientId: pp.clientId, env: pp.env } });
});

// ---------- auth ----------
app.post("/api/auth/signup", (req, res) => {
  const { name, email, password, role } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: "All fields are required." });
  if (users.byEmail(email)) return res.status(409).json({ error: "Email already registered." });
  const user = users.create({
    id: uid("usr"), name: name.trim(), email: email.trim(),
    pass: bcrypt.hashSync(password, 8),
    role: role === "business" ? "business" : "user", emailVerified: 1, createdAt: now(),
  });
  res.json({ token: sign(user), user: publicUser(user), needsAuthentication: user.role === "business" });
});

// Step 1: verify email + password.
app.post("/api/auth/verify", (req, res) => {
  const { email, password } = req.body || {};
  const user = users.byEmail(email);
  if (!user) return res.status(404).json({ error: "No account for that email." });
  if (!bcrypt.compareSync(password || "", user.pass)) return res.status(401).json({ error: "Wrong password." });
  const owned = businesses.byOwner(user.email);
  const hasApproved = owned.some((b) => b.status === "approved");
  const pending = !!requests.pendingByOwner(user.email);
  res.json({
    token: sign(user), user: publicUser(user),
    needsAuthentication: user.role === "business" && !hasApproved,
    pendingAuthentication: pending,
  });
});

app.get("/api/auth/me", requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

// ---------- businesses (public) ----------
app.get("/api/businesses", (req, res) => {
  const { q = "", category = "all", sort = "featured" } = req.query;
  let list = businesses.approved();
  if (category !== "all") list = list.filter((b) => b.type === category);
  if (String(q).trim()) {
    const needle = String(q).toLowerCase();
    list = list.filter((b) => [b.name, b.tagline, b.description, b.address, b.type].filter(Boolean).join(" ").toLowerCase().includes(needle));
  }
  const boost = (b) => (b.boostUntil > now() ? b.boostTier : 0);
  const sorters = {
    featured: (a, b) => boost(b) - boost(a) || b.rating - a.rating,
    rating: (a, b) => b.rating - a.rating,
    reviews: (a, b) => b.reviews - a.reviews,
    newest: (a, b) => b.createdAt - a.createdAt,
    az: (a, b) => a.name.localeCompare(b.name),
  };
  res.json({ businesses: [...list].sort(sorters[sort] || sorters.featured) });
});

app.get("/api/businesses/:id", (req, res) => {
  const b = businesses.byId(req.params.id);
  if (!b || b.status !== "approved") return res.status(404).json({ error: "Not found." });
  res.json({ business: b });
});

app.get("/api/ads/active", (_req, res) => {
  const list = ads.active()
    .map((a) => ({ ...a, business: businesses.byId(a.businessId) }))
    .filter((a) => a.business && a.business.status === "approved");
  res.json({ ads: list });
});

// ---------- owner actions ----------
app.post("/api/businesses/request", requireAuth, (req, res) => {
  const u = req.user;
  const body = req.body || {};
  if (!body.name || !String(body.name).trim()) return res.status(400).json({ error: "Business name is required." });
  if (requests.pendingByOwner(u.email)) return res.status(409).json({ error: "You already have a pending request." });
  if (u.role !== "business") users.setRole(u.id, "business");
  const request = {
    id: uid("req"), userId: u.id, ownerEmail: u.email, status: "pending", createdAt: now(),
    business: {
      id: uid("biz"), ownerEmail: u.email, status: "pending", verified: false,
      boostUntil: 0, boostTier: 0, rating: 0, reviews: 0, createdAt: now(),
      name: String(body.name).trim(), type: body.type || "services",
      tagline: (body.tagline || "").trim(), description: (body.description || "").trim(),
      address: (body.address || "").trim(), phone: (body.phone || "").trim(),
      website: (body.website || "").trim(), price: body.price || "$$",
      socials: { instagram: (body.instagram || "").trim() },
      accounts: { payment: (body.payment || "").trim() },
    },
  };
  requests.create(request);
  res.json({ request });
});

app.get("/api/businesses/mine/list", requireAuth, (req, res) => {
  res.json({
    businesses: businesses.byOwner(req.user.email),
    pending: requests.pending().filter((r) => r.ownerEmail.toLowerCase() === req.user.email.toLowerCase()),
  });
});

// ---------- ads / payments ----------
function ownsBusiness(user, businessId) {
  const biz = businesses.byId(businessId);
  return biz && biz.ownerEmail && biz.ownerEmail.toLowerCase() === user.email.toLowerCase() ? biz : null;
}

// PayPal: create an order for a plan (returns { id } for the JS SDK).
app.post("/api/ads/paypal/order", requireAuth, async (req, res) => {
  if (!paypalEnabled()) return res.status(400).json({ error: "PayPal is not configured." });
  const { businessId, planId } = req.body || {};
  const biz = ownsBusiness(req.user, businessId);
  if (!biz) return res.status(403).json({ error: "That is not your business." });
  const p = plan(planId);
  if (!p) return res.status(400).json({ error: "Unknown plan." });
  try {
    const order = await createOrder({ amount: p.price, description: `Terra ${p.label} ad — ${biz.name}`, reference: businessId });
    res.json({ id: order.id });
  } catch (e) { res.status(502).json({ error: e.message }); }
});

// PayPal: capture an approved order, then create the ad (pending admin review).
app.post("/api/ads/paypal/capture", requireAuth, async (req, res) => {
  if (!paypalEnabled()) return res.status(400).json({ error: "PayPal is not configured." });
  const { orderId, businessId, planId } = req.body || {};
  const biz = ownsBusiness(req.user, businessId);
  if (!biz) return res.status(403).json({ error: "That is not your business." });
  const p = plan(planId);
  if (!p) return res.status(400).json({ error: "Unknown plan." });
  try {
    const capture = await captureOrder(orderId);
    if (capture.status !== "COMPLETED") return res.status(402).json({ error: "Payment not completed." });
    const ad = ads.create({ id: uid("ad"), businessId, plan: p.id, status: "pending", amount: p.price, provider: "paypal", orderId, createdAt: now(), expiresAt: now() + p.days * DAY });
    res.json({ ad });
  } catch (e) { res.status(502).json({ error: e.message }); }
});

// Demo checkout fallback (used only when PayPal is not configured).
app.post("/api/ads", requireAuth, (req, res) => {
  if (paypalEnabled()) return res.status(400).json({ error: "Use PayPal checkout." });
  const { businessId, planId, card } = req.body || {};
  const biz = ownsBusiness(req.user, businessId);
  if (!biz) return res.status(403).json({ error: "That is not your business." });
  const p = plan(planId);
  if (!p) return res.status(400).json({ error: "Unknown plan." });
  if (!card || String(card).replace(/\s/g, "").length < 12) return res.status(400).json({ error: "Enter a card number." });
  const ad = ads.create({ id: uid("ad"), businessId, plan: p.id, status: "pending", amount: p.price, provider: "demo", orderId: null, createdAt: now(), expiresAt: now() + p.days * DAY });
  res.json({ ad });
});

// ---------- admin ----------
app.get("/api/admin/overview", requireAuth, requireAdmin, (_req, res) => {
  const allBiz = businesses.all();
  const allAds = ads.all();
  res.json({
    businesses: allBiz.filter((b) => b.status === "approved").length,
    verified: allBiz.filter((b) => b.verified).length,
    pending: requests.pending().length,
    activeAds: allAds.filter((a) => a.status === "active" && a.expiresAt > now()).length,
    revenue: allAds.filter((a) => a.status !== "rejected" && a.provider !== "seed").reduce((s, a) => s + (a.amount || 0), 0),
    users: users.all().length,
    pendingAds: allAds.filter((a) => a.status === "pending").length,
  });
});

app.get("/api/admin/requests", requireAuth, requireAdmin, (_req, res) => res.json({ requests: requests.all() }));

app.post("/api/admin/requests/:id/:action", requireAuth, requireAdmin, (req, res) => {
  const r = requests.byId(req.params.id);
  if (!r) return res.status(404).json({ error: "Not found." });
  if (req.params.action === "approve") {
    requests.setStatus(r.id, "approved");
    businesses.create({ ...r.business, status: "approved", verified: true });
  } else {
    requests.setStatus(r.id, "rejected");
  }
  res.json({ ok: true });
});

app.get("/api/admin/businesses", requireAuth, requireAdmin, (_req, res) =>
  res.json({ businesses: businesses.all().sort((a, b) => b.createdAt - a.createdAt) }));

app.post("/api/admin/businesses/:id/:action", requireAuth, requireAdmin, (req, res) => {
  const act = req.params.action;
  if (act === "delete") { businesses.remove(req.params.id); return res.json({ ok: true }); }
  const b = businesses.byId(req.params.id);
  if (!b) return res.status(404).json({ error: "Not found." });
  if (act === "verify") { b.verified = !b.verified; if (b.verified) b.status = "approved"; }
  if (act === "boost") {
    const on = b.boostUntil > now();
    b.boostUntil = on ? 0 : now() + 14 * DAY;
    b.boostTier = on ? 0 : 2;
  }
  res.json({ ok: true, business: businesses.save(b) });
});

app.get("/api/admin/ads", requireAuth, requireAdmin, (_req, res) => {
  const list = ads.all().sort((a, b) => b.createdAt - a.createdAt)
    .map((a) => ({ ...a, business: businesses.byId(a.businessId) }));
  res.json({ ads: list });
});

app.post("/api/admin/ads/:id/:action", requireAuth, requireAdmin, (req, res) => {
  const a = ads.byId(req.params.id);
  if (!a) return res.status(404).json({ error: "Not found." });
  if (req.params.action === "approve") {
    const p = plan(a.plan) || { days: 14, boost: 2 };
    const expiresAt = now() + p.days * DAY;
    ads.setStatus(a.id, "active", expiresAt);
    const b = businesses.byId(a.businessId);
    if (b) { b.boostUntil = expiresAt; b.boostTier = p.boost; businesses.save(b); }
  } else {
    ads.setStatus(a.id, "rejected", now());
  }
  res.json({ ok: true });
});

app.get("/api/admin/users", requireAuth, requireAdmin, (_req, res) => res.json({ users: users.all().map(publicUser) }));
app.post("/api/admin/reset", requireAuth, requireAdmin, (_req, res) => { reset(); res.json({ ok: true }); });

// ---------- serve built client in production ----------
const clientDist = join(__dirname, "..", "client", "dist");
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(join(clientDist, "index.html")));
}

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Terra API on http://localhost:${PORT} · PayPal ${paypalEnabled() ? paypalConfig().env : "disabled (demo checkout)"}`));
