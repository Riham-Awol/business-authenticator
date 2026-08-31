import { useEffect, useState, useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth, useMeta, useUI } from "../state";
import { grad, stars, boosted } from "../lib";
import { Leaf, Grid, Shield, Store, Megaphone, Users, Gear, Coin, Check, ArrowRight } from "../icons";

const NAV = [
  ["overview", "Overview", Grid],
  ["requests", "Authenticator", Shield],
  ["businesses", "Businesses", Store],
  ["ads", "Advertising", Megaphone],
  ["users", "Users", Users],
  ["settings", "Settings", Gear],
];

export default function Admin() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  const [tab, setTab] = useState("overview");
  const [ov, setOv] = useState(null);
  const [reqs, setReqs] = useState([]);
  const [biz, setBiz] = useState([]);
  const [ads, setAds] = useState([]);
  const [users, setUsers] = useState([]);
  const { toast } = useUI();

  const loadAll = useCallback(() => {
    api("/admin/overview").then(setOv).catch(() => {});
    api("/admin/requests").then((d) => setReqs(d.requests)).catch(() => {});
    api("/admin/businesses").then((d) => setBiz(d.businesses)).catch(() => {});
    api("/admin/ads").then((d) => setAds(d.ads)).catch(() => {});
    api("/admin/users").then((d) => setUsers(d.users)).catch(() => {});
  }, []);

  useEffect(() => {
    if (loading) return;
    if (!user || user.role !== "admin") { nav("/"); return; }
    loadAll();
  }, [user, loading, nav, loadAll]);

  if (!user || user.role !== "admin") return null;

  const act = async (path) => { try { await api(path, { method: "POST" }); loadAll(); } catch (e) { toast(e.message); } };
  const pendingReqs = reqs.filter((r) => r.status === "pending");
  const pendingAds = ads.filter((a) => a.status === "pending");

  return (
    <>
      <div className="announce"><div className="wrap"><span>Terra admin · control center</span></div></div>
      <header className="top"><div className="wrap">
        <div className="brand" style={{ cursor: "pointer" }} onClick={() => nav("/")}>
          <span className="mark"><Leaf size={28} /></span><b>TERRA</b>
        </div>
        <div className="row center gap-s">
          <span className="badge active"><Check size={12} /> {user.name}</span>
          <button className="btn ghost sm" onClick={() => nav("/")}>View site <ArrowRight size={15} /></button>
        </div>
      </div></header>

      <div className="admin">
        <aside className="admin-side">
          <div className="brand"><span className="mark" style={{ color: "var(--forest)" }}><Leaf size={24} /></span><b style={{ fontSize: 18 }}>TERRA</b></div>
          {NAV.map(([id, label, Icon]) => {
            const count = id === "requests" ? pendingReqs.length : id === "ads" ? pendingAds.length : id === "businesses" ? biz.length : 0;
            return (
              <a key={id} className={"navlink" + (tab === id ? " on" : "")} onClick={() => setTab(id)}>
                <span className="row center gap-s"><Icon size={18} /> <span className="navlabel">{label}</span></span>
                {count > 0 && <span className="count">{count}</span>}
              </a>
            );
          })}
        </aside>

        <main className="admin-main">
          {tab === "overview" && <Overview ov={ov} pendingReqs={pendingReqs} setTab={setTab} act={act} />}
          {tab === "requests" && <Requests reqs={reqs} act={act} />}
          {tab === "businesses" && <Businesses biz={biz} act={act} />}
          {tab === "ads" && <Ads ads={ads} act={act} />}
          {tab === "users" && <UsersPanel users={users} />}
          {tab === "settings" && <Settings act={act} />}
        </main>
      </div>
    </>
  );
}

