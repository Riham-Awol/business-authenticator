/* ============================================================
   app.js — UI helpers, public directory, auth flow, router
   ============================================================ */
(function () {
  "use strict";

  const S = window.Store;
  const A = window.Auth;

  // ---- tiny helpers ------------------------------------------------------
  const $ = (sel, root) => (root || document).querySelector(sel);
  const esc = (s) =>
    String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // gradient thumbnail from a string seed (natural tones)
  const TONES = [
    ["#8b6f4e", "#6f7d5b"], ["#6f7d5b", "#556147"], ["#b08968", "#8b6f4e"],
    ["#7d8a6a", "#5b6b52"], ["#a68a6a", "#7a6a52"], ["#6a7f74", "#4f6157"],
    ["#9c8560", "#6f7d5b"], ["#8a7d6a", "#6a5f4e"],
  ];
  function tone(seed) {
    let h = 0;
    for (let i = 0; i < seed.length; i++) h = (h + seed.charCodeAt(i) * (i + 1)) % TONES.length;
    return TONES[h];
  }
  function grad(seed) {
    const t = tone(seed);
    return `linear-gradient(135deg, ${t[0]}, ${t[1]})`;
  }

  window.UI = {
    $, esc, grad,
    toast(msg) {
      let t = $(".toasts");
      if (!t) {
        t = document.createElement("div");
        t.className = "toasts";
        document.body.appendChild(t);
      }
      const el = document.createElement("div");
      el.className = "toast";
      el.textContent = msg;
      t.appendChild(el);
      setTimeout(() => el.remove(), 2600);
    },
    modal(html, opts) {
      window.UI.closeModal();
      const o = document.createElement("div");
      o.className = "overlay";
      o.innerHTML = `<div class="modal ${opts && opts.wide ? "wide" : ""}">${html}</div>`;
      o.addEventListener("mousedown", (e) => {
        if (e.target === o && !(opts && opts.sticky)) window.UI.closeModal();
      });
      document.body.appendChild(o);
      return o;
    },
    closeModal() {
      const o = $(".overlay");
      if (o) o.remove();
    },
    stars(n) {
      const full = Math.round(n);
      return "★★★★★".slice(0, full) + "☆☆☆☆☆".slice(0, 5 - full);
    },
  };

  const { toast, modal, closeModal } = window.UI;

  // ---- router ------------------------------------------------------------
  const state = { view: "home", q: "", cat: "all", sort: "featured" };

  function route() {
    const h = location.hash.replace("#", "") || "home";
    state.view = h === "admin" ? "admin" : "home";
    render();
  }
  window.go = (v) => {
    location.hash = v;
  };

  // ---- header ------------------------------------------------------------
  function header() {
    const u = A.current();
    let right = "";
    if (!u) {
      right = `<button class="btn ghost" data-act="signin">Sign in</button>
               <button class="btn pri" data-act="signup">Join</button>`;
    } else {
      const adminLink = u.role === "admin"
        ? `<button class="btn ghost" data-act="admin">Admin</button>` : "";
      const bizLink = u.role === "business"
        ? `<button class="btn ghost" data-act="mybiz">My business</button>` : "";
      right = `${adminLink}${bizLink}
        <button class="btn" data-act="account"><span>${esc(u.name)}</span></button>
        <button class="btn ghost sm" data-act="logout">Exit</button>`;
    }
    return `<header class="top"><div class="wrap">
      <div class="brand" data-act="home">
        <div class="mark">T</div><b>Terra</b>
      </div>
      <div class="nav">${right}</div>
    </div></header>`;
  }

  // ---- business card -----------------------------------------------------
  function card(b) {
    const boosted = b.boostUntil > S.now();
    return `<div class="biz" data-biz="${b.id}">
      <div class="thumb" style="background:${grad(b.name)}">${S.catIcon(b.type)}</div>
      <div class="row between center">
        <h3>${esc(b.name)}</h3>
        ${b.verified ? '<span class="badge verified">✓ Verified</span>' : ""}
      </div>
      <div class="tagline">${esc(b.tagline || b.description || "")}</div>
      <div class="meta">
        <span class="badge cat">${S.catIcon(b.type)} ${esc(S.catLabel(b.type))}</span>
        <span class="stars">${window.UI.stars(b.rating)}</span>
        <span>${b.rating ? b.rating.toFixed(1) : "New"}</span>
        ${boosted ? '<span class="badge boost">★ Boosted</span>' : ""}
      </div>
    </div>`;
  }

  // ---- filtering / sorting ----------------------------------------------
  function visibleBiz() {
    let list = S.data.businesses.filter((b) => b.status === "approved");
    if (state.cat !== "all") list = list.filter((b) => b.type === state.cat);
    if (state.q.trim()) {
      const q = state.q.toLowerCase();
      list = list.filter((b) =>
        [b.name, b.tagline, b.description, b.address, S.catLabel(b.type)]
          .filter(Boolean).join(" ").toLowerCase().includes(q)
      );
    }
    const boosted = (b) => (b.boostUntil > S.now() ? b.boostTier : 0);
    const sorters = {
      featured: (a, b) => boosted(b) - boosted(a) || b.rating - a.rating,
      rating: (a, b) => b.rating - a.rating,
      reviews: (a, b) => b.reviews - a.reviews,
      newest: (a, b) => b.createdAt - a.createdAt,
      az: (a, b) => a.name.localeCompare(b.name),
    };
    return list.sort(sorters[state.sort] || sorters.featured);
  }

  // ---- home view ---------------------------------------------------------
  function home() {
    const catChips =
      `<button class="chip ${state.cat === "all" ? "on" : ""}" data-cat="all">All</button>` +
      S.CATEGORIES.map(
        (c) => `<button class="chip ${state.cat === c.id ? "on" : ""}" data-cat="${c.id}">${c.icon} ${esc(c.label)}</button>`
      ).join("");

    const list = visibleBiz();
    const filtering = state.q.trim() || state.cat !== "all";

    // Ads rail (active only)
    const ads = S.data.ads
      .filter((a) => a.status === "active" && a.expiresAt > S.now())
      .map((a) => ({ a, b: S.data.businesses.find((x) => x.id === a.businessId) }))
      .filter((x) => x.b);

    const adRail = ads.length
      ? `<div class="section-head"><h2>Featured</h2><span class="muted small">Sponsored</span></div>
         <div class="ad-rail">${ads.map(({ a, b }) => `
           <div class="ad" data-biz="${b.id}" style="background:${grad(b.name + "ad")}">
             <span class="tag">${esc(S.plan(a.plan) ? S.plan(a.plan).label : "Ad")}</span>
             <h3>${esc(b.name)}</h3>
             <p>${esc(b.tagline || b.description || "")}</p>
           </div>`).join("")}</div>` : "";

    // Grouped by type (only when not actively filtering)
    let body;
    if (!filtering) {
      const groups = S.CATEGORIES.map((c) => ({
        c, items: list.filter((b) => b.type === c.id),
      })).filter((g) => g.items.length);
      body = groups.map((g) => `
        <div class="section-head">
          <h2>${g.c.icon} ${esc(g.c.label)}</h2>
          <button class="btn ghost sm" data-cat="${g.c.id}">See all →</button>
        </div>
        <div class="grid">${g.items.slice(0, 4).map(card).join("")}</div>`).join("");
    } else {
      body = list.length
        ? `<div class="section-head"><h2>${list.length} result${list.length > 1 ? "s" : ""}</h2></div>
           <div class="grid">${list.map(card).join("")}</div>`
        : `<div class="empty"><div class="big">🍃</div>Nothing here yet. Try another search.</div>`;
    }

    return `
      <div class="hero"><div class="wrap">
        <h1>Real businesses,<br>verified by hand.</h1>
        <p>A small, trusted directory. Search, browse by trade, and reach makers directly.</p>
        <div class="mt-l">
          <div class="searchbar">
            <span class="muted">⌕</span>
            <input id="q" class="grow" placeholder="Search businesses, trades, places…" value="${esc(state.q)}">
            <button class="btn pri" data-act="dosearch">Search</button>
          </div>
        </div>
      </div></div>

      <div class="wrap">
        <div class="cats">${catChips}</div>

        <div class="row between center mt" style="flex-wrap:wrap;gap:10px">
          <div class="muted small">${S.data.businesses.filter(b=>b.status==="approved").length} listed · ${S.data.businesses.filter(b=>b.verified).length} verified</div>
          <div class="toolbar">
            <span class="muted small">Sort</span>
            <div class="select-wrap"><select id="sort">
              <option value="featured" ${state.sort==="featured"?"selected":""}>Featured</option>
              <option value="rating" ${state.sort==="rating"?"selected":""}>Top rated</option>
              <option value="reviews" ${state.sort==="reviews"?"selected":""}>Most reviewed</option>
              <option value="newest" ${state.sort==="newest"?"selected":""}>Newest</option>
              <option value="az" ${state.sort==="az"?"selected":""}>A–Z</option>
            </select></div>
          </div>
        </div>

        ${!filtering ? adRail : ""}
        ${body}
      </div>

      <footer><div class="wrap row between wrap-w gap">
        <div>Terra · a hand-verified directory</div>
        <div class="row gap-s">
          <button class="btn ghost sm" data-act="listbiz">List your business</button>
          <button class="btn ghost sm" data-act="advertise">Advertise</button>
        </div>
      </div></footer>`;
  }

  // ---- business detail ---------------------------------------------------
  function openBiz(id) {
    const b = S.data.businesses.find((x) => x.id === id);
    if (!b) return;
    const soc = Object.entries(b.socials || {}).filter(([, v]) => v);
    const acc = Object.entries(b.accounts || {}).filter(([, v]) => v);
    const boosted = b.boostUntil > S.now();
    modal(`
      <div class="detail">
        <div class="cover" style="background:${grad(b.name)}">${S.catIcon(b.type)}</div>
        <div class="modal-head" style="padding-top:16px">
          <div>
            <div class="row center gap-s">
              <h2>${esc(b.name)}</h2>
              ${b.verified ? '<span class="badge verified">✓ Verified</span>' : ""}
              ${boosted ? '<span class="badge boost">★ Boosted</span>' : ""}
            </div>
            <div class="muted small mt" style="margin-top:4px">${S.catIcon(b.type)} ${esc(S.catLabel(b.type))} · <span class="stars">${window.UI.stars(b.rating)}</span> ${b.rating?b.rating.toFixed(1):"New"} (${b.reviews})</div>
          </div>
          <button class="x" data-act="close">×</button>
        </div>
        <div class="modal-body">
          <p class="ink2">${esc(b.description || b.tagline || "")}</p>
          <div class="mt">
            ${b.address ? kv("Address", esc(b.address)) : ""}
            ${b.phone ? kv("Phone", esc(b.phone)) : ""}
            ${b.website ? kv("Website", `<a href="#" class="ink2">${esc(b.website)}</a>`) : ""}
            ${acc.length ? kv("Accounts", acc.map(([k,v])=>`${esc(k)}: ${esc(v)}`).join(" · ")) : ""}
          </div>
          ${soc.length ? `<div class="mt"><div class="muted tiny" style="margin-bottom:7px;text-transform:uppercase;letter-spacing:.05em">Social</div>
            <div class="soc">${soc.map(([k,v])=>`<a href="#">${esc(k)} · @${esc(v)}</a>`).join("")}</div></div>` : ""}
        </div>
      </div>`, { wide: true });
  }
  const kv = (k, v) => `<div class="kv"><div class="k">${k}</div><div>${v}</div></div>`;

  // ---- auth modals -------------------------------------------------------
  function authModal(mode) {
    // mode: 'signin' | 'signup'
    const signup = mode === "signup";
    modal(`
      <div class="modal-head"><h2>${signup ? "Join Terra" : "Welcome back"}</h2><button class="x" data-act="close">×</button></div>
      <div class="modal-body">
        <div class="tabs" style="margin-bottom:16px">
          <button data-mode="signin" class="${!signup?"on":""}">Sign in</button>
          <button data-mode="signup" class="${signup?"on":""}">Create account</button>
        </div>
        <div id="auth-err" class="err hidden"></div>
        ${signup ? `
          <label class="field"><span>Account type</span>
            <select id="role">
              <option value="user">User — browse & save</option>
              <option value="business">Business — list & get verified</option>
            </select></label>
          <label class="field"><span>Name</span><input id="name" placeholder="Your name"></label>
        ` : ""}
        <label class="field"><span>Email</span><input id="email" type="email" placeholder="you@email.com"></label>
        <label class="field"><span>Password</span><input id="pass" type="password" placeholder="••••••••"></label>
        <button class="btn pri block mt" data-act="${signup ? "do-signup" : "do-verify"}">
          ${signup ? "Create account" : "Continue"}
        </button>
        ${!signup ? `<div class="hint mt">Demo · admin@site.local / admin123 · mara@studio.local / owner123</div>` : ""}
      </div>`, { sticky: true });
  }

  function showErr(msg) {
    const e = $("#auth-err");
    if (e) {
      e.textContent = msg;
      e.classList.remove("hidden");
    }
  }

  // Step 2 for business accounts: authentication request
  function authStep2(user) {
    const pending = A.pendingFor(user.email);
    if (pending) {
      modal(`
        <div class="modal-head"><h2>Under review</h2><button class="x" data-act="close">×</button></div>
        <div class="modal-body">
          <div class="hint" style="background:#f6eeda">⏳ Your authentication request for <b>${esc(pending.business.name)}</b> is pending admin review.</div>
          <button class="btn pri block mt" data-act="enter-anyway">Continue to Terra</button>
        </div>`, { sticky: true });
      return;
    }
    if (A.myBusinesses(user.email).some((b) => b.status === "approved")) {
      // already verified owner — just enter
      A.login(user);
      toast("Signed in");
      closeModal();
      render();
      return;
    }
    businessRequestForm(user);
  }

  function businessRequestForm(user) {
    const opts = S.CATEGORIES.map((c) => `<option value="${c.id}">${esc(c.label)}</option>`).join("");
    modal(`
      <div class="modal-head"><div>
        <h2>Authenticate business</h2>
        <div class="muted small" style="margin-top:3px">Step 2 · admin verifies real businesses</div>
      </div><button class="x" data-act="close">×</button></div>
      <div class="modal-body">
        <div class="steps"><div class="step on"></div><div class="step on"></div></div>
        <div id="auth-err" class="err hidden"></div>
        <label class="field"><span>Business name</span><input id="b-name" placeholder="e.g. Olive & Ash"></label>
        <div class="row gap">
          <label class="field grow"><span>Category</span><select id="b-type">${opts}</select></label>
          <label class="field grow"><span>Phone</span><input id="b-phone" placeholder="+1 …"></label>
        </div>
        <label class="field"><span>Tagline</span><input id="b-tagline" placeholder="A few words" maxlength="60"></label>
        <label class="field"><span>Description</span><textarea id="b-desc" placeholder="What you do"></textarea></label>
        <label class="field"><span>Address</span><input id="b-address" placeholder="Street, city"></label>
        <label class="field"><span>Website</span><input id="b-website" placeholder="site.com"></label>
        <div class="row gap">
          <label class="field grow"><span>Instagram</span><input id="s-ig" placeholder="handle"></label>
          <label class="field grow"><span>Payment acct</span><input id="a-pay" placeholder="paypal / etc."></label>
        </div>
        <button class="btn pri block mt" data-act="submit-auth">Submit for verification</button>
        <div class="hint mt">We review submissions to keep the directory legit.</div>
      </div>`, { sticky: true });
    modal.user = user;
  }

  // ---- account panel -----------------------------------------------------
  function accountModal() {
    const u = A.current();
    if (!u) return;
    const mine = A.myBusinesses(u.email);
    const pending = A.pendingFor(u.email);
    modal(`
      <div class="modal-head"><div>
        <h2>${esc(u.name)}</h2>
        <div class="muted small" style="margin-top:3px">${esc(u.email)} · ${esc(u.role)}</div>
      </div><button class="x" data-act="close">×</button></div>
      <div class="modal-body">
        ${u.role === "business" ? `
          <div class="muted tiny" style="text-transform:uppercase;letter-spacing:.05em;margin-bottom:8px">My businesses</div>
          ${mine.length ? mine.map((b)=>`
            <div class="req-card row between center">
              <div><b>${esc(b.name)}</b> <span class="badge ${b.status==="approved"?"verified":b.status==="rejected"?"rejected":"pending"}">${b.status}</span>
                <div class="muted small">${esc(S.catLabel(b.type))}</div></div>
              ${b.status==="approved"?`<button class="btn sm" data-advertise="${b.id}">Advertise</button>`:""}
            </div>`).join("") : ""}
          ${pending ? `<div class="hint" style="background:#f6eeda">⏳ ${esc(pending.business.name)} pending review.</div>` : ""}
          ${!pending ? `<button class="btn block mt" data-act="new-biz">+ Authenticate a business</button>` : ""}
        ` : `<div class="hint">You're browsing as a user. Want to list a business? Switch by authenticating one.</div>
             <button class="btn pri block mt" data-act="become-biz">List a business</button>`}
      </div>`);
  }

  // ---- advertisement flow ------------------------------------------------
  function advertiseModal(bizId) {
    const u = A.current();
    const mine = u ? A.myBusinesses(u.email).filter((b) => b.status === "approved") : [];
    if (!u || u.role !== "business" || !mine.length) {
      toast(u ? "Verify a business first" : "Sign in as a business");
      return u ? accountModal() : authModal("signin");
    }
    const selected = bizId && mine.find((b) => b.id === bizId) ? bizId : mine[0].id;
    modal(`
      <div class="modal-head"><div><h2>Advertise & boost</h2>
        <div class="muted small" style="margin-top:3px">Promote to the Featured rail</div></div>
        <button class="x" data-act="close">×</button></div>
      <div class="modal-body">
        <label class="field"><span>Business</span><select id="ad-biz">
          ${mine.map((b)=>`<option value="${b.id}" ${b.id===selected?"selected":""}>${esc(b.name)}</option>`).join("")}
        </select></label>
        <div class="muted tiny" style="text-transform:uppercase;letter-spacing:.05em;margin:10px 0 8px">Choose a plan</div>
        <div id="plans">
          ${S.AD_PLANS.map((p,i)=>`
            <label class="req-card row between center" style="cursor:pointer;margin-bottom:8px">
              <div class="row center gap"><input type="radio" name="plan" value="${p.id}" ${i===1?"checked":""} style="width:auto">
                <div><b>${esc(p.label)}</b> <span class="muted small">${esc(p.blurb)}</span></div></div>
              <b>$${p.price}</b>
            </label>`).join("")}
        </div>
        <div class="mt">
          <div class="muted tiny" style="text-transform:uppercase;letter-spacing:.05em;margin-bottom:8px">Payment (demo)</div>
          <label class="field"><span>Card number</span><input id="cc" placeholder="4242 4242 4242 4242"></label>
          <div class="row gap">
            <label class="field grow"><span>Expiry</span><input id="cc-e" placeholder="12/28"></label>
            <label class="field grow"><span>CVC</span><input id="cc-c" placeholder="123"></label>
          </div>
        </div>
        <button class="btn pri block mt" data-act="pay-ad">Pay & submit ad</button>
        <div class="hint mt">Ads are reviewed by admin before going live. No real charge.</div>
      </div>`);
  }

  // ---- global click handling --------------------------------------------
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-act],[data-biz],[data-cat],[data-mode],[data-advertise]");
    if (!t) return;

    if (t.dataset.biz) return openBiz(t.dataset.biz);
    if (t.dataset.cat) { state.cat = t.dataset.cat; state.q = ""; window.scrollTo({top:0}); return render(); }
    if (t.dataset.mode) return authModal(t.dataset.mode);
    if (t.dataset.advertise) { closeModal(); return advertiseModal(t.dataset.advertise); }

    const act = t.dataset.act;
    const A_ = window.Auth;
    switch (act) {
      case "home": location.hash = "home"; break;
      case "admin": location.hash = "admin"; break;
      case "close": closeModal(); break;
      case "signin": authModal("signin"); break;
      case "signup": authModal("signup"); break;
      case "logout": A_.logout(); toast("Signed out"); location.hash = "home"; render(); break;
      case "account": accountModal(); break;
      case "mybiz": accountModal(); break;
      case "listbiz": case "become-biz": case "new-biz": {
        const u = A_.current();
        if (!u) { authModal("signup"); }
        else { businessRequestForm(u); }
        break;
      }
      case "advertise": advertiseModal(); break;
      case "dosearch": state.q = ($("#q") && $("#q").value) || ""; render(); break;

      case "do-verify": {
        const r = A_.verify($("#email").value, $("#pass").value);
        if (!r.ok) return showErr(r.error);
        // step 1 passed — branch by role
        if (r.user.role === "business") { authStep2(r.user); }
        else if (r.user.role === "admin") { A_.login(r.user); closeModal(); toast("Admin signed in"); location.hash = "admin"; }
        else { A_.login(r.user); closeModal(); toast("Signed in"); render(); }
        break;
      }
      case "do-signup": {
        const r = A_.signup({
          name: $("#name").value, email: $("#email").value,
          pass: $("#pass").value, role: $("#role").value,
        });
        if (!r.ok) return showErr(r.error);
        if (r.user.role === "business") { toast("Account created"); businessRequestForm(r.user); }
        else { A_.login(r.user); closeModal(); toast("Welcome to Terra"); render(); }
        break;
      }
      case "enter-anyway": {
        const u = A_.verify.lastUser; // fallback
        closeModal(); render(); break;
      }
      case "submit-auth": {
        const u = modal.user || A_.current();
        const name = $("#b-name").value.trim();
        if (!name) return showErr("Business name is required.");
        A_.requestAuthentication(u, {
          name,
          type: $("#b-type").value,
          phone: $("#b-phone").value.trim(),
          tagline: $("#b-tagline").value.trim(),
          description: $("#b-desc").value.trim(),
          address: $("#b-address").value.trim(),
          website: $("#b-website").value.trim(),
          socials: { instagram: $("#s-ig").value.trim() },
          accounts: { payment: $("#a-pay").value.trim() },
        });
        A_.login(u);
        closeModal();
        toast("Submitted for verification");
        render();
        break;
      }
      case "pay-ad": {
        const bizId = $("#ad-biz").value;
        const plan = (document.querySelector('input[name="plan"]:checked') || {}).value;
        const cc = ($("#cc") && $("#cc").value || "").replace(/\s/g, "");
        if (cc.length < 12) return toast("Enter a card number");
        const p = S.plan(plan);
        S.data.ads.push({
          id: S.uid("ad"), businessId: bizId, plan,
          status: "pending", amount: p.price,
          createdAt: S.now(), expiresAt: S.now() + p.days * 864e5,
        });
        S.save();
        closeModal();
        toast(`Paid $${p.price} · ad pending review`);
        break;
      }
    }
  });

  // input handlers (search on Enter, sort change)
  document.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && e.target.id === "q") { state.q = e.target.value; render(); }
    if (e.key === "Escape") closeModal();
  });
  document.addEventListener("change", (e) => {
    if (e.target.id === "sort") { state.sort = e.target.value; render(); }
  });

  // ---- render ------------------------------------------------------------
  function render() {
    const app = $("#app");
    if (state.view === "admin") {
      if (!A.isAdmin()) { location.hash = "home"; return; }
      app.innerHTML = header() + window.Admin.render();
    } else {
      app.innerHTML = header() + `<main>${home()}</main>`;
    }
  }
  window.render = render;

  window.addEventListener("hashchange", route);
  document.addEventListener("DOMContentLoaded", route);
  // in case DOMContentLoaded already fired
  if (document.readyState !== "loading") route();
})();
