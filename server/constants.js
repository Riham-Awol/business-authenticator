// constants.js — shared catalog data
export const CATEGORIES = [
  { id: "food", label: "Food & Drink", icon: "🍴" },
  { id: "retail", label: "Retail", icon: "🛍️" },
  { id: "beauty", label: "Beauty", icon: "💈" },
  { id: "health", label: "Health", icon: "🌿" },
  { id: "services", label: "Services", icon: "🔧" },
  { id: "tech", label: "Tech", icon: "💻" },
  { id: "education", label: "Education", icon: "📚" },
  { id: "arts", label: "Arts", icon: "🎨" },
  { id: "home", label: "Home & Living", icon: "🏡" },
  { id: "travel", label: "Travel", icon: "✈️" },
];

export const AD_PLANS = [
  { id: "basic", label: "Basic", price: 9, days: 7, boost: 1, blurb: "7 days · standard slot" },
  { id: "boost", label: "Boost", price: 29, days: 14, boost: 2, blurb: "14 days · top of section" },
  { id: "spotlight", label: "Spotlight", price: 79, days: 30, boost: 3, blurb: "30 days · homepage feature" },
];

export const DAY = 864e5;
export const plan = (id) => AD_PLANS.find((p) => p.id === id);
