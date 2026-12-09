
import { useEffect, useRef, useState } from "react";
import { useNavigate, Navigate } from "react-router-dom";
import {
  LayoutDashboard,
  UserRound,
  CarFront,
  MapPin,
  LogOut,
  Phone,
  Mail,
  ShieldCheck,
  Activity,
  Clock,
  Navigation,
  MapPinned,
  Megaphone,
  Wallet,
  Headset,
  Send,
  RefreshCw,
  Menu,
  X,
  PanelLeftClose,
  PanelLeftOpen,
} from "lucide-react";

import API from "../services/api";
import { logoutCurrentSession } from "../Utils/logout";
import ProfileSettings from "../Components/ProfileSettings";
import AuthenticatedImage from "../Components/AuthenticatedImage";
import "../LayOuts/Css/PartnerDashboard.css";

const gpsIntervalSetting = import.meta.env.VITE_GPS_UPDATE_INTERVAL_SECONDS;
const configuredGpsInterval = Number(gpsIntervalSetting);
if (
  gpsIntervalSetting &&
  (!Number.isFinite(configuredGpsInterval) || configuredGpsInterval < 1)
) {
  console.error("VITE_GPS_UPDATE_INTERVAL_SECONDS must be at least 1.");
}
const GPS_UPDATE_INTERVAL_MS =
  Number.isFinite(configuredGpsInterval) && configuredGpsInterval >= 1
    ? configuredGpsInterval * 1000
    : 10_000;
const supportPhone = String(import.meta.env.VITE_SUPPORT_PHONE || "").trim();
const supportPhoneHref = supportPhone.replace(/[^\d+]/g, "");

const maskBankAccount = (value) => {
  const account = String(value || "").trim();
  return account.length <= 4 ? "****" : `****${account.slice(-4)}`;
};

