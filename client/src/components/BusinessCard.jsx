import { useMeta } from "../state";
import { grad, boosted } from "../lib";
import { Heart, Star, Check } from "../icons";

export default function BusinessCard({ biz, onOpen }) {
  const { catLabel, catIcon } = useMeta();
  const city = (biz.address || "").split(",").slice(-1)[0].trim();
  return (
    <div className="biz" onClick={() => onOpen(biz)}>
      <div className="thumb" style={{ background: grad(biz.name) }}>
        {catIcon(biz.type)}
        <button className="heart" title="Save" onClick={(e) => e.stopPropagation()}><Heart size={16} /></button>
        {biz.verified && <span className="flag badge verified"><Check size={12} /> Verified</span>}
        {boosted(biz) && !biz.verified && <span className="flag badge boost">★ Boosted</span>}
      </div>
      <div className="body">
        <h3>{biz.name}</h3>
        <div className="cat-line">{catIcon(biz.type)} {catLabel(biz.type)}{city ? ` · ${city}` : ""}</div>
        <div className="foot">
          <span className="rate">
            <Star size={13} style={{ color: "var(--gold)" }} />
            {biz.rating ? biz.rating.toFixed(1) : "New"} <span className="muted">({biz.reviews})</span>
          </span>
          <span className="price">{biz.price || ""}</span>
        </div>
      </div>
    </div>
  );
}
