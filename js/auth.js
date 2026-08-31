/* ============================================================
   auth.js — accounts, sessions, two-step business authentication
   Exposes a global `Auth` object.
   ============================================================ */
(function () {
  "use strict";

  const S = window.Store;

  function findUser(email) {
    return S.data.users.find((u) => u.email.toLowerCase() === String(email).toLowerCase());
  }

  const Auth = {
    current() {
      return S.data.users.find((u) => u.id === S.data.session) || null;
    },

    isAdmin() {
      const u = this.current();
      return !!u && u.role === "admin";
    },

    // Step 1 of sign-in: verify email + password.
    verify(email, pass) {
      const u = findUser(email);
      if (!u) return { ok: false, error: "No account for that email." };
      if (u.pass !== S.hash(pass)) return { ok: false, error: "Wrong password." };
      return { ok: true, user: u };
    },

    login(user) {
      S.data.session = user.id;
      S.save();
    },

    logout() {
      S.data.session = null;
      S.save();
    },

    signup({ name, email, pass, role }) {
      if (!name || !email || !pass) return { ok: false, error: "All fields required." };
      if (findUser(email)) return { ok: false, error: "Email already registered." };
      const u = {
        id: S.uid("usr"),
        name: name.trim(),
        email: email.trim(),
        pass: S.hash(pass),
        role: role === "business" ? "business" : "user",
        emailVerified: true, // simulated email verification
        createdAt: S.now(),
      };
      S.data.users.push(u);
      S.save();
      return { ok: true, user: u };
    },

    // Step 2: a business account submits an authentication request.
    // Admin reviews it in the dashboard.
    requestAuthentication(user, biz) {
      const req = {
        id: S.uid("req"),
        userId: user.id,
        ownerEmail: user.email,
        status: "pending",
        createdAt: S.now(),
        business: Object.assign(
          {
            id: S.uid("biz"),
            ownerEmail: user.email,
            status: "pending",
            verified: false,
            boostUntil: 0,
            boostTier: 0,
            rating: 0,
            reviews: 0,
            createdAt: S.now(),
            socials: {},
            accounts: {},
          },
          biz
        ),
      };
      S.data.requests.push(req);
      S.save();
      return { ok: true, request: req };
    },

    // Does this owner already have a pending request?
    pendingFor(email) {
      return S.data.requests.find(
        (r) => r.ownerEmail.toLowerCase() === String(email).toLowerCase() && r.status === "pending"
      );
    },

    myBusinesses(email) {
      return S.data.businesses.filter(
        (b) => b.ownerEmail && b.ownerEmail.toLowerCase() === String(email).toLowerCase()
      );
    },
  };

  window.Auth = Auth;
})();
