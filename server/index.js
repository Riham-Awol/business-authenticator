// index.js — Terra API (Express + Postgres + PayPal)
import "dotenv/config";
import express from "express";
import cors from "cors";
import bcrypt from "bcryptjs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { existsSync } from "node:fs";

import { CATEGORIES, AD_PLANS, DAY, plan } from "./constants.js";
import { users, businesses, ads, requests, helpers, init, reset } from "./db.js";
import { sign, publicUser, authOptional, requireAuth, requireAdmin } from "./auth.js";
import { paypalConfig, paypalEnabled, createOrder, captureOrder } from "./paypal.js";

const { uid, now } = helpers;
const __dirname = dirname(fileURLToPath(import.meta.url));

// Wrap async route handlers so rejections become 500s instead of hanging.
const h = (fn) => (req, res) => Promise.resolve(fn(req, res)).catch((e) => {
  console.error(e);
  if (!res.headersSent) res.status(500).json({ error: "Server error." });
});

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
app.post("/api/auth/signup", h(async (req, res) => {
  const { name, email, password, role } = req.body || {};
  if (!name || !email || !password) return res.status(400).json({ error: "All fields are required." });
  if (await users.byEmail(email)) return res.status(409).json({ error: "Email already registered." });
  const user = await users.create({
    id: uid("usr"), name: name.trim(), email: email.trim(),
    pass: bcrypt.hashSync(password, 8),
    role: role === "business" ? "business" : "user", emailVerified: true, createdAt: now(),
  });
  res.json({ token: sign(user), user: publicUser(user), needsAuthentication: user.role === "business" });
}));

// Step 1: verify email + password.
app.post("/api/auth/verify", h(async (req, res) => {
  const { email, password } = req.body || {};
  const user = await users.byEmail(email);
  if (!user) return res.status(404).json({ error: "No account for that email." });
  if (!bcrypt.compareSync(password || "", user.pass)) return res.status(401).json({ error: "Wrong password." });
  const owned = await businesses.byOwner(user.email);
  const hasApproved = owned.some((b) => b.status === "approved");
  const pending = !!(await requests.pendingByOwner(user.email));
  res.json({
    token: sign(user), user: publicUser(user),
    needsAuthentication: user.role === "business" && !hasApproved,
    pendingAuthentication: pending,
  });
}));

app.get("/api/auth/me", requireAuth, (req, res) => res.json({ user: publicUser(req.user) }));

// ---------- businesses (public) ----------
app.get("/api/businesses", h(async (req, res) => {
  const { q = "", category = "all", sort = "featured" } = req.query;
  let list = await businesses.approved();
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
  res.json({ businesses: list.sort(sorters[sort] || sorters.featured) });
}));

app.get("/api/businesses/:id", h(async (req, res) => {
  const b = await businesses.byId(req.params.id);
  if (!b || b.status !== "approved") return res.status(404).json({ error: "Not found." });
  res.json({ business: b });
}));

app.get("/api/ads/active", h(async (_req, res) => {
  const active = await ads.active();
  const list = [];
  for (const a of active) {
    const business = await businesses.byId(a.businessId);
    if (business && business.status === "approved") list.push({ ...a, business });
  }
  res.json({ ads: list });
}));

// ---------- owner actions ----------
app.post("/api/businesses/request", requireAuth, h(async (req, res) => {
  const u = req.user;
  const body = req.body || {};
  if (!body.name || !String(body.name).trim()) return res.status(400).json({ error: "Business name is required." });
  if (await requests.pendingByOwner(u.email)) return res.status(409).json({ error: "You already have a pending request." });
  if (u.role !== "business") await users.setRole(u.id, "business");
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
  await requests.create(request);
  res.json({ request });
}));

app.get("/api/businesses/mine/list", requireAuth, h(async (req, res) => {
  const owned = await businesses.byOwner(req.user.email);
  const pend = await requests.pending();
  res.json({
    businesses: owned,
    pending: pend.filter((r) => r.ownerEmail.toLowerCase() === req.user.email.toLowerCase()),
  });
}));

// ---------- ads / payments ----------
async function ownsBusiness(user, businessId) {
  const biz = await businesses.byId(businessId);
  return biz && biz.ownerEmail && biz.ownerEmail.toLowerCase() === user.email.toLowerCase() ? biz : null;
}

// PayPal: create an order for a plan (returns { id } for the JS SDK).
app.post("/api/ads/paypal/order", requireAuth, h(async (req, res) => {
  if (!paypalEnabled()) return res.status(400).json({ error: "PayPal is not configured." });
  const { businessId, planId } = req.body || {};
  const biz = await ownsBusiness(req.user, businessId);
  if (!biz) return res.status(403).json({ error: "That is not your business." });
  const p = plan(planId);
  if (!p) return res.status(400).json({ error: "Unknown plan." });
  try {
    const order = await createOrder({ amount: p.price, description: `Terra ${p.label} ad — ${biz.name}`, reference: businessId });
    res.json({ id: order.id });
  } catch (e) { res.status(502).json({ error: e.message }); }
}));

// PayPal: capture an approved order, then create the ad (pending admin review).
app.post("/api/ads/paypal/capture", requireAuth, h(async (req, res) => {
  if (!paypalEnabled()) return res.status(400).json({ error: "PayPal is not configured." });
  const { orderId, businessId, planId } = req.body || {};
  const biz = await ownsBusiness(req.user, businessId);
  if (!biz) return res.status(403).json({ error: "That is not your business." });
  const p = plan(planId);
  if (!p) return res.status(400).json({ error: "Unknown plan." });
  try {
    const capture = await captureOrder(orderId);
    if (capture.status !== "COMPLETED") return res.status(402).json({ error: "Payment not completed." });
    const ad = await ads.create({ id: uid("ad"), businessId, plan: p.id, status: "pending", amount: p.price, provider: "paypal", orderId, createdAt: now(), expiresAt: now() + p.days * DAY });
    res.json({ ad });
  } catch (e) { res.status(502).json({ error: e.message }); }
}));

