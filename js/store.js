/* ============================================================
   store.js — data layer (localStorage persistence + seed data)
   Exposes a global `Store` object.
   ============================================================ */
(function () {
  "use strict";

  const KEY = "ba.data.v1";

  const CATEGORIES = [
    { id: "food", label: "Food & Drink", icon: "🍴" },
    { id: "retail", label: "Retail", icon: "🛍️" },
    { id: "beauty", label: "Beauty", icon: "💈" },
    { id: "health", label: "Health", icon: "🩺" },
    { id: "services", label: "Services", icon: "🔧" },
    { id: "tech", label: "Tech", icon: "💻" },
    { id: "education", label: "Education", icon: "📚" },
    { id: "arts", label: "Arts", icon: "🎨" },
    { id: "home", label: "Home", icon: "🏠" },
    { id: "travel", label: "Travel", icon: "✈️" },
  ];

  const AD_PLANS = [
    { id: "basic", label: "Basic", price: 9, days: 7, boost: 1, blurb: "7 days · standard slot" },
    { id: "boost", label: "Boost", price: 29, days: 14, boost: 2, blurb: "14 days · top of section" },
    { id: "spotlight", label: "Spotlight", price: 79, days: 30, boost: 3, blurb: "30 days · homepage feature" },
  ];

  // ---- utilities ---------------------------------------------------------
  function uid(p) {
    return (p || "id") + "_" + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);
  }

  function now() {
    return Date.now();
  }

  // Lightweight non-cryptographic hash (demo only — no real secrets stored).
  function hash(str) {
    let h = 5381;
    for (let i = 0; i < str.length; i++) h = (h * 33) ^ str.charCodeAt(i);
    return (h >>> 0).toString(16);
  }

  // ---- seed --------------------------------------------------------------
  function seed() {
    const admin = {
      id: uid("usr"),
      name: "Admin",
      email: "admin@site.local",
      pass: hash("admin123"),
      role: "admin",
      emailVerified: true,
      createdAt: now(),
    };

    const owner = {
      id: uid("usr"),
      name: "Mara",
      email: "mara@studio.local",
      pass: hash("owner123"),
      role: "business",
      emailVerified: true,
      createdAt: now(),
    };

    const b = (o) =>
      Object.assign(
        {
          id: uid("biz"),
          ownerEmail: owner.email,
          status: "approved",
          verified: true,
          boostUntil: 0,
          boostTier: 0,
          rating: 4.6,
          reviews: 24,
          createdAt: now(),
          socials: {},
          accounts: {},
        },
        o
      );

    const businesses = [
      b({
        name: "Olive & Ash",
        type: "food",
        tagline: "Slow food, warm room.",
        description: "Seasonal plates and natural wine in a quiet corner of the old quarter.",
        address: "14 Linden St, Riverside",
        phone: "+1 555 0110",
        website: "oliveandash.local",
        socials: { instagram: "oliveandash", tiktok: "oliveandash" },
        accounts: { paypal: "oliveandash" },
        rating: 4.8, reviews: 132,
        boostUntil: now() + 6.048e8, boostTier: 3,
      }),
      b({
        name: "Field Notes Coffee",
        type: "food",
        tagline: "Single origin, all day.",
        description: "Roastery and cafe. Beans, brews, and a small pantry.",
        address: "3 Mill Row, Riverside",
        website: "fieldnotes.local",
        socials: { instagram: "fieldnotescoffee" },
        rating: 4.7, reviews: 88,
      }),
      b({
        name: "Cedar Barbershop",
        type: "beauty",
        tagline: "Sharp, simple, on time.",
        description: "Cuts, fades, and hot-towel shaves. Walk-ins welcome.",
        address: "88 Oak Ave, Downtown",
        phone: "+1 555 0143",
        socials: { instagram: "cedarbarber" },
        rating: 4.9, reviews: 210,
        boostUntil: now() + 1.2e9, boostTier: 2,
      }),
      b({
        name: "Green Room Plants",
        type: "home",
        tagline: "Grow something.",
        description: "Indoor plants, pots, and repotting workshops.",
        address: "22 Garden Ln, Uptown",
        socials: { instagram: "greenroomplants", facebook: "greenroomplants" },
        rating: 4.6, reviews: 54,
      }),
      b({
        name: "Loom & Thread",
        type: "retail",
        tagline: "Made to last.",
        description: "Small-batch clothing and textiles from local makers.",
        address: "5 Weavers Ct, Old Town",
        website: "loomthread.local",
        socials: { instagram: "loomandthread" },
        rating: 4.5, reviews: 41,
      }),
      b({
        name: "Northlight Studio",
        type: "arts",
        tagline: "Film & photo.",
        description: "Portrait, product, and event photography. Studio rental by the hour.",
        address: "9 Harbor Rd, Dockside",
        socials: { instagram: "northlightstudio", tiktok: "northlight" },
        rating: 4.8, reviews: 67,
        boostUntil: now() + 3e8, boostTier: 1,
      }),
      b({
        name: "Bright Path Tutoring",
        type: "education",
        tagline: "Learn at your pace.",
        description: "Maths, science, and language tutoring for all ages.",
        address: "40 School St, Midtown",
        phone: "+1 555 0177",
        rating: 4.7, reviews: 39,
      }),
      b({
        name: "Anchor Web Co.",
        type: "tech",
        tagline: "Sites that ship.",
        description: "Web design and development for small businesses.",
        website: "anchorweb.local",
        address: "Remote · Riverside",
        socials: { linkedin: "anchorweb" },
        rating: 4.9, reviews: 28,
      }),
      b({
        name: "Willow Wellness",
        type: "health",
        tagline: "Rest & recover.",
        description: "Massage therapy, physio, and guided recovery sessions.",
        address: "17 Calm Way, Uptown",
        phone: "+1 555 0190",
        socials: { instagram: "willowwellness" },
        rating: 4.8, reviews: 95,
      }),
    ];

    const ads = [
      {
        id: uid("ad"),
        businessId: businesses[0].id,
        plan: "spotlight",
        status: "active",
        amount: 79,
        createdAt: now(),
        expiresAt: now() + 30 * 864e5,
      },
      {
        id: uid("ad"),
        businessId: businesses[2].id,
        plan: "boost",
        status: "active",
        amount: 29,
        createdAt: now(),
        expiresAt: now() + 14 * 864e5,
      },
    ];

    return {
      users: [admin, owner],
      businesses,
      ads,
      requests: [], // pending business authentication requests
      session: null, // current user id
    };
  }

  // ---- persistence -------------------------------------------------------
  let data;

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      data = raw ? JSON.parse(raw) : seed();
    } catch (e) {
      data = seed();
    }
    save();
  }

  function save() {
    try {
      localStorage.setItem(KEY, JSON.stringify(data));
    } catch (e) {
      /* storage may be blocked; app still works in-memory */
    }
  }

  function reset() {
    data = seed();
    save();
  }

  load();

  // ---- public api --------------------------------------------------------
  const Store = {
    CATEGORIES,
    AD_PLANS,
    uid,
    now,
    hash,
    save,
    reset,
    get data() {
      return data;
    },
    catLabel(id) {
      const c = CATEGORIES.find((x) => x.id === id);
      return c ? c.label : id;
    },
    catIcon(id) {
      const c = CATEGORIES.find((x) => x.id === id);
      return c ? c.icon : "•";
    },
    plan(id) {
      return AD_PLANS.find((p) => p.id === id);
    },
  };

  window.Store = Store;
})();
