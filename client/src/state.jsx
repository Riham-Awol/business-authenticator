// state.jsx — Auth, Meta, and UI (toast + modal) providers
import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { api, getToken, setToken } from "./api";

/* ---------------- Auth ---------------- */
const AuthCtx = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!getToken()) { setLoading(false); return; }
    api("/auth/me")
      .then((d) => setUser(d.user))
      .catch(() => setToken(null))
      .finally(() => setLoading(false));
  }, []);

  const login = (token, u) => { setToken(token); setUser(u); };
  const logout = () => { setToken(null); setUser(null); };
  const refresh = async () => { try { const d = await api("/auth/me"); setUser(d.user); } catch { /* ignore */ } };

  return <AuthCtx.Provider value={{ user, setUser, login, logout, refresh, loading }}>{children}</AuthCtx.Provider>;
}
export const useAuth = () => useContext(AuthCtx);

/* ---------------- Meta (categories, ad plans) ---------------- */
const MetaCtx = createContext(null);

export function MetaProvider({ children }) {
  const [meta, setMeta] = useState({ categories: [], adPlans: [] });
  useEffect(() => { api("/meta").then(setMeta).catch(() => {}); }, []);
  const catLabel = (id) => meta.categories.find((c) => c.id === id)?.label || id;
  const catIcon = (id) => meta.categories.find((c) => c.id === id)?.icon || "•";
  return <MetaCtx.Provider value={{ ...meta, catLabel, catIcon }}>{children}</MetaCtx.Provider>;
}
export const useMeta = () => useContext(MetaCtx);

/* ---------------- UI (toast + modal) ---------------- */
const UICtx = createContext(null);

export function UIProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const [modal, setModal] = useState(null); // { node, opts }

  const toast = useCallback((msg) => {
    const id = Math.random().toString(36).slice(2);
    setToasts((t) => [...t, { id, msg }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 2600);
  }, []);

  const openModal = useCallback((node, opts = {}) => setModal({ node, opts }), []);
  const closeModal = useCallback(() => setModal(null), []);

  useEffect(() => {
    if (!modal) return;
    const onKey = (e) => { if (e.key === "Escape" && !modal.opts.sticky) closeModal(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [modal, closeModal]);

  return (
    <UICtx.Provider value={{ toast, openModal, closeModal }}>
      {children}
      {modal && (
        <div
          className="overlay"
          onMouseDown={(e) => { if (e.target === e.currentTarget && !modal.opts.sticky) closeModal(); }}
        >
          <div className={"modal" + (modal.opts.wide ? " wide" : "")}>{modal.node}</div>
        </div>
      )}
      <div className="toasts">
        {toasts.map((t) => <div key={t.id} className="toast">{t.msg}</div>)}
      </div>
    </UICtx.Provider>
  );
}
export const useUI = () => useContext(UICtx);
