import { useNavigate, useLocation } from "react-router-dom";
import { useAuth, useUI } from "../state";
import { Leaf, Search, User, Bag, ArrowRight } from "../icons";
import AuthModal from "../modals/AuthModal";
import AccountModal from "../modals/AccountModal";
import AdvertiseModal from "../modals/AdvertiseModal";

export default function Header({ onSearch }) {
  const { user } = useAuth();
  const { openModal } = useUI();
  const nav = useNavigate();
  const loc = useLocation();

  const goSection = (id) => {
    if (loc.pathname !== "/") { nav("/"); setTimeout(() => scrollTo(id), 60); }
    else scrollTo(id);
  };
  const scrollTo = (id) => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" });

  return (
    <>
      <div className="announce">
        <div className="wrap">
          <span>✦ Hand-verified businesses</span>
          <span className="dot hideM">·</span>
          <span className="hideM">Free to browse</span>
          <span className="dot hideM">·</span>
          <span className="hideM">Trusted local makers</span>
        </div>
      </div>
      <header className="top">
        <div className="wrap">
          <div className="brand" style={{ cursor: "pointer" }} onClick={() => nav("/")}>
            <span className="mark"><Leaf size={30} /></span>
            <b>TERRA</b>
          </div>
          <nav className="mainnav">
            <a onClick={() => nav("/")}>Browse</a>
            <a onClick={() => goSection("categories")}>Categories</a>
            <a onClick={() => goSection("new")}>New</a>
            <a onClick={() => openModal(<AdvertiseModal />)}>Advertise</a>
            <a onClick={() => goSection("about")}>About</a>
          </nav>
          <div className="icons">
            <button className="iconbtn" title="Search" onClick={() => goSection("top")}><Search /></button>
            {user?.role === "admin" && (
              <button className="btn ghost sm" onClick={() => nav("/admin")}>Admin</button>
            )}
            {user ? (
              <>
                <button className="iconbtn" title="Account" onClick={() => openModal(<AccountModal />)}><User /></button>
                <button className="btn sm" onClick={() => openModal(<AccountModal />)}>{user.name.split(" ")[0]}</button>
              </>
            ) : (
              <>
                <button className="iconbtn" title="Sign in" onClick={() => openModal(<AuthModal mode="signin" />, { sticky: true })}><User /></button>
                <button className="btn pri sm" onClick={() => openModal(<AuthModal mode="signup" />, { sticky: true })}>
                  Join <ArrowRight size={15} className="arrow" />
                </button>
              </>
            )}
          </div>
        </div>
      </header>
    </>
  );
}