// Demo checkout fallback (used only when PayPal is not configured).
app.post("/api/ads", requireAuth, h(async (req, res) => {
  if (paypalEnabled()) return res.status(400).json({ error: "Use PayPal checkout." });
  const { businessId, planId, card } = req.body || {};
  const biz = await ownsBusiness(req.user, businessId);
  if (!biz) return res.status(403).json({ error: "That is not your business." });
  const p = plan(planId);
  if (!p) return res.status(400).json({ error: "Unknown plan." });
  if (!card || String(card).replace(/\s/g, "").length < 12) return res.status(400).json({ error: "Enter a card number." });
  const ad = await ads.create({ id: uid("ad"), businessId, plan: p.id, status: "pending", amount: p.price, provider: "demo", createdAt: now(), expiresAt: now() + p.days * DAY });
  res.json({ ad });
}));

// ---------- admin ----------
app.get("/api/admin/overview", requireAuth, requireAdmin, h(async (_req, res) => {
  const [allBiz, allAds, pend, allUsers] = await Promise.all([businesses.all(), ads.all(), requests.pending(), users.all()]);
  res.json({
    businesses: allBiz.filter((b) => b.status === "approved").length,
    verified: allBiz.filter((b) => b.verified).length,
    pending: pend.length,
    activeAds: allAds.filter((a) => a.status === "active" && a.expiresAt > now()).length,
    revenue: allAds.filter((a) => a.status !== "rejected" && a.provider !== "seed").reduce((s, a) => s + (a.amount || 0), 0),
    users: allUsers.length,
    pendingAds: allAds.filter((a) => a.status === "pending").length,
  });
}));

app.get("/api/admin/requests", requireAuth, requireAdmin, h(async (_req, res) => res.json({ requests: await requests.all() })));

app.post("/api/admin/requests/:id/:action", requireAuth, requireAdmin, h(async (req, res) => {
  const r = await requests.byId(req.params.id);
  if (!r) return res.status(404).json({ error: "Not found." });
  if (req.params.action === "approve") {
    await requests.setStatus(r.id, "approved");
    await businesses.create({ ...r.business, status: "approved", verified: true });
  } else {
    await requests.setStatus(r.id, "rejected");
  }
  res.json({ ok: true });
}));

app.get("/api/admin/businesses", requireAuth, requireAdmin, h(async (_req, res) => {
  const list = await businesses.all();
  res.json({ businesses: list.sort((a, b) => b.createdAt - a.createdAt) });
}));

app.post("/api/admin/businesses/:id/:action", requireAuth, requireAdmin, h(async (req, res) => {
  const act = req.params.action;
  if (act === "delete") { await businesses.remove(req.params.id); return res.json({ ok: true }); }
  const b = await businesses.byId(req.params.id);
  if (!b) return res.status(404).json({ error: "Not found." });
  if (act === "verify") { b.verified = !b.verified; if (b.verified) b.status = "approved"; }
  if (act === "boost") {
    const on = b.boostUntil > now();
    b.boostUntil = on ? 0 : now() + 14 * DAY;
    b.boostTier = on ? 0 : 2;
  }
  res.json({ ok: true, business: await businesses.save(b) });
}));

app.get("/api/admin/ads", requireAuth, requireAdmin, h(async (_req, res) => {
  const all = await ads.all();
  all.sort((a, b) => b.createdAt - a.createdAt);
  const list = [];
  for (const a of all) list.push({ ...a, business: await businesses.byId(a.businessId) });
  res.json({ ads: list });
}));

app.post("/api/admin/ads/:id/:action", requireAuth, requireAdmin, h(async (req, res) => {
  const a = await ads.byId(req.params.id);
  if (!a) return res.status(404).json({ error: "Not found." });
  if (req.params.action === "approve") {
    const p = plan(a.plan) || { days: 14, boost: 2 };
    const expiresAt = now() + p.days * DAY;
    await ads.setStatus(a.id, "active", expiresAt);
    const b = await businesses.byId(a.businessId);
    if (b) { b.boostUntil = expiresAt; b.boostTier = p.boost; await businesses.save(b); }
  } else {
    await ads.setStatus(a.id, "rejected", now());
  }
  res.json({ ok: true });
}));

app.get("/api/admin/users", requireAuth, requireAdmin, h(async (_req, res) => {
  const list = await users.all();
  res.json({ users: list.map(publicUser) });
}));

app.post("/api/admin/reset", requireAuth, requireAdmin, h(async (_req, res) => { await reset(); res.json({ ok: true }); }));

// ---------- serve built client in production ----------
const clientDist = join(__dirname, "..", "client", "dist");
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get(/^(?!\/api).*/, (_req, res) => res.sendFile(join(clientDist, "index.html")));
}

const PORT = process.env.PORT || 4000;
init()
  .then(() => app.listen(PORT, () => console.log(`Terra API on http://localhost:${PORT} · Postgres · PayPal ${paypalEnabled() ? paypalConfig().env : "disabled (demo checkout)"}`)))
  .catch((e) => { console.error("Failed to start:", e); process.exit(1); });
