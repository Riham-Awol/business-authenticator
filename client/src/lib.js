// lib.js — small presentational helpers
const TONES = [
  ["#8a9a7b", "#5f7355"], ["#5f7355", "#3f5a44"], ["#b08968", "#8b6f4e"],
  ["#7d8a6a", "#556147"], ["#cf9089", "#a86a63"], ["#6a7f74", "#4f6157"],
  ["#9c8560", "#6f7d5b"], ["#8a7d6a", "#5f5546"], ["#a3b28c", "#6f8064"],
  ["#c9a48f", "#9c7862"],
];

export function grad(seed = "") {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h + seed.charCodeAt(i) * (i + 1)) % TONES.length;
  const [a, b] = TONES[h];
  return `linear-gradient(145deg, ${a}, ${b})`;
}

export function stars(n = 0) {
  const full = Math.round(n);
  return "★★★★★".slice(0, full) + "☆☆☆☆☆".slice(0, 5 - full);
}

export const boosted = (b) => b && b.boostUntil > Date.now();