/* ---------------- panels ---------------- */
function Overview({ ov, pendingReqs, setTab, act }) {
  if (!ov) return <div className="spin" />;
  const cards = [
    [ov.businesses, "Live businesses", <Store size={18} />],
    [ov.verified, "Verified", <Shield size={18} />],
    [ov.pending, "Awaiting review", <Check size={18} />],
    [ov.activeAds, "Active ads", <Megaphone size={18} />],
    ["$" + ov.revenue, "Ad revenue", <Coin size={18} />],
    [ov.users, "Users", <Users size={18} />],
  ];
  return (
    <>
      <h1>Overview</h1>
      <div className="crumbs">Dashboard · Overview</div>
      <div className="stats">
        {cards.map(([n, l, ic], i) => (
          <div className="stat" key={i}><div className="ic">{ic}</div><div className="n">{n}</div><div className="l">{l}</div></div>
        ))}
      </div>
      <div className="section-head mt-xl" style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 20 }}>Needs your attention</h2>
        {pendingReqs.length > 0 && <a className="link-arrow" onClick={() => setTab("requests")}>Open authenticator <ArrowRight size={15} /></a>}
      </div>
      {pendingReqs.length ? pendingReqs.slice(0, 3).map((r) => <ReqCard key={r.id} r={r} act={act} />)
        : <div className="empty"><div className="big">✓</div>All clear — no pending reviews.</div>}
    </>
  );
}

function ReqCard({ r, act }) {
  const { catLabel } = useMeta();
  const b = r.business;
  const soc = Object.entries(b.socials || {}).filter(([, v]) => v).map(([k, v]) => `${k}: @${v}`).join(" · ");
  return (
    <div className="req">
      <div className="row between" style={{ alignItems: "flex-start" }}>
        <div className="row gap">
          <div className="av" style={{ background: grad(b.name) }}>{b.name[0]}</div>
          <div>
            <div className="row center gap-s"><b>{b.name}</b><span className="badge cat">{catLabel(b.type)}</span>{b.price && <span className="muted small">{b.price}</span>}</div>
            <div className="muted small">{r.ownerEmail}</div>
            <div className="small ink2" style={{ marginTop: 6, maxWidth: 460 }}>{b.description || b.tagline}</div>
            <div className="muted tiny mt-s">
              {b.address && `📍 ${b.address}  `}{b.phone && `☎ ${b.phone}  `}{b.website && `🔗 ${b.website}`}
              {soc && <><br />{soc}</>}
            </div>
          </div>
        </div>
        <div className="row gap-s" style={{ flexShrink: 0 }}>
          <button className="btn danger sm" onClick={() => act(`/admin/requests/${r.id}/reject`)}>Reject</button>
          <button className="btn pri sm" onClick={() => act(`/admin/requests/${r.id}/approve`)}>✓ Verify</button>
        </div>
      </div>
    </div>
  );
}

function Requests({ reqs, act }) {
  const { catLabel } = useMeta();
  const pending = reqs.filter((r) => r.status === "pending");
  const done = reqs.filter((r) => r.status !== "pending");
  return (
    <>
      <h1>Authenticator</h1>
      <div className="crumbs">Verify real businesses before they go live · {pending.length} pending</div>
      {pending.length ? pending.map((r) => <ReqCard key={r.id} r={r} act={act} />)
        : <div className="empty"><div className="big">📭</div>No requests to review.</div>}
      {done.length > 0 && (
        <>
          <h2 style={{ fontSize: 18, margin: "28px 0 14px" }} className="serif">History</h2>
          <div className="table-wrap"><table>
            <thead><tr><th>Business</th><th>Owner</th><th>Result</th></tr></thead>
            <tbody>{done.map((r) => (
              <tr key={r.id}><td>{r.business.name}</td><td className="muted">{r.ownerEmail}</td>
                <td><span className={"badge " + (r.status === "approved" ? "verified" : "rejected")}>{r.status}</span></td></tr>
            ))}</tbody>
          </table></div>
        </>
      )}
    </>
  );
}

