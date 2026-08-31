// paypal.js — PayPal Orders v2 (sandbox by default, live via PAYPAL_ENV=live)
const ENV = (process.env.PAYPAL_ENV || "sandbox").toLowerCase();
const CLIENT_ID = process.env.PAYPAL_CLIENT_ID || "";
const SECRET = process.env.PAYPAL_SECRET || "";
const BASE = ENV === "live" ? "https://api-m.paypal.com" : "https://api-m.sandbox.paypal.com";

export const paypalEnabled = () => Boolean(CLIENT_ID && SECRET);

export function paypalConfig() {
  return { enabled: paypalEnabled(), clientId: CLIENT_ID, env: ENV };
}

async function accessToken() {
  const auth = Buffer.from(`${CLIENT_ID}:${SECRET}`).toString("base64");
  const res = await fetch(`${BASE}/v1/oauth2/token`, {
    method: "POST",
    headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/x-www-form-urlencoded" },
    body: "grant_type=client_credentials",
  });
  if (!res.ok) throw new Error(`PayPal auth failed (${res.status})`);
  const data = await res.json();
  return data.access_token;
}

export async function createOrder({ amount, description, reference }) {
  const token = await accessToken();
  const res = await fetch(`${BASE}/v2/checkout/orders`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      intent: "CAPTURE",
      purchase_units: [{
        reference_id: reference,
        description: description?.slice(0, 127),
        amount: { currency_code: "USD", value: Number(amount).toFixed(2) },
      }],
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.message || "PayPal order creation failed");
  return data; // { id, status, ... }
}

export async function captureOrder(orderId) {
  const token = await accessToken();
  const res = await fetch(`${BASE}/v2/checkout/orders/${orderId}/capture`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.message || "PayPal capture failed");
  return data; // { id, status: 'COMPLETED', purchase_units: [...] }
}
