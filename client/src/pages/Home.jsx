import { useEffect, useMemo, useRef, useState } from "react";
import { api } from "../api";
import { useMeta, useUI } from "../state";
import { grad, boosted } from "../lib";
import Header from "../components/Header";
import Footer from "../components/Footer";
import BusinessCard from "../components/BusinessCard";
import BusinessModal from "../modals/BusinessModal";
import AdvertiseModal from "../modals/AdvertiseModal";
import { Search, ArrowRight, Truck, Shield, Refresh, Headset, Sparkle, Mail, Check, Star, Leaf } from "../icons";

const SORTS = [
  ["featured", "Featured"], ["rating", "Top rated"], ["reviews", "Most reviewed"],
  ["newest", "Newest"], ["az", "A–Z"],
];

export default function Home() {
  const { categories, catLabel, catIcon } = useMeta();
  const { openModal } = useUI();
  const [all, setAll] = useState([]);
  const [featured, setFeatured] = useState([]);
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("all");
  const [sort, setSort] = useState("featured");
  const dq = useDebounce(q, 250);

  useEffect(() => {
    api("/businesses?sort=newest").then((d) => setAll(d.businesses)).catch(() => {});
    api("/ads/active").then((d) => setFeatured(d.ads)).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    const params = new URLSearchParams({ q: dq, category: cat, sort });
    api("/businesses?" + params).then((d) => setResults(d.businesses)).catch(() => {}).finally(() => setLoading(false));
  }, [dq, cat, sort]);

  const counts = useMemo(() => {
    const m = {};
    all.forEach((b) => { m[b.type] = (m[b.type] || 0) + 1; });
    return m;
  }, [all]);

  const filtering = q.trim() || cat !== "all";
  const openBiz = (b) => openModal(<BusinessModal biz={b} />, { wide: true });
  const spotlight = featured[0]?.business || all.find((b) => boosted(b)) || all[0];

  const goResults = () => document.getElementById("new")?.scrollIntoView({ behavior: "smooth" });

  return (
    <>
      <Header />
      <main id="top">
        {/* ---------- hero ---------- */}
        <section className="hero">
          <div className="wrap hero-grid">
            <div>
              <div className="eyebrow">New season directory</div>
              <h1 className="mt-s">Live Local.<br /><span className="accent">Beautifully.</span></h1>
              <p className="sub">A small, hand-verified directory of real makers and shops — search, browse by trade, reach them directly.</p>
              <div className="searchrow mt-l" style={{ maxWidth: 460 }}>
                <div className="row center gap-s" style={{ background: "var(--paper)", border: "1px solid var(--line-2)", borderRadius: 999, padding: "6px 6px 6px 18px", boxShadow: "var(--shadow-sm)" }}>
                  <Search size={18} style={{ color: "var(--muted)" }} />
                  <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && goResults()}
                    placeholder="Search businesses, trades, places…"
                    style={{ border: "none", background: "transparent", boxShadow: "none", padding: "8px 0" }} />
                  <button className="btn pri" onClick={goResults}>Search</button>
                </div>
              </div>
              <div className="trust">
                <Trust icon={<Shield size={19} />} title="Hand-verified" sub="Reviewed by us" />
                <Trust icon={<Star size={17} />} title="Trusted makers" sub="Real reputations" />
                <Trust icon={<Refresh size={19} />} title="Always fresh" sub="New every week" />
                <Trust icon={<Headset size={19} />} title="Local first" sub="Near you" />
              </div>
            </div>

            <div className="hero-visual">
              <div className="hero-emoji">{spotlight ? catIcon(spotlight.type) : "🌿"}</div>
              {spotlight && (
                <div className="float-card">
                  <div className="fc-thumb" style={{ background: grad(spotlight.name) }}>{catIcon(spotlight.type)}</div>
                  <div className="row between center">
                    <h4>{spotlight.name}</h4>
                    {spotlight.verified && <Check size={15} style={{ color: "var(--forest)" }} />}
                  </div>
                  <div className="price">{catLabel(spotlight.type)}</div>
                  <button className="btn pri block sm" style={{ marginTop: 10 }} onClick={() => openBiz(spotlight)}>View</button>
                </div>
              )}
            </div>
          </div>
        </section>

        {/* ---------- categories ---------- */}
        <section className="wrap" id="categories">
          <div className="panel cat-panel">
            <div className="section-head" style={{ marginBottom: 14 }}>
              <div><div className="eyebrow">Explore</div><h2 style={{ fontSize: 26 }}>Browse by Category</h2></div>
              <a className="link-arrow" onClick={() => { setCat("all"); goResults(); }}>Browse all <ArrowRight size={16} /></a>
            </div>
            <div className="cats">
              {categories.map((c) => (
                <div key={c.id} className={"cat" + (cat === c.id ? " on" : "")} onClick={() => { setCat(c.id); goResults(); }} style={{ cursor: "pointer" }}>
                  <div className="disc" style={{ background: grad(c.label) }}>{c.icon}</div>
                  <b>{c.label}</b>
                  <span>{counts[c.id] || 0} listed</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ---------- featured (sponsored) ---------- */}
        {featured.length > 0 && (
          <section className="wrap mt-xl">
            <div className="section-head">
              <div><div className="eyebrow">Sponsored</div><h2>Featured</h2></div>
              <a className="link-arrow" onClick={() => openModal(<AdvertiseModal />)}>Advertise <ArrowRight size={16} /></a>
            </div>
            <div className="grid" style={{ gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))" }}>
              {featured.map((ad) => (
                <div key={ad.id} className="biz" onClick={() => openBiz(ad.business)}>
                  <div className="thumb" style={{ background: grad(ad.business.name + "ad"), height: 150 }}>
                    {catIcon(ad.business.type)}
                    <span className="flag badge boost">★ {cap(ad.plan)}</span>
                  </div>
                  <div className="body">
                    <h3>{ad.business.name}</h3>
                    <div className="cat-line">{ad.business.tagline || catLabel(ad.business.type)}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ---------- promo banner ---------- */}
        <section className="wrap">
          <div className="promo">
            <div className="left">
              <div className="eyebrow"><Sparkle size={14} style={{ verticalAlign: -2 }} /> For business owners</div>
              <h2>Get seen. Get booked.</h2>
              <p>List your business, earn the verified badge, then boost into the Featured rail.</p>
              <button className="btn light" onClick={() => openModal(<AdvertiseModal />)} style={{ alignSelf: "flex-start" }}>
                Advertise <ArrowRight size={16} className="arrow" />
              </button>
            </div>
            <div className="right">
              <div className="circle"><div><div className="big">40%</div><div style={{ fontSize: 12 }}>MORE REACH</div></div></div>
            </div>
          </div>
        </section>

        {/* ---------- directory results ---------- */}
        <section className="wrap mt-xl" id="new">
          <div className="section-head">
            <div>
              <div className="eyebrow">{filtering ? "Results" : "Fresh finds"}</div>
              <h2>{filtering ? `${results.length} ${results.length === 1 ? "match" : "matches"}` : "New on Terra"}</h2>
            </div>
            <div className="row center gap-s">
              <span className="muted small">Sort</span>
              <select value={sort} onChange={(e) => setSort(e.target.value)} style={{ width: "auto", borderRadius: 999, padding: "8px 32px 8px 14px", fontSize: 13 }}>
                {SORTS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
          </div>

          <div className="row wrapf gap-s" style={{ marginBottom: 22 }}>
            <button className={"chip" + (cat === "all" ? " on" : "")} onClick={() => setCat("all")}>All</button>
            {categories.map((c) => (
              <button key={c.id} className={"chip" + (cat === c.id ? " on" : "")} onClick={() => setCat(c.id)}>{c.icon} {c.label}</button>
            ))}
          </div>

          {loading ? <div className="spin" /> :
            results.length ? (
              <div className="grid">{results.map((b) => <BusinessCard key={b.id} biz={b} onOpen={openBiz} />)}</div>
            ) : (
              <div className="empty"><div className="big">🍃</div>Nothing here yet. Try another search or category.</div>
            )}
        </section>

        {/* ---------- newsletter ---------- */}
        <section className="wrap">
          <div className="news">
            <div>
              <div className="ic"><Mail size={24} /></div>
              <h2>Join the Terra Circle</h2>
              <p>Be first to see new verified businesses and local finds.</p>
            </div>
            <form onSubmit={(e) => { e.preventDefault(); openModal(<div className="modal-body tc"><div className="empty"><div className="big">✓</div>Thanks — you're on the list.</div></div>); }}>
              <input placeholder="Enter your email" type="email" required />
              <button className="btn pri" type="submit">Subscribe</button>
            </form>
          </div>
        </section>

        {/* ---------- values ---------- */}
        <section className="wrap">
          <div className="values">
            <Value icon={<Shield size={26} />} title="Quality you can trust" p="Every listing is human-reviewed." />
            <Value icon={<Headset size={26} />} title="Here to help" p="Support whenever you need it." />
            <Value icon={<Star size={24} />} title="Loved by locals" p="Real ratings from real people." />
            <Value icon={<Leaf size={26} />} title="Local first" p="Champions of small makers." />
          </div>
        </section>
      </main>
      <Footer />
    </>
  );
}

const Trust = ({ icon, title, sub }) => (
  <div className="t"><span className="ic">{icon}</span><div><b>{title}</b><span>{sub}</span></div></div>
);
const Value = ({ icon, title, p }) => (
  <div className="value"><span className="ic">{icon}</span><div><b>{title}</b><p>{p}</p></div></div>
);
const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : s);

function useDebounce(value, ms) {
  const [v, setV] = useState(value);
  const t = useRef();
  useEffect(() => { clearTimeout(t.current); t.current = setTimeout(() => setV(value), ms); return () => clearTimeout(t.current); }, [value, ms]);
  return v;
}
