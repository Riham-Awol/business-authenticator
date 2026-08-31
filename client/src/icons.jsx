// icons.jsx — minimal stroke icons
const S = ({ children, size = 20, fill = "none", ...p }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor"
    strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" {...p}>{children}</svg>
);

export const Leaf = (p) => (<S {...p}><path d="M11 20A7 7 0 0 1 4 13c0-5 4-9 16-9 0 8-4 13-9 13z"/><path d="M4 20c2-5 6-8 11-9" stroke="currentColor"/></S>);
export const Search = (p) => (<S {...p}><circle cx="11" cy="11" r="7"/><path d="m20 20-3-3"/></S>);
export const User = (p) => (<S {...p}><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/></S>);
export const Bag = (p) => (<S {...p}><path d="M6 8h12l-1 12H7L6 8z"/><path d="M9 8a3 3 0 0 1 6 0"/></S>);
export const Heart = (p) => (<S {...p}><path d="M12 20s-7-4.5-9-9a4.5 4.5 0 0 1 9-2 4.5 4.5 0 0 1 9 2c-2 4.5-9 9-9 9z"/></S>);
export const ArrowRight = (p) => (<S {...p}><path d="M5 12h14M13 6l6 6-6 6"/></S>);
export const Truck = (p) => (<S {...p}><path d="M2 7h11v9H2zM13 10h4l3 3v3h-7z"/><circle cx="6" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/></S>);
export const Shield = (p) => (<S {...p}><path d="M12 3l7 3v6c0 5-3 7-7 9-4-2-7-4-7-9V6z"/><path d="m9 12 2 2 4-4"/></S>);
export const Refresh = (p) => (<S {...p}><path d="M20 12a8 8 0 1 1-2.3-5.6"/><path d="M20 4v4h-4"/></S>);
export const Headset = (p) => (<S {...p}><path d="M4 13v-1a8 8 0 0 1 16 0v1"/><rect x="3" y="13" width="4" height="6" rx="1.4"/><rect x="17" y="13" width="4" height="6" rx="1.4"/><path d="M20 19a4 4 0 0 1-4 3h-2"/></S>);
export const Star = (p) => (<S fill="currentColor" stroke="none" {...p}><path d="M12 3l2.6 5.6 6.1.7-4.5 4.1 1.2 6-5.4-3-5.4 3 1.2-6L3.3 9.3l6.1-.7z"/></S>);
export const Mail = (p) => (<S {...p}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="m3 7 9 6 9-6"/></S>);
export const Check = (p) => (<S {...p}><path d="M5 12l4 4 10-10"/></S>);
export const Sparkle = (p) => (<S {...p}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2 2M16 16l2 2M18 6l-2 2M8 16l-2 2"/></S>);
export const Grid = (p) => (<S {...p}><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></S>);
export const Store = (p) => (<S {...p}><path d="M4 9l1-5h14l1 5"/><path d="M4 9a3 3 0 0 0 6 0 3 3 0 0 0 4 0 3 3 0 0 0 6 0"/><path d="M5 11v9h14v-9"/></S>);
export const Megaphone = (p) => (<S {...p}><path d="M3 11v2l11 5V6L3 11z"/><path d="M14 8a4 4 0 0 1 0 8"/><path d="M6 13v5h3v-4"/></S>);
export const Users = (p) => (<S {...p}><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3 3-5 6-5s6 2 6 5"/><path d="M16 6a3 3 0 0 1 0 6M21 20c0-2.5-2-4-4-4.5"/></S>);
export const Gear = (p) => (<S {...p}><circle cx="12" cy="12" r="3"/><path d="M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M18.4 5.6l-2.1 2.1M7.7 16.3l-2.1 2.1"/></S>);
export const Coin = (p) => (<S {...p}><circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.5 9.5c0-1 1-1.6 2.5-1.6s2.5.7 2.5 1.7-1 1.4-2.5 1.4-2.5.5-2.5 1.5 1 1.7 2.5 1.7 2.5-.6 2.5-1.6"/></S>);
export const Pin = (p) => (<S {...p}><path d="M12 21s-7-6-7-11a7 7 0 0 1 14 0c0 5-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/></S>);
export const Phone = (p) => (<S {...p}><path d="M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2z"/></S>);
export const Globe = (p) => (<S {...p}><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/></S>);
export const Ig = (p) => (<S {...p}><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17" cy="7" r="1" fill="currentColor" stroke="none"/></S>);
export const Fb = (p) => (<S {...p}><path d="M14 8h2V5h-2a3 3 0 0 0-3 3v2H9v3h2v6h3v-6h2l1-3h-3V8a1 1 0 0 1 1-1z"/></S>);
export const Pin2 = (p) => (<S {...p}><circle cx="12" cy="12" r="9"/><path d="M10 18c1-4 1-6 1-6M9 9.5c0-2 6-3 6 1s-4 4-5 2"/></S>);
export const Yt = (p) => (<S {...p}><rect x="3" y="6" width="18" height="12" rx="3"/><path d="M11 9l4 3-4 3z" fill="currentColor" stroke="none"/></S>);