function Businesses({ biz, act }) {
  const { catLabel } = useMeta();
  return (
    <>
      <h1>Businesses</h1>
      <div className="crumbs">{biz.length} total listings</div>
      <div className="table-wrap"><table>
        <thead><tr><th>Business</th><th>Category</th><th>Status</th><th>Rating</th><th>Boost</th><th></th></tr></thead>
        <tbody>{biz.map((b) => (
          <tr key={b.id}>
            <td><div className="row center gap-s"><div className="mini-av" style={{ background: grad(b.name) }}>{b.name[0]}</div><b>{b.name}</b></div></td>
            <td className="muted">{catLabel(b.type)}</td>
            <td><span className={"badge " + (b.status === "approved" ? "verified" : b.status === "rejected" ? "rejected" : "pending")}>{b.status}{b.verified ? " ✓" : ""}</span></td>
            <td>{b.rating ? b.rating.toFixed(1) : "—"}</td>
            <td>{boosted(b) ? <span className="badge boost">★ T{b.boostTier}</span> : "—"}</td>
            <td><div className="row gap-s" style={{ justifyContent: "flex-end" }}>
              <button className="btn ghost sm" onClick={() => act(`/admin/businesses/${b.id}/verify`)}>{b.verified ? "Unverify" : "Verify"}</button>
              <button className="btn ghost sm" onClick={() => act(`/admin/businesses/${b.id}/boost`)}>{boosted(b) ? "Unboost" : "Boost"}</button>
              <button className="btn danger sm" onClick={() => act(`/admin/businesses/${b.id}/delete`)}>Delete</button>
            </div></td>
          </tr>
        ))}</tbody>
      </table></div>
    </>
  );
}

function Ads({ ads, act }) {
  const revenue = ads.filter((a) => a.status !== "rejected").reduce((s, a) => s + a.amount, 0);
  return (
    <>
      <h1>Advertising</h1>
      <div className="crumbs">${revenue} collected · {ads.filter((a) => a.status === "pending").length} awaiting review</div>
      <div className="table-wrap"><table>
        <thead><tr><th>Business</th><th>Plan</th><th>Paid</th><th>Status</th><th>Ends</th><th></th></tr></thead>
        <tbody>{ads.length ? ads.map((a) => (
          <tr key={a.id}>
            <td><b>{a.business?.name || "—"}</b></td>
            <td style={{ textTransform: "capitalize" }}>{a.plan}</td>
            <td>${a.amount}</td>
            <td><span className={"badge " + (a.status === "active" ? "active" : a.status === "rejected" ? "rejected" : "pending")}>{a.status}</span></td>
            <td className="muted">{new Date(a.expiresAt).toLocaleDateString()}</td>
            <td><div className="row gap-s" style={{ justifyContent: "flex-end" }}>
              {a.status === "pending" ? (
                <>
                  <button className="btn danger sm" onClick={() => act(`/admin/ads/${a.id}/reject`)}>Reject</button>
                  <button className="btn pri sm" onClick={() => act(`/admin/ads/${a.id}/approve`)}>Go live</button>
                </>
              ) : (
                <button className="btn danger sm" onClick={() => act(`/admin/ads/${a.id}/reject`)}>Stop</button>
              )}
            </div></td>
          </tr>
        )) : <tr><td colSpan={6} className="muted tc" style={{ padding: 30 }}>No ads yet.</td></tr>}</tbody>
      </table></div>
    </>
  );
}

function UsersPanel({ users }) {
  return (
    <>
      <h1>Users</h1>
      <div className="crumbs">{users.length} accounts</div>
      <div className="table-wrap"><table>
        <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr></thead>
        <tbody>{users.map((u) => (
          <tr key={u.id}><td><b>{u.name}</b></td><td className="muted">{u.email}</td>
            <td><span className="badge cat" style={{ textTransform: "capitalize" }}>{u.role}</span></td>
            <td className="muted">{new Date(u.createdAt).toLocaleDateString()}</td></tr>
        ))}</tbody>
      </table></div>
    </>
  );
}

function Settings({ act }) {
  const { adPlans } = useMeta();
  const { toast } = useUI();
  return (
    <>
      <h1>Settings</h1>
      <div className="crumbs">Directory configuration</div>
      <div className="panel" style={{ padding: 24, maxWidth: 540, borderRadius: 16 }}>
        <b>Ad plans</b>
        <div className="mt-s">{adPlans.map((p) => (
          <div key={p.id} className="row between kv"><div><b style={{ textTransform: "capitalize" }}>{p.label}</b> <span className="muted small">· {p.blurb}</span></div><b>${p.price}</b></div>
        ))}</div>
      </div>
      <div className="panel mt" style={{ padding: 24, maxWidth: 540, borderRadius: 16 }}>
        <b>Demo data</b>
        <p className="ink2 small">Reset the directory to its seeded sample content. Clears added accounts and listings.</p>
        <button className="btn danger" onClick={() => { if (confirm("Reset all data to the seed?")) { act("/admin/reset"); toast("Reset"); } }}>Reset demo data</button>
      </div>
    </>
  );
}
