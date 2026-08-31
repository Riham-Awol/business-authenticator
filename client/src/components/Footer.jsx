import { useNavigate } from "react-router-dom";
import { useUI } from "../state";
import { Leaf, Ig, Fb, Pin2, Yt } from "../icons";
import AdvertiseModal from "../modals/AdvertiseModal";

export default function Footer() {
  const nav = useNavigate();
  const { openModal } = useUI();
  return (
    <footer className="site" id="about">
      <div className="wrap">
        <div className="foot-grid">
          <div className="foot-brand">
            <div className="brand"><span className="mark" style={{ color: "var(--forest)" }}><Leaf size={26} /></span><b>TERRA</b></div>
            <p>A hand-verified directory of real local businesses. Trusted makers, honest listings.</p>
            <div className="socials">
              <a title="Instagram"><Ig size={17} /></a>
              <a title="Facebook"><Fb size={17} /></a>
              <a title="Pinterest"><Pin2 size={17} /></a>
              <a title="YouTube"><Yt size={17} /></a>
            </div>
          </div>
          <div>
            <h5>Directory</h5>
            <ul>
              <li><a onClick={() => nav("/")}>Browse all</a></li>
              <li><a onClick={() => nav("/")}>Categories</a></li>
              <li><a onClick={() => nav("/")}>New this week</a></li>
              <li><a onClick={() => nav("/")}>Top rated</a></li>
            </ul>
          </div>
          <div>
            <h5>For business</h5>
            <ul>
              <li><a onClick={() => openModal(<AdvertiseModal />)}>List your business</a></li>
              <li><a onClick={() => openModal(<AdvertiseModal />)}>Advertise</a></li>
              <li><a onClick={() => openModal(<AdvertiseModal />)}>Boost a listing</a></li>
              <li><a>Verification</a></li>
            </ul>
          </div>
          <div>
            <h5>Company</h5>
            <ul>
              <li><a>Our story</a></li>
              <li><a>Trust & safety</a></li>
              <li><a>Privacy</a></li>
              <li><a>Terms</a></li>
            </ul>
          </div>
        </div>
        <div className="row between wrapf gap mt-l" style={{ paddingTop: 6 }}>
          <span className="small muted">Trusted by</span>
          <div className="foot-badges">
            <span className="foot-badge">✓ Verified</span>
            <span className="foot-badge">SSL Secure</span>
            <span className="foot-badge">Human-reviewed</span>
            <span className="foot-badge">Local-first</span>
          </div>
        </div>
        <div className="foot-bottom">© {new Date().getFullYear()} Terra. Timeless local. Thoughtfully verified.</div>
      </div>
    </footer>
  );
}
