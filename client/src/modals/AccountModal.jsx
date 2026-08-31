import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../api";
import { useAuth, useMeta, useUI } from "../state";
import BusinessRequestModal from "./BusinessRequestModal";
import AdvertiseModal from "./AdvertiseModal";

export default function AccountModal() {
  const { user, logout } = useAuth();
  const { catLabel } = useMeta();
  const { closeModal, openModal, toast } = useUI();
  const nav = useNavigate();
  const [data, setData] = useState(null);

  useEffect(() => {
    api("/businesses/mine/list").then(setData).catch(() => setData({ businesses: [], pending: [] }));
  }, []);

  if (!user) return null;
  const mine = data?.businesses || [];
  const pending = data?.pending || [];

  return (
    <>
      <div className="modal-head">
        <div>
          <h2>{user.name}</h2>
          <div className="muted small" style={{ marginTop: 3 }}>{user.email} · {user.role}</div>
        </div>
        <button className="x" onClick={closeModal}>×</button>
      </div>
      <div className="modal-body">
        {user.role === "admin" && (
          <button className="btn pri block" onClick={() => { closeModal(); nav("/admin"); }}>Open admin dashboard</button>
        )}

        {user.role !== "admin" && (
          <>
            <div className="tiny muted" style={{ textTransform: "uppercase", letterSpacing: ".08em", marginBottom: 8 }}>My businesses</div>
            {mine.map((b) => (
              <div key={b.id} className="req row between center" style={{ padding: 14, marginBottom: 10 }}>
                <div>
                  <div className="row center gap-s"><b>{b.name}</b>
                    <span className={"badge " + (b.status === "approved" ? "verified" : b.status === "rejected" ? "rejected" : "pending")}>{b.status}</span>
                  </div>
                  <div className="muted small">{catLabel(b.type)}</div>
                </div>
                {b.status === "approved" && (
                  <button className="btn sm" onClick={() => openModal(<AdvertiseModal businessId={b.id} />)}>Advertise</button>
                )}
              </div>
            ))}
            {pending.map((r) => (
              <div key={r.id} className="hint warm" style={{ marginBottom: 10 }}>⏳ {r.business.name} is pending review.</div>
            ))}
            {mine.length === 0 && pending.length === 0 && (
              <div className="hint">Browsing as a {user.role}. List a business to get verified and advertise.</div>
            )}
            {pending.length === 0 && (
              <button className="btn block mt-s" onClick={() => openModal(<BusinessRequestModal />, { sticky: true })}>
                + Authenticate a business
              </button>
            )}
          </>
        )}

        <button className="btn ghost block mt" onClick={() => { logout(); closeModal(); toast("Signed out"); nav("/"); }}>
          Sign out
        </button>
      </div>
    </>
  );
}
