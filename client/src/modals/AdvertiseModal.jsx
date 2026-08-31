import { useEffect, useRef, useState } from "react";
import { api } from "../api";
import { useAuth, useMeta, useUI } from "../state";
import AuthModal from "./AuthModal";
import BusinessRequestModal from "./BusinessRequestModal";

// Load the PayPal JS SDK once per client id.
let paypalPromise = null;
function loadPayPal(clientId) {
  if (window.paypal) return Promise.resolve(window.paypal);
  if (paypalPromise) return paypalPromise;
  paypalPromise = new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = `https://www.paypal.com/sdk/js?client-id=${encodeURIComponent(clientId)}&currency=USD`;
    s.onload = () => resolve(window.paypal);
    s.onerror = () => reject(new Error("Could not load PayPal."));
    document.head.appendChild(s);
  });
  return paypalPromise;
}

export default function AdvertiseModal({ businessId }) {
  const { user } = useAuth();
  const { adPlans } = useMeta();
  const { closeModal, openModal, toast } = useUI();
  const [mine, setMine] = useState(null);
  const [config, setConfig] = useState(null);
  const [sel, setSel] = useState({ biz: businessId || "", plan: "boost", card: "", exp: "", cvc: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const selRef = useRef(sel);
  selRef.current = sel;
  const ppRef = useRef(null);

  useEffect(() => {
    api("/config").then(setConfig).catch(() => setConfig({ paypal: { enabled: false } }));
    if (!user) return;
    api("/businesses/mine/list").then((d) => {
      const approved = d.businesses.filter((b) => b.status === "approved");
      setMine(approved);
      if (approved[0] && !sel.biz) setSel((s) => ({ ...s, biz: approved[0].id }));
    }).catch(() => setMine([]));
  }, [user]);

  const ppEnabled = config?.paypal?.enabled;

  // Render PayPal buttons when SDK + config + a business are ready.
  useEffect(() => {
    if (!ppEnabled || !mine || mine.length === 0 || !ppRef.current) return;
    let cancelled = false;
    loadPayPal(config.paypal.clientId).then((paypal) => {
      if (cancelled || !ppRef.current) return;
      ppRef.current.innerHTML = "";
      paypal.Buttons({
        style: { color: "gold", shape: "pill", label: "pay", height: 44 },
        createOrder: async () => {
          setErr("");
          const d = await api("/ads/paypal/order", { method: "POST", body: { businessId: selRef.current.biz, planId: selRef.current.plan } });
          return d.id;
        },
        onApprove: async (data) => {
          await api("/ads/paypal/capture", { method: "POST", body: { orderId: data.orderID, businessId: selRef.current.biz, planId: selRef.current.plan } });
          closeModal();
          toast("Paid with PayPal · ad pending review");
        },
        onError: () => setErr("Payment failed. Please try again."),
      }).render(ppRef.current);
    }).catch(() => setErr("PayPal is unavailable right now."));
    return () => { cancelled = true; };
  }, [ppEnabled, mine, config]);

  if (!user) {
    return (
      <>
        <div className="modal-head"><h2>Advertise on Terra</h2><button className="x" onClick={closeModal}>×</button></div>
        <div className="modal-body">
          <div className="hint warm">Sign in with a business account to advertise and boost your listing.</div>
          <button className="btn pri block mt" onClick={() => openModal(<AuthModal mode="signin" />, { sticky: true })}>Sign in</button>
        </div>
      </>
    );
  }

  if (mine && mine.length === 0) {
    return (
      <>
        <div className="modal-head"><h2>Advertise on Terra</h2><button className="x" onClick={closeModal}>×</button></div>
        <div className="modal-body">
          <div className="hint warm">You need a verified business before you can advertise.</div>
          <button className="btn pri block mt" onClick={() => openModal(<BusinessRequestModal />, { sticky: true })}>Authenticate a business</button>
        </div>
      </>
    );
  }

  async function payDemo() {
    setErr(""); setBusy(true);
    try {
      const p = adPlans.find((x) => x.id === sel.plan);
      await api("/ads", { method: "POST", body: { businessId: sel.biz, planId: sel.plan, card: sel.card } });
      closeModal();
      toast(`Paid $${p.price} · ad pending review`);
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  }

  return (
    <>
      <div className="modal-head">
        <div><h2>Advertise & boost</h2><div className="muted small" style={{ marginTop: 3 }}>Promote to the Featured rail</div></div>
        <button className="x" onClick={closeModal}>×</button>
      </div>
      <div className="modal-body">
        {err && <div className="err">{err}</div>}
        <label className="field"><span>Business</span>
          <select value={sel.biz} onChange={(e) => setSel({ ...sel, biz: e.target.value })}>
            {(mine || []).map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
        </label>

        <div className="tiny muted" style={{ textTransform: "uppercase", letterSpacing: ".08em", margin: "10px 0 8px" }}>Choose a plan</div>
        {adPlans.map((p) => (
          <label key={p.id} className={"plan-opt" + (sel.plan === p.id ? " on" : "")}>
            <div className="row center gap">
              <input type="radio" name="plan" checked={sel.plan === p.id} onChange={() => setSel({ ...sel, plan: p.id })} style={{ width: "auto" }} />
              <div><b>{p.label}</b> <span className="muted small">· {p.blurb}</span></div>
            </div>
            <b>${p.price}</b>
          </label>
        ))}

        {ppEnabled ? (
          <>
            <div className="tiny muted" style={{ textTransform: "uppercase", letterSpacing: ".08em", margin: "16px 0 10px" }}>
              Pay with PayPal {config.paypal.env === "sandbox" && <span className="badge pending" style={{ marginLeft: 6 }}>sandbox</span>}
            </div>
            <div ref={ppRef} />
            <div className="hint mt">Ads are admin-reviewed before going live.</div>
          </>
        ) : (
          <>
            <div className="tiny muted" style={{ textTransform: "uppercase", letterSpacing: ".08em", margin: "16px 0 8px" }}>Payment (demo)</div>
            <label className="field"><span>Card number</span>
              <input value={sel.card} onChange={(e) => setSel({ ...sel, card: e.target.value })} placeholder="4242 4242 4242 4242" />
            </label>
            <div className="row gap">
              <label className="field grow"><span>Expiry</span><input value={sel.exp} onChange={(e) => setSel({ ...sel, exp: e.target.value })} placeholder="12/28" /></label>
              <label className="field grow"><span>CVC</span><input value={sel.cvc} onChange={(e) => setSel({ ...sel, cvc: e.target.value })} placeholder="123" /></label>
            </div>
            <button className="btn pri block mt-s" disabled={busy} onClick={payDemo}>{busy ? "…" : "Pay & submit ad"}</button>
            <div className="hint mt">Demo checkout — add PayPal keys to enable real payments. No real charge.</div>
          </>
        )}
      </div>
    </>
  );
}
