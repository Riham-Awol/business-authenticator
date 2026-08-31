import { useMeta, useUI } from "../state";
import { grad, stars, boosted } from "../lib";
import { Check, Pin, Phone, Globe } from "../icons";

export default function BusinessModal({ biz }) {
  const { catLabel, catIcon } = useMeta();
  const { closeModal } = useUI();
  const socials = Object.entries(biz.socials || {}).filter(([, v]) => v);
  const accounts = Object.entries(biz.accounts || {}).filter(([, v]) => v);

  return (
    <div className="detail">
      <div className="cover" style={{ background: grad(biz.name) }}>{catIcon(biz.type)}</div>
      <div className="modal-head" style={{ paddingTop: 18 }}>
        <div>
          <div className="row center gap-s">
            <h2>{biz.name}</h2>
            {biz.verified && <span className="badge verified"><Check size={12} /> Verified</span>}
            {boosted(biz) && <span className="badge boost">★ Boosted</span>}
          </div>
          <div className="muted small" style={{ marginTop: 4 }}>
            {catIcon(biz.type)} {catLabel(biz.type)} · <span className="stars">{stars(biz.rating)}</span>{" "}
            {biz.rating ? biz.rating.toFixed(1) : "New"} ({biz.reviews}) {biz.price ? `· ${biz.price}` : ""}
          </div>
        </div>
        <button className="x" onClick={closeModal}>×</button>
      </div>
      <div className="modal-body">
        <p className="ink2">{biz.description || biz.tagline}</p>
        <div className="mt">
          {biz.address && <div className="kv"><div className="k row center gap-xs"><Pin size={15} /> Address</div><div>{biz.address}</div></div>}
          {biz.phone && <div className="kv"><div className="k row center gap-xs"><Phone size={15} /> Phone</div><div>{biz.phone}</div></div>}
          {biz.website && <div className="kv"><div className="k row center gap-xs"><Globe size={15} /> Website</div><div>{biz.website}</div></div>}
          {accounts.length > 0 && <div className="kv"><div className="k">Accounts</div><div>{accounts.map(([k, v]) => `${k}: ${v}`).join(" · ")}</div></div>}
        </div>
        {socials.length > 0 && (
          <div className="mt">
            <div className="tiny muted" style={{ textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 8 }}>Social</div>
            <div className="soc">{socials.map(([k, v]) => <a key={k}>{k} · @{v}</a>)}</div>
          </div>
        )}
        <button className="btn pri block mt-l" onClick={closeModal}>Close</button>
      </div>
    </div>
  );
}
