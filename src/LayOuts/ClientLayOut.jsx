import { useState } from "react";
import AuthenticatedImage from "../Components/AuthenticatedImage";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Megaphone, CarFront, IndianRupee, FileText,
  LogOut, UserRound, Settings, QrCode, Calculator,
  Menu, X, PanelLeftClose, PanelLeftOpen
} from "lucide-react";
import "./Css/ClientLayOut.css";
import { logoutCurrentSession } from "../Utils/logout";

function ClientLayOut() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");

  const handleToggleSidebar = () => {
    if (window.innerWidth <= 900) {
      setSidebarOpen((prev) => !prev);
    } else {
      setSidebarCollapsed((prev) => !prev);
    }
  };

  const handleCloseSidebar = () => {
    if (window.innerWidth <= 900) {
      setSidebarOpen(false);
    } else {
      setSidebarCollapsed(true);
    }
  };

  const logout = async () => {
    const revoked = await logoutCurrentSession();
    if (!revoked) window.alert("You are signed out on this device, but server sessions could not be revoked.");
    navigate("/client/login", { replace: true });
  };
  const items = [
    ["/client", "Dashboard", LayoutDashboard],
    ["/client/campaigns", "My Campaigns", Megaphone],
    ["/client/vehicles", "My Vehicles", CarFront],
    ["/client/qr-reports", "QR Scans", QrCode],
    ["/client/roi", "ROI Calculator", Calculator],
    ["/client/billing", "Billing", IndianRupee],
    ["/client/reports", "Reports", FileText],
    ["/client/profile", "My Profile", UserRound],
    ["/client/settings", "Settings", Settings],
  ];
  return (
    <div className="client-layout">
      {sidebarOpen && (
        <div
          className="client-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`client-sidebar ${sidebarOpen ? "sidebar-open" : ""} ${
          sidebarCollapsed ? "sidebar-collapsed" : ""
        }`}
      >
        <div className="client-brand">
          <i>V</i>
          <span>eVijay Ads</span>
          <button
            type="button"
            className="client-close-sidebar"
            onClick={handleCloseSidebar}
            title="Close sidebar"
            aria-label="Close sidebar"
          >
            <X size={19} />
          </button>
        </div>
        <nav className="client-nav">
          {items.map(([path, label, Icon]) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/client"}
              onClick={() => setSidebarOpen(false)}
            >
              <Icon size={18} /><span>{label}</span>
            </NavLink>
          ))}
          <button type="button" onClick={logout}><LogOut size={18} /><span>Logout</span></button>
        </nav>
      </aside>
      <main className="client-main">
        <header className="client-header">
          <div className="client-header-left">
            <button
              type="button"
              className="client-menu-toggle"
              onClick={handleToggleSidebar}
              title={sidebarCollapsed ? "Open sidebar" : "Close sidebar"}
              aria-label={sidebarCollapsed ? "Open sidebar" : "Close sidebar"}
            >
              <span className="client-toggle-mobile"><Menu size={21} /></span>
              <span className="client-toggle-desktop">
                {sidebarCollapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
              </span>
            </button>
            <div><h2>Advertiser Portal</h2><p>{user.name || "Client account"}</p></div>
          </div>
          <button type="button" onClick={() => navigate("/client/profile")} style={{ border: 0, background: "transparent", cursor: "pointer", display: "flex", alignItems: "center", gap: 8 }}>
            {user.profileImage ? (
              <AuthenticatedImage src={user.profileImage} alt="Client profile" style={{ width: 38, height: 38, borderRadius: "50%", objectFit: "cover" }} />
            ) : (
              <div style={{ width: 38, height: 38, borderRadius: "50%", background: "#edf3ff", color: "#3478df", display: "grid", placeItems: "center", fontWeight: "bold" }}>{(user.name || "C").charAt(0).toUpperCase()}</div>
            )}
          </button>
        </header>
        <section className="client-content"><Outlet /></section>
      </main>
    </div>
  );
}

export default ClientLayOut;