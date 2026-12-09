
import { useEffect, useState } from "react";
import AuthenticatedImage from "../Components/AuthenticatedImage";
import { Outlet, NavLink, useNavigate } from "react-router-dom";
import {
  LayoutDashboard, Users, UserRound, CarFront,
  Megaphone, ClipboardList, Send, Wallet, CreditCard,
  Headset, Settings, Bell, Search, Menu, X,
  LogOut, ChevronDown, TrendingUp, QrCode, ShieldCheck,
  PanelLeftClose, PanelLeftOpen
} from "lucide-react";

import "../LayOuts/Css/AdminLayOut.css";
import API from "../services/api";
import { ADMIN_ROUTE_ACCESS } from "../Utils/roleAccess";
import { logoutCurrentSession } from "../Utils/logout";

const menuItems = [
  { name: "Dashboard", path: "/admin", icon: LayoutDashboard },
  { name: "Clients", path: "/admin/clients", icon: Users },
  { name: "Partners", path: "/admin/partners", icon: UserRound },
  { name: "Vehicles", path: "/admin/vehicles", icon: CarFront },
  { name: "Campaigns", path: "/admin/campaigns", icon: Megaphone },
  { name: "Assignments", path: "/admin/assignments", icon: ClipboardList },
  { name: "Ad Requests", path: "/admin/ad-requests", icon: Send },
  { name: "Earnings", path: "/admin/earnings", icon: Wallet },
  { name: "Payments", path: "/admin/payments", icon: CreditCard },
  { name: "Profit & Pricing", path: "/admin/profit", icon: TrendingUp },
  { name: "QR & ROI", path: "/admin/qr-analytics", icon: QrCode },
  { name: "Audit Logs", path: "/admin/audit", icon: ShieldCheck },
  { name: "Support", path: "/admin/support", icon: Headset },
];

function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [notifications, setNotifications] = useState([]);
  const [showNotifications, setShowNotifications] = useState(false);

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
  const navigate = useNavigate();
  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const visibleMenuItems = menuItems.filter((item) =>
    ADMIN_ROUTE_ACCESS[item.path]?.includes(user.role)
  );

  useEffect(() => {
    API.get("/notifications")
      .then((res) => setNotifications(res.data.notifications || []))
      .catch(() => setNotifications([]));
  }, []);

  const markNotificationRead = async (id) => {
    await API.put(`/notifications/${id}/read`).catch(() => null);
    setNotifications((items) => items.map((item) => item._id === id ? { ...item, read: true } : item));
  };

  // LOGOUT FUNCTION
  const handleLogout = async () => {
    const revoked = await logoutCurrentSession();
    if (!revoked) window.alert("You are signed out on this device, but server sessions could not be revoked.");
    navigate("/", { replace: true });
  };

  return (
    <div className="admin-layout">

      {sidebarOpen && (
        <div
          className="sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        className={`admin-sidebar ${sidebarOpen ? "sidebar-open" : ""} ${
          sidebarCollapsed ? "sidebar-collapsed" : ""
        }`}
      >

        <div className="sidebar-brand">
          <div className="sidebar-logo">V</div>

          <div className="sidebar-brand-text">
            <h2>eVijay Ads</h2>
            <span>ADMIN PANEL</span>
          </div>

          <button
            type="button"
            className="close-sidebar"
            onClick={handleCloseSidebar}
            title="Close sidebar"
            aria-label="Close sidebar"
          >
            <X size={20} />
          </button>
        </div>

        <div className="menu-heading">MAIN MENU</div>

        <nav className="sidebar-menu">
          {visibleMenuItems.map((item) => {
            const Icon = item.icon;

            return (
              <NavLink
                key={item.path}
                to={item.path}
                end={item.path === "/admin"}
                onClick={() => setSidebarOpen(false)}
                className={({ isActive }) =>
                  isActive ? "menu-link active" : "menu-link"
                }
              >
                <Icon size={19} />
                <span>{item.name}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="sidebar-bottom">

          <NavLink to="/admin/settings" className="menu-link">
            <Settings size={19} />
            <span>Settings</span>
          </NavLink>

          <button
            type="button"
            className="logout-link"
            onClick={handleLogout}
          >
            <LogOut size={19} />
            <span>Logout</span>
          </button>

        </div>
      </aside>

      <main className="admin-main">

        <header className="admin-header">

          <div className="header-left">

            <button
              type="button"
              className="menu-toggle"
              onClick={handleToggleSidebar}
              title={sidebarCollapsed ? "Open sidebar" : "Close sidebar"}
              aria-label={sidebarCollapsed ? "Open sidebar" : "Close sidebar"}
            >
              <span className="menu-toggle-mobile"><Menu size={22} /></span>
              <span className="menu-toggle-desktop">
                {sidebarCollapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
              </span>
            </button>

            <div>
              <h3>Admin Dashboard</h3>
              <p>Welcome back! Here's what's happening today.</p>
            </div>

          </div>

          <div className="header-actions">

            <div className="header-search">
              <Search size={17} />
              <input placeholder="Search anything..." />
            </div>

            <div style={{ position: "relative" }}>
              <button className="notification-btn" onClick={() => setShowNotifications((value) => !value)}>
                <Bell size={20} />
                {notifications.some((item) => !item.read) && <span></span>}
              </button>
              {showNotifications && (
                <div style={{ position: "absolute", right: 0, top: 42, width: 320, maxHeight: 380, overflowY: "auto", background: "white", border: "1px solid #e6eaf1", borderRadius: 12, boxShadow: "0 12px 30px rgba(30,50,80,.15)", zIndex: 50, padding: 8 }}>
                  {notifications.length === 0 && <p style={{ padding: 12, margin: 0, color: "#8793a5" }}>No notifications</p>}
                  {notifications.map((item) => (
                    <button key={item._id} type="button" onClick={() => markNotificationRead(item._id)} style={{ width: "100%", textAlign: "left", border: 0, borderBottom: "1px solid #edf0f5", background: item.read ? "white" : "#f3f7ff", padding: 12, cursor: "pointer" }}>
                      <strong style={{ display: "block", fontSize: 13 }}>{item.title}</strong>
                      <span style={{ display: "block", color: "#8793a5", fontSize: 12, marginTop: 4 }}>{item.message}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <button type="button" className="admin-profile" onClick={() => navigate("/admin/profile")} style={{ border: 0, background: "transparent", cursor: "pointer" }}>
              {user.profileImage ? (
                <AuthenticatedImage className="profile-avatar" src={user.profileImage} alt="Admin profile" />
              ) : (
                <div className="profile-avatar">{(user.name || "A").charAt(0).toUpperCase()}</div>
              )}

              <div className="profile-info">
                <strong>Admin</strong>
                <span>Administrator</span>
              </div>

              <ChevronDown size={16} />
            </button>

          </div>
        </header>

        <section className="admin-content">
          <Outlet />
        </section>

      </main>
    </div>
  );
}

export default AdminLayout;
