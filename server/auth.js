// auth.js — JWT signing + auth middleware
import jwt from "jsonwebtoken";
import { db } from "./store.js";

const SECRET = process.env.JWT_SECRET || "terra-dev-secret-change-me";

export function sign(user) {
  return jwt.sign({ id: user.id, role: user.role, email: user.email }, SECRET, { expiresIn: "7d" });
}

export function publicUser(u) {
  if (!u) return null;
  const { pass, ...rest } = u;
  return rest;
}

export function authOptional(req, _res, next) {
  const h = req.headers.authorization || "";
  const token = h.startsWith("Bearer ") ? h.slice(7) : null;
  if (token) {
    try {
      const payload = jwt.verify(token, SECRET);
      req.user = db().users.find((u) => u.id === payload.id) || null;
    } catch { req.user = null; }
  }
  next();
}

export function requireAuth(req, res, next) {
  if (!req.user) return res.status(401).json({ error: "Sign in required." });
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== "admin") return res.status(403).json({ error: "Admin only." });
  next();
}
