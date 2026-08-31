/* ============================================================
   admin.js — admin dashboard: the authenticator + full control
   ============================================================ */
(function () {
  "use strict";

  const S = window.Store;
  const A = window.Auth;
  const esc = window.UI.esc;
  const grad = window.UI.grad;
  const toast = window.UI.toast;

  let tab = "overview";

  function counts() {
    return {
      requests: S.data.requests.filter((r) => r.status === "pending").length,
      ads: S.data.ads.filter((a) => a.status === "pending").length,
      biz: S.data.businesses.length,
    };
  }

  function side() {
    const c = counts();
    const link = (id, label, n) =>
      `<div class="link ${tab === id ? "on" : ""}" data-tab="${id}">
        <span>${label}</span>${n ? `<span class="count">${n}</span>` : ""}</div>`;
    return `<div class="side card pad" style="padding:8px">
      ${link("overview", "Overview")}
      ${link("requests", "Authenticator", c.requests)}
      ${link("businesses", "Businesses", c.biz)}
      ${link("ads", "Advertising", c.ads)}
      ${link("users", "Users")}
      ${link("settings", "Settings")}
    </div>`;
  }

  // ---- panels ------------------------------------------------------------
  function overview() {
    const d = S.data;
    const active = d.ads.filter((a) => a.status === "active" && a.expiresAt > S.now());
    const revenue = d.ads.filter((a) => a.status !== "rejected").reduce((s, a) => s + (a.amount || 0), 0);
    const pending = d.requests.filter((r) => r.status === "pending");
    const stat = (n, l) => `<div class="stat"><div class="n">${n}</div><div class="l">${l}</div></div>`;
    return `
      <h2 class="serif" style="font-size:24px;margin-bottom:16px">Overview</h2>
      <div class="stats">
        ${stat(d.businesses.filter((b)=>b.status==="approved").length, "Live businesses")}
        ${stat(d.businesses.filter((b)=>b.verified).length, "Verified")}
        ${stat(pending.length, "Awaiting review")}
        ${stat(active.length, "Active ads")}
        ${stat("$" + revenue, "Ad revenue")}
        ${stat(d.users.length, "Users")}
      </div>
      ${pending.length ? `<div class="section-head" style="margin-top:28px"><h2>Needs your attention</h2>
        <button class="btn ghost sm" data-tab="requests">Open authenticator →</button></div>
        ${pending.slice(0,3).map(reqCard).join("")}` :
        `<div class="empty mt-l"><div class="big">✓</div>All clear — no pending reviews.</div>`}`;
  }

  function reqCard(r) {
    const b = r.business;
    const soc = Object.entries(b.socials||{}).filter(([,v])=>v).map(([k,v])=>`${k}: @${v}`).join(" · ");
    return `<div class="req-card">
      <div class="row between" style="align-items:flex-start">
        <div class="row gap">
          <div style="width:46px;height:46px;border-radius:10px;flex-shrink:0;display:grid;place-items:center;color:#fff;background:${grad(b.name)}">${S.catIcon(b.type)}</div>
          <div>
            <div class="row center gap-s"><b>${esc(b.name)}</b><span class="badge cat">${esc(S.catLabel(b.type))}</span></div>
            <div class="muted small">${esc(r.ownerEmail)}</div>
            <div class="small ink2" style="margin-top:6px;max-width:460px">${esc(b.description||b.tagline||"")}</div>
            <div class="muted tiny mt" style="margin-top:8px">
              ${b.address?`📍 ${esc(b.address)} · `:""}${b.phone?`☎ ${esc(b.phone)} · `:""}${b.website?`🔗 ${esc(b.website)}`:""}
              ${soc?`<br>${esc(soc)}`:""}
            </div>
          </div>
        </div>
        <div class="row gap-s" style="flex-shrink:0">
          <button class="btn danger sm" data-adm="reject-req" data-id="${r.id}">Reject</button>
          <button class="btn pri sm" data-adm="approve-req" data-id="${r.id}">✓ Verify</button>
        </div>
      </div>
    </div>`;
  }

  function requests() {
    const pending = S.data.requests.filter((r) => r.status === "pending");
    const done = S.data.requests.filter((r) => r.status !== "pending");
    return `
      <div class="row between center" style="margin-bottom:16px">
        <h2 class="serif" style="font-size:24px">Authenticator</h2>
        <span class="muted small">${pending.length} pending</span>
      </div>
      <p class="ink2 small" style="margin-top:-8px;margin-bottom:18px;max-width:560px">Sign-in requests from business accounts. Verify legitimacy, then approve to publish and grant the verified badge.</p>
      ${pending.length ? pending.map(reqCard).join("") : `<div class="empty"><div class="big">📭</div>No requests to review.</div>`}
      ${done.length ? `<div class="section-head"><h2 style="font-size:18px">History</h2></div>
        <div class="table-wrap card"><table>
          <tr><th>Business</th><th>Owner</th><th>Result</th></tr>
          ${done.map((r)=>`<tr><td>${esc(r.business.name)}</td><td class="muted">${esc(r.ownerEmail)}</td>
            <td><span class="badge ${r.status==="approved"?"verified":"rejected"}">${r.status}</span></td></tr>`).join("")}
        </table></div>` : ""}`;
  }

  function businesses() {
    const list = S.data.businesses.slice().sort((a, b) => b.createdAt - a.createdAt);
    return `
      <div class="row between center" style="margin-bottom:16px">
        <h2 class="serif" style="font-size:24px">Businesses</h2>
        <span class="muted small">${list.length} total</span>
      </div>
      <div class="table-wrap card"><table>
        <tr><th>Business</th><th>Category</th><th>Status</th><th>Rating</th><th>Boost</th><th></th></tr>
        ${list.map((b)=>`<tr>
          <td><div class="row center gap-s"><div style="width:30px;height:30px;border-radius:7px;display:grid;place-items:center;color:#fff;font-size:14px;background:${grad(b.name)}">${S.catIcon(b.type)}</div><b>${esc(b.name)}</b></div></td>
          <td class="muted">${esc(S.catLabel(b.type))}</td>
          <td><span class="badge ${b.status==="approved"?"verified":b.status==="rejected"?"rejected":"pending"}">${b.status}${b.verified?" ✓":""}</span></td>
          <td>${b.rating?b.rating.toFixed(1):"—"}</td>
          <td>${b.boostUntil>S.now()?`<span class="badge boost">★ T${b.boostTier}</span>`:"—"}</td>
          <td><div class="row gap-s" style="justify-content:flex-end">
            <button class="btn ghost sm" data-adm="toggle-verify" data-id="${b.id}">${b.verified?"Unverify":"Verify"}</button>
            <button class="btn ghost sm" data-adm="toggle-boost" data-id="${b.id}">${b.boostUntil>S.now()?"Unboost":"Boost"}</button>
            <button class="btn danger sm" data-adm="del-biz" data-id="${b.id}">Delete</button>
          </div></td>
        </tr>`).join("")}
      </table></div>`;
  }

  function ads() {
    const list = S.data.ads.slice().sort((a, b) => b.createdAt - a.createdAt);
    const biz = (id) => S.data.businesses.find((x) => x.id === id) || { name: "—" };
    return `
      <div class="row between center" style="margin-bottom:16px">
        <h2 class="serif" style="font-size:24px">Advertising</h2>
        <span class="muted small">$${list.filter(a=>a.status!=="rejected").reduce((s,a)=>s+a.amount,0)} collected</span>
      </div>
      <div class="table-wrap card"><table>
        <tr><th>Business</th><th>Plan</th><th>Paid</th><th>Status</th><th>Ends</th><th></th></tr>
        ${list.length ? list.map((a)=>{const p=S.plan(a.plan)||{label:a.plan};return `<tr>
          <td><b>${esc(biz(a.businessId).name)}</b></td>
          <td>${esc(p.label)}</td>
          <td>$${a.amount}</td>
          <td><span class="badge ${a.status==="active"?"verified":a.status==="rejected"?"rejected":"pending"}">${a.status}</span></td>
          <td class="muted">${new Date(a.expiresAt).toLocaleDateString()}</td>
          <td><div class="row gap-s" style="justify-content:flex-end">
            ${a.status==="pending"?`<button class="btn danger sm" data-adm="reject-ad" data-id="${a.id}">Reject</button>
              <button class="btn pri sm" data-adm="approve-ad" data-id="${a.id}">Go live</button>`:
              `<button class="btn danger sm" data-adm="stop-ad" data-id="${a.id}">Stop</button>`}
          </div></td>
        </tr>`;}).join("") : `<tr><td colspan="6" class="muted tc" style="padding:30px">No ads yet.</td></tr>`}
      </table></div>`;
  }

  function users() {
    const list = S.data.users;
    return `
      <h2 class="serif" style="font-size:24px;margin-bottom:16px">Users</h2>
      <div class="table-wrap card"><table>
        <tr><th>Name</th><th>Email</th><th>Role</th><th>Joined</th></tr>
        ${list.map((u)=>`<tr><td><b>${esc(u.name)}</b></td><td class="muted">${esc(u.email)}</td>
          <td><span class="badge cat">${esc(u.role)}</span></td>
          <td class="muted">${new Date(u.createdAt).toLocaleDateString()}</td></tr>`).join("")}
      </table></div>`;
  }

  function settings() {
    return `
      <h2 class="serif" style="font-size:24px;margin-bottom:16px">Settings</h2>
      <div class="card pad-l" style="max-width:520px">
        <b>Ad plans</b>
        <div class="mt">${S.AD_PLANS.map((p)=>`<div class="row between kv"><div><b>${esc(p.label)}</b> <span class="muted small">${esc(p.blurb)}</span></div><b>$${p.price}</b></div>`).join("")}</div>
      </div>
      <div class="card pad-l mt" style="max-width:520px">
        <b>Demo data</b>
        <p class="ink2 small">Reset the directory back to its seeded sample content. This clears all accounts and listings you added.</p>
        <button class="btn danger" data-adm="reset">Reset demo data</button>
      </div>`;
  }

  const PANELS = { overview, requests, businesses, ads, users, settings };

  // ---- actions -----------------------------------------------------------
  document.addEventListener("click", (e) => {
    const tabEl = e.target.closest("[data-tab]");
    if (tabEl && location.hash.includes("admin")) { tab = tabEl.dataset.tab; return window.render(); }

    const t = e.target.closest("[data-adm]");
    if (!t) return;
    const id = t.dataset.id;
    const find = (arr) => arr.find((x) => x.id === id);

    switch (t.dataset.adm) {
      case "approve-req": {
        const r = find(S.data.requests);
        if (!r) return;
        r.status = "approved";
        const b = Object.assign({}, r.business, { status: "approved", verified: true });
        S.data.businesses.push(b);
        S.save(); toast("Business verified ✓"); window.render(); break;
      }
      case "reject-req": {
        const r = find(S.data.requests);
        if (r) { r.status = "rejected"; S.save(); toast("Request rejected"); window.render(); }
        break;
      }
      case "toggle-verify": {
        const b = find(S.data.businesses);
        if (b) { b.verified = !b.verified; if (b.verified) b.status = "approved"; S.save(); window.render(); }
        break;
      }
      case "toggle-boost": {
        const b = find(S.data.businesses);
        if (b) {
          const on = b.boostUntil > S.now();
          b.boostUntil = on ? 0 : S.now() + 14 * 864e5;
          b.boostTier = on ? 0 : 2;
          S.save(); toast(on ? "Boost removed" : "Boosted"); window.render();
        }
        break;
      }
      case "del-biz": {
        S.data.businesses = S.data.businesses.filter((x) => x.id !== id);
        S.data.ads = S.data.ads.filter((a) => a.businessId !== id);
        S.save(); toast("Deleted"); window.render(); break;
      }
      case "approve-ad": {
        const a = find(S.data.ads);
        if (a) {
          a.status = "active";
          a.expiresAt = S.now() + ((S.plan(a.plan) || { days: 14 }).days) * 864e5;
          const b = S.data.businesses.find((x) => x.id === a.businessId);
          if (b) { b.boostUntil = a.expiresAt; b.boostTier = (S.plan(a.plan) || { boost: 2 }).boost; }
          S.save(); toast("Ad is live ★"); window.render();
        }
        break;
      }
      case "reject-ad": {
        const a = find(S.data.ads);
        if (a) { a.status = "rejected"; S.save(); toast("Ad rejected"); window.render(); }
        break;
      }
      case "stop-ad": {
        const a = find(S.data.ads);
        if (a) { a.status = "rejected"; a.expiresAt = S.now(); S.save(); window.render(); }
        break;
      }
      case "reset": {
        if (confirm("Reset all data to the demo seed?")) { S.reset(); toast("Reset"); location.hash = "home"; window.render(); }
        break;
      }
    }
  });

  // ---- render ------------------------------------------------------------
  window.Admin = {
    render() {
      const panel = (PANELS[tab] || overview)();
      return `<main class="wrap" style="padding-top:26px">
        <div class="admin-shell">
          ${side()}
          <div>${panel}</div>
        </div>
      </main>`;
    },
  };
})();
