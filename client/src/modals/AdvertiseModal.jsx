import { useEffect, useState } from "react";
import { api } from "../api";
import { useAuth, useMeta, useUI } from "../state";
import AuthModal from "./AuthModal";
import BusinessRequestModal from "./BusinessRequestModal";

export default function AdvertiseModal({ businessId }) {
  const { user } = useAuth();
  const { adPlans } = useMeta();
  const { closeModal, openModal, toast } = useUI();
  const [mine, setMine] = useState(null);
  const [sel, setSel] = useState({ biz: businessId || "", plan: "boost", card: "", exp: "", cvc: "" });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user) return;
    api("/businesses/mine/list").then((d) => {
      const approved = d.businesses.filter((b) => b.status === "approved");
      setMine(approved);
      if (approved[0] && !sel.biz) setSel((s) => ({ ...s, biz: approved[0].id }));
    }).catch(() => setMine([]));
  }, [user]);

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

  async function pay() {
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

        <div className="tiny muted" style={{ textTransform: "uppercase", letterSpacing: ".08em", margin: "16px 0 8px" }}>Payment (demo)</div>
        <label className="field"><span>Card number</span>
          <input value={sel.card} onChange={(e) => setSel({ ...sel, card: e.target.value })} placeholder="4242 4242 4242 4242" />
        </label>
        <div className="row gap">
          <label className="field grow"><span>Expiry</span><input value={sel.exp} onChange={(e) => setSel({ ...sel, exp: e.target.value })} placeholder="12/28" /></label>
          <label className="field grow"><span>CVC</span><input value={sel.cvc} onChange={(e) => setSel({ ...sel, cvc: e.target.value })} placeholder="123" /></label>
        </div>
        <button className="btn pri block mt-s" disabled={busy} onClick={pay}>{busy ? "…" : "Pay & submit ad"}</button>
        <div className="hint mt">Ads are admin-reviewed before going live. No real charge is made.</div>
      </div>
    </>
  );
}
