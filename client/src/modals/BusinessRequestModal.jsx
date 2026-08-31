import { useState } from "react";
import { api } from "../api";
import { useMeta, useUI, useAuth } from "../state";

export default function BusinessRequestModal() {
  const { categories } = useMeta();
  const { closeModal, toast } = useUI();
  const { refresh } = useAuth();
  const [f, setF] = useState({
    name: "", type: "services", phone: "", tagline: "", description: "",
    address: "", website: "", price: "$$", instagram: "", payment: "",
  });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function submit() {
    setErr(""); setBusy(true);
    try {
      await api("/businesses/request", { method: "POST", body: f });
      await refresh();
      closeModal();
      toast("Submitted for verification ✓");
    } catch (e) { setErr(e.message); }
    finally { setBusy(false); }
  }

  return (
    <>
      <div className="modal-head">
        <div>
          <h2>Authenticate business</h2>
          <div className="muted small" style={{ marginTop: 3 }}>Step 2 · an admin verifies real businesses</div>
        </div>
        <button className="x" onClick={closeModal}>×</button>
      </div>
      <div className="modal-body">
        <div className="steps"><div className="step on" /><div className="step on" /></div>
        {err && <div className="err">{err}</div>}

        <label className="field"><span>Business name</span>
          <input value={f.name} onChange={set("name")} placeholder="e.g. Olive & Ash" />
        </label>
        <div className="row gap">
          <label className="field grow"><span>Category</span>
            <select value={f.type} onChange={set("type")}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>
          <label className="field grow"><span>Price</span>
            <select value={f.price} onChange={set("price")}>
              <option>$</option><option>$$</option><option>$$$</option>
            </select>
          </label>
        </div>
        <label className="field"><span>Tagline</span>
          <input value={f.tagline} onChange={set("tagline")} maxLength={60} placeholder="A few words" />
        </label>
        <label className="field"><span>Description</span>
          <textarea value={f.description} onChange={set("description")} placeholder="What you do" />
        </label>
        <div className="row gap">
          <label className="field grow"><span>Address</span>
            <input value={f.address} onChange={set("address")} placeholder="Street, city" />
          </label>
          <label className="field grow"><span>Phone</span>
            <input value={f.phone} onChange={set("phone")} placeholder="+1 …" />
          </label>
        </div>
        <div className="row gap">
          <label className="field grow"><span>Website</span>
            <input value={f.website} onChange={set("website")} placeholder="site.com" />
          </label>
          <label className="field grow"><span>Instagram</span>
            <input value={f.instagram} onChange={set("instagram")} placeholder="handle" />
          </label>
        </div>
        <button className="btn pri block mt-s" disabled={busy} onClick={submit}>
          {busy ? "…" : "Submit for verification"}
        </button>
        <div className="hint mt">We review every submission by hand to keep the directory legit.</div>
      </div>
    </>
  );
}