function PartnerDashboard() {
  const navigate = useNavigate();

  const [partnerData, setPartnerData] = useState(null);
  const [activeTab, setActiveTab] = useState("Dashboard");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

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

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const [tracking, setTracking] = useState(false);
  const [gpsMessage, setGpsMessage] = useState("");

  const [currentAssignment, setCurrentAssignment] = useState(null);
  const [previousAssignments, setPreviousAssignments] = useState([]);
  const [upcomingAssignments, setUpcomingAssignments] = useState([]);

  const [adRequests, setAdRequests] = useState([]);
  const [requestLoading, setRequestLoading] = useState(false);
  const [adMessage, setAdMessage] = useState("");

  const [earningData, setEarningData] = useState({
    monthlyEarnings: 0,
    lifetimeEarnings: 0,
    pendingAmount: 0,
    paidAmount: 0,
    totalActiveDays: 0,
  });
  const [earnings, setEarnings] = useState([]);
  const [payoutBatches, setPayoutBatches] = useState([]);

  const [tickets, setTickets] = useState([]);
  const [ticketForm, setTicketForm] = useState({
    subject: "",
    category: "Technical",
    priority: "Medium",
    description: "",
  });
  const [ticketMessage, setTicketMessage] = useState("");
  const [ticketLoading, setTicketLoading] = useState(false);
  const [installationFile, setInstallationFile] = useState(null);
  const [installationMessage, setInstallationMessage] = useState("");
  const [installationLoading, setInstallationLoading] = useState(false);

  const gpsWatchId = useRef(null);
  const lastSentTime = useRef(0);

  const user = JSON.parse(localStorage.getItem("user") || "null");
  const token = localStorage.getItem("token");

  const partner = partnerData?.partner;
  const vehicle = partnerData?.vehicle;
  const currentAdRunning = currentAssignment?.status === "Active";
  const assignmentHistory = [
    currentAssignment,
    ...previousAssignments,
    ...upcomingAssignments,
  ].filter(Boolean);
  const requestWasFulfilled = (request) => {
    const requestCreatedAt = new Date(request.createdAt).getTime();
    return assignmentHistory.some((assignment) => {
      const assignmentCreatedAt = new Date(assignment.createdAt).getTime();
      return Number.isFinite(requestCreatedAt) &&
        Number.isFinite(assignmentCreatedAt) &&
        assignmentCreatedAt >= requestCreatedAt;
    });
  };
  const openAdRequests = adRequests.filter(
    (request) => !requestWasFulfilled(request)
  );
  const pendingRequest = openAdRequests.some(
    (request) => request.status === "Pending"
  );
  const approvedRequest = openAdRequests.some(
    (request) => request.status === "Approved"
  );
  const hasUpcomingAssignment = upcomingAssignments.length > 0;
  const requestBlocked = pendingRequest || approvedRequest || hasUpcomingAssignment;
  const requestButtonText = pendingRequest
    ? "REQUEST PENDING"
    : approvedRequest
      ? "APPROVED - AWAITING AD"
      : hasUpcomingAssignment
        ? "AD SCHEDULED"
        : "I WANT AN AD";
  const requestGuidance = pendingRequest
    ? "Your request is waiting for admin review. After approval, an admin must assign a campaign to your vehicle."
    : approvedRequest
      ? "Your request is approved. An admin still needs to assign a campaign to your vehicle before an ad appears."
      : hasUpcomingAssignment
        ? "An advertisement has been scheduled and will appear when its start date begins."
        : "Ads are not assigned automatically. After you request one, an admin must approve it and assign a campaign to your vehicle.";

  // FETCH ALL PARTNER DATA
  const fetchDashboardData = async (showLoader = false) => {
    try {
      if (showLoader) setLoading(true);

      const profileResponse = await API.get("/partners/me");
      setPartnerData(profileResponse.data);

      const results = await Promise.allSettled([
        API.get("/assignments/my-assignments"),
        API.get("/ad-requests/my-requests"),
        API.get("/earnings/my-earnings"),
        API.get("/support"),
      ]);

      // ASSIGNMENTS
      if (results[0].status === "fulfilled") {
        const data = results[0].value.data;

        setCurrentAssignment(data.currentAssignment || null);
        setPreviousAssignments(data.previousAssignments || []);
        setUpcomingAssignments(data.upcomingAssignments || []);
      }

      // AD REQUESTS
      if (results[1].status === "fulfilled") {
        const data = results[1].value.data;

        setAdRequests(
          data.requests || data.adRequests || []
        );
      }

      // EARNINGS
      if (results[2].status === "fulfilled") {
        const data = results[2].value.data;

        setEarningData({
          monthlyEarnings: data.summary?.monthlyEarnings || 0,
          lifetimeEarnings: data.summary?.lifetimeEarnings || 0,
          pendingAmount: data.summary?.pendingAmount || 0,
          paidAmount: data.summary?.paidAmount || 0,
          totalActiveDays: data.summary?.totalActiveDays || 0,
        });

        setEarnings(data.earnings || []);
        setPayoutBatches(data.payoutBatches || []);
      }

      // SUPPORT TICKETS
      if (results[3].status === "fulfilled") {
        const data = results[3].value.data;

        setTickets(data.tickets || []);
      }

      setError("");
    } catch (err) {
      setError(
        err.response?.data?.message ||
        "Unable to load partner details"
      );
    } finally {
      if (showLoader) setLoading(false);
    }
  };

  useEffect(() => {
    if (token && user?.role === "partner") {
      fetchDashboardData(true);

      const interval = setInterval(() => {
        fetchDashboardData(false);
      }, 30000);

      return () => clearInterval(interval);
    } else {
      setLoading(false);
    }
  }, []);

  // STOP GPS
  const stopGpsTracking = () => {
    if (
      gpsWatchId.current !== null &&
      navigator.geolocation
    ) {
      navigator.geolocation.clearWatch(gpsWatchId.current);
    }

    gpsWatchId.current = null;
    setTracking(false);
    setGpsMessage("GPS tracking stopped.");
  };

  // START GPS
  const startGpsTracking = async () => {
    if (!currentAdRunning) {
      setGpsMessage("GPS tracking is available only while an active ad assignment is running.");
      return;
    }

    if (!vehicle?._id) {
      setGpsMessage("Vehicle information is not available.");
      return;
    }

    if (!navigator.geolocation) {
      setGpsMessage("GPS is not supported by this browser.");
      return;
    }

    if (gpsWatchId.current !== null) return;

    const consent = window.confirm(
      "Share your vehicle location with eVijay Ads while GPS tracking is running? Location is sent at the configured interval for campaign operations. You can stop tracking at any time."
    );
    if (!consent) {
      setGpsMessage("GPS tracking was not started; location consent was not given.");
      return;
    }

    try {
      await API.post("/partners/me/gps-consent", { accepted: true });
    } catch (err) {
      setGpsMessage(err.response?.data?.message || "Unable to save location consent.");
      return;
    }

    setGpsMessage("Requesting GPS permission...");
    lastSentTime.current = 0;

    gpsWatchId.current = navigator.geolocation.watchPosition(
      async (position) => {
        const currentTime = Date.now();

        if (currentTime - lastSentTime.current < GPS_UPDATE_INTERVAL_MS) return;

        lastSentTime.current = currentTime;

        const locationData = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          speed: position.coords.speed ?? null,
        };

        try {
          await API.put(
            `/vehicles/${vehicle._id}/location`,
            locationData
          );

          setTracking(true);
          setGpsMessage("GPS location updated successfully.");
        } catch (err) {
          if ([400, 403, 409].includes(err.response?.status)) {
            if (gpsWatchId.current !== null) {
              navigator.geolocation.clearWatch(gpsWatchId.current);
              gpsWatchId.current = null;
            }
            setTracking(false);
          }
          setGpsMessage(
            err.response?.data?.message ||
            "Unable to send GPS location to server."
          );
        }
      },
      (gpsError) => {
        let message = "Unable to get GPS location.";

        if (gpsError.code === 1) {
          message = "Location permission denied. Please allow location access.";
        } else if (gpsError.code === 2) {
          message = "GPS location is unavailable.";
        } else if (gpsError.code === 3) {
          message = "GPS request timed out. Please try again.";
        }

        setGpsMessage(message);
        setTracking(false);

        if (gpsWatchId.current !== null) {
          navigator.geolocation.clearWatch(gpsWatchId.current);
          gpsWatchId.current = null;
        }
      },
      {
        enableHighAccuracy: true,
        maximumAge: 5000,
        timeout: 15000,
      }
    );

    setTracking(true);
  };

  // GPS CLEANUP
  useEffect(() => {
    return () => {
      if (
        gpsWatchId.current !== null &&
        navigator.geolocation
      ) {
        navigator.geolocation.clearWatch(gpsWatchId.current);
      }
    };
  }, []);

  // LOGOUT
  const handleLogout = () => {
    stopGpsTracking();
    logoutCurrentSession().then((revoked) => {
      if (!revoked) window.alert("You are signed out on this device, but server sessions could not be revoked.");
      navigate("/", { replace: true });
    });
  };

  // SEND AD REQUEST
  const handleAdRequest = async () => {
    if (requestBlocked) {
      setAdMessage(requestGuidance);
      return;
    }

    try {
      setRequestLoading(true);
      setAdMessage("");

      const response = await API.post("/ad-requests", {
        message: "I want an advertisement for my vehicle.",
      });

      setAdMessage(
        response.data.message || "Ad request sent successfully."
      );

      await fetchDashboardData(false);
    } catch (err) {
      setAdMessage(
        err.response?.data?.message ||
        "Unable to send ad request."
      );
    } finally {
      setRequestLoading(false);
    }
  };

  // SUPPORT FORM CHANGE
  const handleTicketChange = (e) => {
    setTicketForm({
      ...ticketForm,
      [e.target.name]: e.target.value,
    });
  };

  // CREATE SUPPORT TICKET
  const handleCreateTicket = async (e) => {
    e.preventDefault();

    try {
      setTicketLoading(true);
      setTicketMessage("");

      const response = await API.post("/support", ticketForm);

      setTicketMessage(
        response.data.message || "Support ticket created successfully."
      );

      setTicketForm({
        subject: "",
        category: "Technical",
        priority: "Medium",
        description: "",
      });

      const ticketResponse = await API.get("/support");
      setTickets(ticketResponse.data.tickets || []);
    } catch (err) {
      setTicketMessage(
        err.response?.data?.message ||
        "Unable to create support ticket."
      );
    } finally {
      setTicketLoading(false);
    }
  };

  const handleTicketReply = async (e, ticket) => {
    e.preventDefault();
    const form = e.currentTarget;
    const message = new FormData(form).get("message")?.toString().trim();
    if (!message) return;

    try {
      const response = await API.post(`/support/${ticket._id}/activity`, {
        message,
      });
      setTickets((previous) =>
        previous.map((item) =>
          item._id === ticket._id ? response.data.ticket : item
        )
      );
      form.reset();
    } catch (err) {
      setTicketMessage(
        err.response?.data?.message || "Unable to send ticket reply."
      );
    }
  };

  const submitInstallationPhoto = async (e) => {
    e.preventDefault();
    if (!currentAssignment?._id || !installationFile || !partner?._id) return;

    try {
      setInstallationLoading(true);
      setInstallationMessage("");
      const fileData = new FormData();
      fileData.append("file", installationFile);
      fileData.append("category", "installation_photo");
      fileData.append("partnerId", partner._id);
      const upload = await API.post("/files/upload", fileData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      await API.post(
        `/assignments/${currentAssignment._id}/installation-photo`,
        {
          photoUrl: upload.data.downloadUrl,
          latitude: vehicle?.latitude ?? "",
          longitude: vehicle?.longitude ?? "",
        }
      );
      setInstallationFile(null);
      setInstallationMessage("Installation photo submitted for verification.");
      await fetchDashboardData(false);
    } catch (err) {
      setInstallationMessage(
        err.response?.data?.message || "Unable to submit installation photo."
      );
    } finally {
      setInstallationLoading(false);
    }
  };

  if (!token || !user || user.role !== "partner") {
    return <Navigate to="/" replace />;
  }

  if (loading) {
    return (
      <div className="partner-loading">
        Loading Partner Dashboard...
      </div>
    );
  }

  if (error) {
    return (
      <div className="partner-error">
        <h2>Unable to load dashboard</h2>
        <p>{error}</p>
        <button onClick={handleLogout}>Logout</button>
      </div>
    );
  }

  const partnerStatus = (partner?.status || "Pending").toLowerCase();
  const vehicleStatus = (vehicle?.status || "Unavailable").toLowerCase();
  const gpsStatus = (vehicle?.gpsStatus || "Unavailable").toLowerCase();

  const formatCurrency = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

  const menuItems = [
    { name: "Dashboard", icon: LayoutDashboard },
    { name: "Ads", icon: Megaphone },
    { name: "Earnings", icon: Wallet },
    { name: "My Profile", icon: UserRound },
    { name: "Settings", icon: RefreshCw },
    { name: "My Vehicle", icon: CarFront },
    { name: "GPS Tracking", icon: MapPin },
    { name: "Support", icon: Headset },
  ];

  return (
    <div className="partner-app">

      {sidebarOpen && (
        <div
          className="partner-sidebar-overlay"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* SIDEBAR */}
      <aside
        className={`partner-sidebar ${sidebarOpen ? "sidebar-open" : ""} ${
          sidebarCollapsed ? "sidebar-collapsed" : ""
        }`}
      >
        <div className="partner-brand">
          <div className="partner-brand-icon">
            <CarFront size={25} />
          </div>

          <div className="partner-brand-text">
            <h2>eVijay Ads</h2>
            <span>Partner Portal</span>
          </div>

          <button
            type="button"
            className="partner-close-sidebar"
            onClick={handleCloseSidebar}
            title="Close sidebar"
            aria-label="Close sidebar"
          >
            <X size={19} />
          </button>
        </div>

        <p className="partner-menu-title">MAIN MENU</p>

        <nav className="partner-nav">
          {menuItems.map((item) => {
            const Icon = item.icon;

            return (
              <button
                type="button"
                key={item.name}
                className={`partner-menu-item ${
                  activeTab === item.name ? "active" : ""
                }`}
                onClick={() => {
                  setActiveTab(item.name);
                  setSidebarOpen(false);
                }}
              >
                <Icon size={18} />
                <span>{item.name}</span>
              </button>
            );
          })}
        </nav>

        <div className="partner-sidebar-bottom">
          <button className="partner-logout" onClick={handleLogout}>
            <LogOut size={18} />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="partner-main">

        {/* HEADER */}
        <header className="partner-topbar">
          <div className="partner-topbar-left">
            <button
              type="button"
              className="partner-menu-toggle"
              onClick={handleToggleSidebar}
              title={sidebarCollapsed ? "Open sidebar" : "Close sidebar"}
              aria-label={sidebarCollapsed ? "Open sidebar" : "Close sidebar"}
            >
              <span className="partner-toggle-mobile"><Menu size={21} /></span>
              <span className="partner-toggle-desktop">
                {sidebarCollapsed ? <PanelLeftOpen size={20} /> : <PanelLeftClose size={20} />}
              </span>
            </button>
            <div>
              <h1>{activeTab === "Dashboard" ? "Partner Dashboard" : activeTab}</h1>
              <p>Welcome to your eVijay Ads Partner Portal</p>
            </div>
          </div>

          <button type="button" className="partner-user" onClick={() => setActiveTab("My Profile")} style={{ border: 0, background: "transparent", cursor: "pointer", textAlign: "left" }}>
            {partner?.profileImage ? (
              <AuthenticatedImage className="partner-avatar" src={partner.profileImage} alt="Partner profile" />
            ) : (
              <div className="partner-avatar">
                {(partner?.name || user.name || "P").charAt(0).toUpperCase()}
              </div>
            )}

            <div>
              <strong>{partner?.name || user.name}</strong>
              <small>Partner Account</small>
            </div>
          </button>
        </header>

        {/* DASHBOARD */}
        {activeTab === "Dashboard" && (
          <>
            <section className="partner-welcome">
              <div>
                <h2>Welcome back, {partner?.name || user.name}!</h2>
                <p>
                  Manage your advertisements, earnings, profile and vehicle details.
                </p>
              </div>

              <div className="partner-welcome-icon">
                <LayoutDashboard size={35} />
              </div>
            </section>

            <h2 className="partner-section-title">Account Overview</h2>

            <div className="partner-grid">
              <section className="partner-card">
                <div className="partner-card-heading">
                  <div className="partner-card-icon">
                    <UserRound size={21} />
                  </div>
                  <div>
                    <h3>My Profile</h3>
                    <p>Your registered partner information</p>
                  </div>
                </div>

                <div className="partner-info-row">
                  <span className="partner-info-label">Name</span>
                  <span className="partner-info-value">{partner?.name || "N/A"}</span>
                </div>

                <div className="partner-info-row">
                  <span className="partner-info-label"><Mail size={14} /> Email</span>
                  <span className="partner-info-value">{partner?.email || user.email || "N/A"}</span>
                </div>

                <div className="partner-info-row">
                  <span className="partner-info-label"><Phone size={14} /> Phone</span>
                  <span className="partner-info-value">{partner?.phone || "N/A"}</span>
                </div>

                <div className="partner-info-row">
                  <span className="partner-info-label"><MapPin size={14} /> City</span>
                  <span className="partner-info-value">{partner?.city || "N/A"}</span>
                </div>

                <div className="partner-info-row">
                  <span className="partner-info-label"><ShieldCheck size={14} /> Account Status</span>
                  <span className={`partner-status ${partnerStatus}`}>
                    {partner?.status || "Pending"}
                  </span>
                </div>
              </section>

              <section className="partner-card">
                <div className="partner-card-heading">
                  <div className="partner-card-icon">
                    <CarFront size={22} />
                  </div>
                  <div>
                    <h3>My Vehicle Details</h3>
                    <p>Your registered vehicle information</p>
                  </div>
                </div>

                {vehicle ? (
                  <>
                    <div className="partner-info-row">
                      <span className="partner-info-label">Vehicle Number</span>
                      <span className="partner-info-value">{vehicle.vehicleNumber}</span>
                    </div>

                    <div className="partner-info-row">
                      <span className="partner-info-label">Vehicle Type</span>
                      <span className="partner-info-value">{vehicle.vehicleType || "N/A"}</span>
                    </div>

                    <div className="partner-info-row">
                      <span className="partner-info-label">City</span>
                      <span className="partner-info-value">{vehicle.city || "N/A"}</span>
                    </div>

                    <div className="partner-info-row">
                      <span className="partner-info-label">Vehicle Status</span>
                      <span className={`partner-status ${vehicleStatus}`}>
                        {vehicle.status || "Unavailable"}
                      </span>
                    </div>

                    <div className="partner-info-row">
                      <span className="partner-info-label"><Activity size={14} /> GPS Status</span>
                      <span className={`partner-status ${gpsStatus}`}>
                        {vehicle.gpsStatus || "Unavailable"}
                      </span>
                    </div>
                  </>
                ) : (
                  <p className="partner-empty">Vehicle record not found. Please contact Admin.</p>
                )}
              </section>
            </div>

            <h2 className="partner-section-title">Earnings Overview</h2>

            <div className="partner-stats-grid">
              <div className="partner-stat-card">
                <span>Lifetime Earnings</span>
                <strong>{formatCurrency(earningData.lifetimeEarnings)}</strong>
              </div>

              <div className="partner-stat-card">
                <span>Monthly Earnings</span>
                <strong>{formatCurrency(earningData.monthlyEarnings)}</strong>
              </div>

              <div className="partner-stat-card">
                <span>Pending Amount</span>
                <strong>{formatCurrency(earningData.pendingAmount)}</strong>
              </div>

              <div className="partner-stat-card">
                <span>Paid Amount</span>
                <strong>{formatCurrency(earningData.paidAmount)}</strong>
              </div>
            </div>

            {earningData.pendingAmount > 0 && (
              <div style={{ marginTop: 14, background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 12, padding: "12px 16px", color: "#92400e", fontSize: 13 }}>
                <strong>Pending Payout Notice:</strong> {formatCurrency(earningData.pendingAmount)} is accrued and awaiting payout settlement.
                {!partner?.upiId && !partner?.bankAccountNumber && " Please ask Admin to add your UPI/Bank payout details."}
              </div>
            )}
          </>
        )}

        {/* ADS */}
        {activeTab === "Ads" && (
          <>
            <section className="partner-welcome">
              <div>
                <h2>My Advertisements</h2>
                <p>Check your current advertisement and request a new ad.</p>
              </div>
              <div className="partner-welcome-icon">
                <Megaphone size={35} />
              </div>
            </section>

            <h2 className="partner-section-title">Current Advertisement</h2>

            <section className="partner-card">
              {currentAssignment ? (
                <>
                  <div className="partner-ad-running">
                    <span
                      className={`partner-status ${currentAdRunning ? "online" : currentAssignment.status?.toLowerCase()}`}
                    >
                      {currentAdRunning
                        ? "RUNNING"
                        : currentAssignment.status?.toUpperCase()}
                    </span>
                  </div>

                  <div className="partner-info-row">
                    <span className="partner-info-label">Campaign</span>
                    <span className="partner-info-value">
                      {currentAssignment.campaignName || "N/A"}
                    </span>
                  </div>

                  {currentAssignment.campaign?.clientName && (
                    <div className="partner-info-row">
                      <span className="partner-info-label">Brand</span>
                      <span className="partner-info-value">
                        {currentAssignment.campaign.clientName}
                      </span>
                    </div>
                  )}

                  {currentAssignment.campaign?.description && (
                    <div className="partner-info-row">
                      <span className="partner-info-label">Ad details</span>
                      <span className="partner-info-value">
                        {currentAssignment.campaign.description}
                      </span>
                    </div>
                  )}

                  {currentAssignment.creativeFile && (
                    <div className="partner-info-row">
                      <span className="partner-info-label">Creative</span>
                      <span className="partner-info-value">
                        {currentAssignment.creativeFile.mimeType?.startsWith("image/") ? (
                          <AuthenticatedImage
                            src={`/api/files/${currentAssignment.creativeFile.storedName}`}
                            alt={currentAssignment.creativeFile.originalName}
                            style={{ maxWidth: 240, maxHeight: 180, objectFit: "contain" }}
                          />
                        ) : (
                          currentAssignment.creativeFile.originalName
                        )}
                      </span>
                    </div>
                  )}

                  <div className="partner-info-row">
                    <span className="partner-info-label">Vehicle</span>
                    <span className="partner-info-value">
                      {currentAssignment.vehicleNumber || vehicle?.vehicleNumber || "N/A"}
                    </span>
                  </div>

                  <div className="partner-info-row">
                    <span className="partner-info-label">Start Date</span>
                    <span className="partner-info-value">
                      {currentAssignment.startDate
                        ? new Date(currentAssignment.startDate).toLocaleDateString()
                        : "N/A"}
                    </span>
                  </div>

                  <div className="partner-info-row">
                    <span className="partner-info-label">End Date</span>
                    <span className="partner-info-value">
                      {currentAssignment.endDate
                        ? new Date(currentAssignment.endDate).toLocaleDateString()
                        : "N/A"}
                    </span>
                  </div>

                  <div className="partner-info-row">
                    <span className="partner-info-label">Active Days</span>
                    <span className="partner-info-value">
                        {currentAssignment.activeDays || 0}
                    </span>
                  </div>

                  <div className="partner-info-row">
                    <span className="partner-info-label">Daily Earning</span>
                    <span className="partner-info-value">
                        {formatCurrency(currentAssignment.partnerDailyRate)}
                    </span>
                  </div>
                  <div className="partner-info-row">
                    <span className="partner-info-label">Current Ad Earnings</span>
                    <span className="partner-info-value">
                        {formatCurrency(
                          Number(currentAssignment.activeDays || 0) *
                            Number(currentAssignment.partnerDailyRate || 0)
                        )}
                    </span>
                  </div>
                  {["Active", "Paused"].includes(currentAssignment.status) && (
                    <form onSubmit={submitInstallationPhoto} className="partner-support-form">
                      <label>
                        {currentAssignment.verificationStatus === "Approved"
                          ? "Submit Fresh Spot-Check Cover Photo (Optional)"
                          : "Stepney cover installation photo"}
                      </label>
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(e) =>
                          setInstallationFile(e.target.files?.[0] || null)
                        }
                        required
                      />
                      <button
                        type="submit"
                        className="partner-primary-btn"
                        disabled={installationLoading}
                      >
                        {installationLoading ? "Uploading..." : "Submit for verification"}
                      </button>
                      {installationMessage && (
                        <p className="partner-message">{installationMessage}</p>
                      )}
                      <span>
                        Verification: {currentAssignment.verificationStatus || "Not Submitted"}
                      </span>
                    </form>
                  )}
                  {!currentAdRunning && (
                    <>
                      {requestBlocked && (
                        <p className="partner-message">{requestGuidance}</p>
                      )}
                      <button
                        type="button"
                        className="partner-primary-btn"
                        onClick={handleAdRequest}
                        disabled={requestLoading || requestBlocked}
                      >
                        <Send size={16} />
                        {requestLoading ? "Sending Request..." : requestButtonText}
                      </button>
                    </>
                  )}
                </>
              ) : (
                <div className="partner-no-ad">
                  <Megaphone size={38} />
                  <h3>No Active Advertisement</h3>
                  <p>You currently do not have an active advertisement.</p>
                  {upcomingAssignments[0] && (
                    <p className="partner-message">
                      Next ad: {upcomingAssignments[0].campaignName} starts{" "}
                      {new Date(upcomingAssignments[0].startDate).toLocaleDateString()}.
                    </p>
                  )}
                  <p className="partner-message">{requestGuidance}</p>

                  <button
                    type="button"
                    className="partner-primary-btn"
                    onClick={handleAdRequest}
                    disabled={requestLoading || requestBlocked}
                  >
                    <Send size={16} />
                    {requestLoading ? "Sending Request..." : requestButtonText}
                  </button>

                  {adMessage && (
                    <p className="partner-message">{adMessage}</p>
                  )}
                </div>
              )}
            </section>

            <h2 className="partner-section-title">Ad Request History</h2>

            {adRequests.length > 0 ? (
              <div className="partner-table-wrapper">
                <table className="partner-table">
                  <thead>
                    <tr>
                      <th>Vehicle</th>
                      <th>Request Date</th>
                      <th>Status</th>
                      <th>Admin Remarks</th>
                    </tr>
                  </thead>
                  <tbody>
                    {adRequests.map((request) => (
                      <tr key={request._id}>
                        <td>{request.vehicleNumber || "N/A"}</td>
                        <td>
                          {request.createdAt
                            ? new Date(request.createdAt).toLocaleDateString()
                            : "N/A"}
                        </td>
                        <td>
                          <span className={`partner-status ${request.status?.toLowerCase()}`}>
                            {request.status}
                          </span>
                        </td>
                        <td>{request.adminRemarks || "No remarks"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <section className="partner-card">
                <p className="partner-empty">No ad requests found.</p>
              </section>
            )}

            <h2 className="partner-section-title">Previous Advertisements</h2>

            {previousAssignments.length > 0 ? (
              <div className="partner-table-wrapper">
                <table className="partner-table">
                  <thead>
                    <tr>
                      <th>Campaign</th>
                      <th>Vehicle</th>
                      <th>Start Date</th>
                      <th>End Date</th>
                      <th>Active Days</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {previousAssignments.map((item) => (
                      <tr key={item._id}>
                        <td>{item.campaignName || "N/A"}</td>
                        <td>{item.vehicleNumber || "N/A"}</td>
                        <td>{item.startDate ? new Date(item.startDate).toLocaleDateString() : "N/A"}</td>
                        <td>{item.endDate ? new Date(item.endDate).toLocaleDateString() : "N/A"}</td>
                        <td>{item.activeDays || 0}</td>
                        <td>{item.status || "Completed"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <section className="partner-card">
                <p className="partner-empty">No previous advertisements found.</p>
              </section>
            )}
          </>
        )}

        {/* EARNINGS */}
        {activeTab === "Earnings" && (
          <>
            <section className="partner-welcome">
              <div>
                <h2>My Earnings</h2>
                <p>View your earnings, eligible active days and payment history.</p>
              </div>
              <div className="partner-welcome-icon">
                <Wallet size={35} />
              </div>
            </section>

            <div className="partner-stats-grid">
              <div className="partner-stat-card">
                <span>Current Month</span>
                <strong>{formatCurrency(earningData.monthlyEarnings)}</strong>
              </div>

              <div className="partner-stat-card">
                <span>Lifetime Earnings</span>
                <strong>{formatCurrency(earningData.lifetimeEarnings)}</strong>
              </div>

              <div className="partner-stat-card">
                <span>Pending Payment</span>
                <strong>{formatCurrency(earningData.pendingAmount)}</strong>
              </div>

              <div className="partner-stat-card">
                <span>Paid Amount</span>
                <strong>{formatCurrency(earningData.paidAmount)}</strong>
              </div>

              <div className="partner-stat-card">
                <span>Eligible Active Days</span>
                <strong>{earningData.totalActiveDays}</strong>
              </div>
            </div>

            <h2 className="partner-section-title">Payment History</h2>

            {earnings.length > 0 ? (
              <div className="partner-table-wrapper">
                <table className="partner-table">
                  <thead>
                    <tr>
                      <th>Campaign</th>
                      <th>Active Days</th>
                      <th>Daily Rate</th>
                      <th>Amount</th>
                      <th>Status</th>
                      <th>Date</th>
                      <th>Payout details</th>
                    </tr>
                  </thead>
                  <tbody>
                    {earnings.map((earning) => (
                      <tr key={earning._id}>
                        <td>{earning.campaign}</td>
                        <td>{earning.activeDays}</td>
                        <td>{formatCurrency(earning.dailyRate)}</td>
                        <td>{formatCurrency(earning.amount)}</td>
                        <td>
                          <span className={`partner-status ${earning.status?.toLowerCase()}`}>
                            {earning.status}
                          </span>
                        </td>
                        <td>
                          {earning.createdAt
                            ? new Date(earning.createdAt).toLocaleDateString()
                            : "N/A"}
                        </td>
                        <td>
                          {earning.status === "Paid"
                            ? `${earning.paymentMethod} · ${earning.transactionReference || "—"}`
                            : earning.status === "Voided"
                              ? "Voided"
                              : "Awaiting payout"}
                          {earning.paidAt && (
                            <small style={{ display: "block" }}>
                              Paid {new Date(earning.paidAt).toLocaleDateString()}
                            </small>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <section className="partner-card">
                <p className="partner-empty">No earnings or payment records available yet.</p>
              </section>
            )}

            <h2 className="partner-section-title">Consolidated Payout Batches</h2>
            {payoutBatches.length > 0 ? (
              <div className="partner-table-wrapper">
                <table className="partner-table">
                  <thead>
                    <tr>
                      <th>Batch No</th>
                      <th>Amount</th>
                      <th>Method</th>
                      <th>Transaction Reference</th>
                      <th>Paid Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {payoutBatches.map((batch) => (
                      <tr key={batch._id}>
                        <td><strong>{batch.batchNo}</strong></td>
                        <td>{formatCurrency(batch.totalAmount)}</td>
                        <td>{batch.method}</td>
                        <td>{batch.transactionReference}</td>
                        <td>{batch.paidAt ? new Date(batch.paidAt).toLocaleDateString() : "N/A"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <section className="partner-card">
                <p className="partner-empty">No consolidated payout batches yet.</p>
              </section>
            )}
          </>
        )}

        {/* PROFILE */}
        {activeTab === "My Profile" && (
          <>
            <ProfileSettings />
            <section className="partner-card" style={{ marginTop: 18 }}>
              <div className="partner-card-heading">
                <div className="partner-card-icon">
                  <Wallet size={21} />
                </div>
                <div>
                  <h3>Payout Details</h3>
                  <p>Your payout information. Bank account number is masked.</p>
                </div>
              </div>
              <div className="partner-info-row">
                <span className="partner-info-label">Account Holder</span>
                <span className="partner-info-value">{partner?.bankAccountName || "Not provided"}</span>
              </div>
              <div className="partner-info-row">
                <span className="partner-info-label">Bank Account</span>
                <span className="partner-info-value">
                  {partner?.bankAccountNumber ? maskBankAccount(partner.bankAccountNumber) : "Not provided"}
                </span>
              </div>
              <div className="partner-info-row">
                <span className="partner-info-label">IFSC</span>
                <span className="partner-info-value">{partner?.ifscCode || "Not provided"}</span>
              </div>
              <div className="partner-info-row">
                <span className="partner-info-label">UPI</span>
                <span className="partner-info-value">{partner?.upiId || "Not provided"}</span>
              </div>
            </section>
          </>
        )}

        {activeTab === "Settings" && (
          <ProfileSettings settings />
        )}

        {/* VEHICLE */}
        {activeTab === "My Vehicle" && (
          <>
            <h2 className="partner-section-title">My Vehicle Details</h2>

            <section className="partner-card">
              {vehicle ? (
                <>
                  <div className="partner-info-row">
                    <span className="partner-info-label">Vehicle Number</span>
                    <span className="partner-info-value">{vehicle.vehicleNumber}</span>
                  </div>

                  <div className="partner-info-row">
                    <span className="partner-info-label">Vehicle Type</span>
                    <span className="partner-info-value">{vehicle.vehicleType || "N/A"}</span>
                  </div>

                  <div className="partner-info-row">
                    <span className="partner-info-label">City</span>
                    <span className="partner-info-value">{vehicle.city || "N/A"}</span>
                  </div>

                  <div className="partner-info-row">
                    <span className="partner-info-label">Vehicle Status</span>
                    <span className={`partner-status ${vehicleStatus}`}>
                      {vehicle.status || "Unavailable"}
                    </span>
                  </div>
                </>
              ) : (
                <p className="partner-empty">Vehicle details are not available.</p>
              )}
            </section>
          </>
        )}

        {/* GPS TRACKING */}
        {activeTab === "GPS Tracking" && (
          <>
            <h2 className="partner-section-title">GPS Tracking Overview</h2>

            <section className="partner-gps-card">
              <div className="partner-gps-header">
                <div className="partner-gps-title">
                  <div className="partner-card-icon">
                    <Navigation size={20} />
                  </div>

                  <div>
                    <h3>Vehicle Live Location</h3>
                    <p>GPS information from your registered vehicle</p>
                    <small>Location updates every 10 seconds while tracking</small>
                    <small>Your location is shared only while this tracking session is running; stop it at any time.</small>
                  </div>
                </div>

                <span className={`partner-status ${gpsStatus}`}>
                  {vehicle?.gpsStatus || "Unavailable"}
                </span>
              </div>

              {vehicle ? (
                <>
                  <div className="partner-gps-content">
                    <div className="partner-gps-item">
                      <small>Latitude</small>
                      <strong>{vehicle.latitude ?? "Not available"}</strong>
                    </div>

                    <div className="partner-gps-item">
                      <small>Longitude</small>
                      <strong>{vehicle.longitude ?? "Not available"}</strong>
                    </div>

                    <div className="partner-gps-item">
                      <small>Last GPS Update</small>
                      <strong>
                        {vehicle.lastLocationUpdate
                          ? new Date(vehicle.lastLocationUpdate).toLocaleString()
                          : "Not available"}
                      </strong>
                    </div>
                  </div>

                  <div className="partner-gps-actions">
                    <button
                      type="button"
                      className="partner-primary-btn"
                      onClick={startGpsTracking}
                      disabled={tracking || !currentAdRunning}
                      title={!currentAdRunning ? "GPS is available only during an active ad assignment." : ""}
                    >
                      <Navigation size={15} />
                      {tracking
                        ? "GPS Tracking Active"
                        : currentAdRunning
                          ? "Start GPS Tracking"
                          : "No Active Ad Assignment"}
                    </button>

                    <button
                      type="button"
                      className="partner-danger-btn"
                      onClick={stopGpsTracking}
                      disabled={!tracking}
                    >
                      Stop GPS Tracking
                    </button>
                  </div>

                  {gpsMessage && <p className="partner-message">{gpsMessage}</p>}

                  {vehicle.latitude != null && vehicle.longitude != null && (
                    <a
                      className="partner-map-link"
                      href={`https://www.google.com/maps?q=${vehicle.latitude},${vehicle.longitude}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      <MapPinned size={16} />
                      View Vehicle Location on Map
                    </a>
                  )}

                  {vehicle.latitude == null && vehicle.longitude == null && (
                    <p className="partner-empty">
                      <Clock size={15} />
                      Your vehicle location is not available yet.
                    </p>
                  )}
                </>
              ) : (
                <p className="partner-empty">Vehicle details are not available.</p>
              )}
            </section>
          </>
        )}

        {/* SUPPORT */}
        {activeTab === "Support" && (
          <>
            <section className="partner-welcome">
              <div>
                <h2>Partner Support</h2>
                <p>Create a support ticket and check your ticket history.</p>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                {supportPhoneHref && (
                  <a
                    className="partner-primary-btn"
                    href={`tel:${supportPhoneHref}`}
                  >
                    <Phone size={16} /> Call Support
                  </a>
                )}
                <div className="partner-welcome-icon">
                  <Headset size={35} />
                </div>
              </div>
            </section>

            <h2 className="partner-section-title">Create Support Ticket</h2>

            <section className="partner-card">
              <form onSubmit={handleCreateTicket} className="partner-support-form">
                <label>Subject</label>
                <input
                  type="text"
                  name="subject"
                  value={ticketForm.subject}
                  onChange={handleTicketChange}
                  placeholder="Enter ticket subject"
                  required
                />

                <label>Category</label>
                <select
                  name="category"
                  value={ticketForm.category}
                  onChange={handleTicketChange}
                >
                  <option value="Technical">Technical</option>
                  <option value="Payment">Payment</option>
                  <option value="Installation">Installation</option>
                  <option value="Campaign">Campaign</option>
                  <option value="New Ad Request">New Ad Request</option>
                  <option value="Damaged Cover">Damaged Cover</option>
                  <option value="Removed Cover">Removed Cover</option>
                  <option value="GPS Issue">GPS Issue</option>
                  <option value="Vehicle Maintenance">Vehicle Maintenance</option>
                  <option value="Payment Query">Payment Query</option>
                  <option value="Other">Other</option>
                </select>

                <label>Priority</label>
                <select
                  name="priority"
                  value={ticketForm.priority}
                  onChange={handleTicketChange}
                >
                  <option value="Low">Low</option>
                  <option value="Medium">Medium</option>
                  <option value="High">High</option>
                </select>

                <label>Description</label>
                <textarea
                  name="description"
                  value={ticketForm.description}
                  onChange={handleTicketChange}
                  placeholder="Explain your issue..."
                  rows="4"
                  required
                />

                <button
                  type="submit"
                  className="partner-primary-btn"
                  disabled={ticketLoading}
                >
                  <Send size={16} />
                  {ticketLoading ? "Submitting..." : "Submit Ticket"}
                </button>
              </form>

              {ticketMessage && (
                <p className="partner-message">{ticketMessage}</p>
              )}
            </section>

            <h2 className="partner-section-title">Support Ticket History</h2>

            {tickets.length > 0 ? (
              <div className="partner-table-wrapper">
                <table className="partner-table">
                  <thead>
                    <tr>
                      <th>Ticket ID</th>
                      <th>Subject</th>
                      <th>Category</th>
                      <th>Priority</th>
                      <th>Status</th>
                      <th>Updates</th>
                    </tr>
                  </thead>
                  <tbody>
                    {tickets.map((ticket) => (
                      <tr key={ticket._id}>
                        <td>{ticket.ticketId || "N/A"}</td>
                        <td>{ticket.subject}</td>
                        <td>{ticket.category}</td>
                        <td>{ticket.priority}</td>
                        <td>
                          <span className={`partner-status ${ticket.status?.toLowerCase().replace(/\s+/g, "-")}`}>
                            {ticket.status}
                          </span>
                        </td>
                        <td>
                          <details>
                            <summary>View / reply</summary>
                            {(ticket.activity || []).map((entry) => (
                              <p key={entry._id}>
                                <strong>{entry.authorName}:</strong> {entry.message}
                              </p>
                            ))}
                            {!ticket.activity?.length && <p>No replies yet.</p>}
                            {ticket.status !== "Resolved" && (
                              <form onSubmit={(e) => handleTicketReply(e, ticket)}>
                                <textarea
                                  name="message"
                                  rows="2"
                                  maxLength="4000"
                                  placeholder="Reply to this ticket"
                                  required
                                />
                                <button type="submit" className="partner-primary-btn">
                                  Send reply
                                </button>
                              </form>
                            )}
                          </details>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <section className="partner-card">
                <p className="partner-empty">No support tickets found.</p>
              </section>
            )}
          </>
        )}

        <div className="partner-refresh">
          <button
            type="button"
            onClick={() => fetchDashboardData(false)}
          >
            <RefreshCw size={15} />
            Refresh Dashboard
          </button>
        </div>

        <footer className="partner-footer">
          © 2026 eVijay Ads. Partner Portal
        </footer>
      </main>
    </div>
  );
}

export default PartnerDashboard;
