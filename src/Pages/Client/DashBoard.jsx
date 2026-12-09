import { useCallback, useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  Calculator,
  CarFront,
  CheckCircle2,
  Clock3,
  Megaphone,
  QrCode,
  RefreshCw,
  Wallet,
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import API from "../../services/api";
import "./ClientDashboard.css";

const formatMoney = (value) =>
  `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

const formatDate = (value) =>
  value
    ? new Date(value).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })
    : "—";

const statusClass = (status) => `client-dashboard-status ${String(status || "unknown").toLowerCase()}`;

function DashBoard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const requestInFlight = useRef(false);

  const fetchDashboard = useCallback(async () => {
    if (requestInFlight.current) return;
    requestInFlight.current = true;
    setRefreshing(true);
    try {
      const response = await API.get("/clients/dashboard");
      setData(response.data);
      setError("");
    } catch (requestError) {
      setError(
        requestError.response?.status === 404
          ? "This login is not linked to a client account yet. Please ask your administrator to link it."
          : requestError.response?.data?.message || "Unable to load your dashboard. Please try again."
      );
    } finally {
      requestInFlight.current = false;
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(fetchDashboard);
    const interval = setInterval(fetchDashboard, 30000);
    return () => clearInterval(interval);
  }, [fetchDashboard]);

  const stats = data?.stats || {};
  const campaigns = data?.recentCampaigns || [];
  const payments = data?.recentPayments || [];
  const monthlyPayments = data?.monthlyPayments || [];
  const campaignStatusCounts = data?.campaignStatusCounts || {};
  const vehicleCount = Number(stats.assignedVehicles || 0);
  const onlineVehicles = Number(stats.onlineVehicles || 0);
  const fleetOnlinePercent = vehicleCount ? Math.round((onlineVehicles / vehicleCount) * 100) : 0;
  const cards = [
    { title: "Active Campaigns", value: stats.activeCampaigns, note: `${stats.totalCampaigns || 0} total campaigns`, icon: Megaphone, tone: "blue" },
    { title: "Assigned Vehicles", value: stats.assignedVehicles, note: `${onlineVehicles} GPS online`, icon: CarFront, tone: "purple" },
    { title: "Running Ads", value: stats.runningAds, note: `${stats.stoppedAds || 0} stopped`, icon: Activity, tone: "green" },
    { title: "Outstanding Balance", value: formatMoney(stats.outstandingBalance), note: `${formatMoney(stats.paidAmount)} paid`, icon: Wallet, tone: "orange" },
  ];

  return (
    <div className="client-dashboard">
      <div className="client-dashboard-heading">
        <div>
          <span className="client-dashboard-eyebrow">CLIENT OVERVIEW</span>
          <h1>Welcome, {data?.client?.name || "Client"}</h1>
          <p>Track campaigns, vehicles and billing in one place.</p>
        </div>
        <button type="button" className="client-dashboard-refresh" onClick={fetchDashboard} disabled={refreshing}>
          <RefreshCw size={16} className={refreshing ? "client-dashboard-spinning" : ""} />
          {refreshing ? "Refreshing" : "Refresh"}
        </button>
      </div>

      {error && <div className="client-dashboard-error" role="alert">{error}</div>}

      {Number(stats.outstandingBalance || 0) > 0 && (
        <div
          style={{
            background: "#fffbeb",
            border: "1px solid #fde68a",
            borderRadius: 12,
            padding: "12px 16px",
            marginBottom: 14,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 10,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 10, color: "#92400e", fontSize: 13 }}>
            <AlertTriangle size={18} color="#b45309" />
            <span>
              <strong>Pending Payment Alert:</strong> You have an outstanding balance of{" "}
              <strong>{formatMoney(stats.outstandingBalance)}</strong>.
            </span>
          </div>
          <Link to="/client/billing" style={{ fontWeight: 700, color: "#2563eb", textDecoration: "none" }}>
            Pay via Razorpay →
          </Link>
        </div>
      )}

      <div className="client-dashboard-quick-links">
        <Link to="/client/campaigns"><Megaphone size={16} /> View Campaigns <ArrowRight size={15} /></Link>
        <Link to="/client/vehicles"><CarFront size={16} /> Track Vehicles <ArrowRight size={15} /></Link>
        <Link to="/client/qr-reports"><QrCode size={16} /> QR Scan Reports <ArrowRight size={15} /></Link>
        <Link to="/client/roi"><Calculator size={16} /> ROI Calculator <ArrowRight size={15} /></Link>
        <Link to="/client/billing"><Wallet size={16} /> Open Billing <ArrowRight size={15} /></Link>
      </div>

      <section className="client-dashboard-stats" aria-label="Client account summary">
        {cards.map(({ title, value, note, icon: Icon, tone }) => (
          <article className="client-dashboard-stat" key={title}>
            <div className={`client-dashboard-stat-icon ${tone}`}><Icon size={20} /></div>
            <span className="client-dashboard-stat-title">{title}</span>
            <strong>{loading ? "…" : value ?? 0}</strong>
            <small>{note}</small>
          </article>
        ))}
      </section>

      <section className="client-dashboard-main-grid">
        <article className="client-dashboard-panel">
          <div className="client-dashboard-panel-heading">
            <div>
              <h2>Payment Activity</h2>
              <p>Paid invoices over the last six months</p>
            </div>
            <Link to="/client/billing">Billing <ArrowRight size={15} /></Link>
          </div>
          <div className="client-dashboard-chart">
            {monthlyPayments.length ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={monthlyPayments} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
                  <defs>
                    <linearGradient id="clientPaymentGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#3478df" stopOpacity={0.22} />
                      <stop offset="100%" stopColor="#3478df" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid stroke="#edf1f7" strokeDasharray="4 4" vertical={false} />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#8290a5", fontSize: 12 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: "#8290a5", fontSize: 11 }} tickFormatter={(value) => `₹${value >= 1000 ? `${Math.round(value / 1000)}k` : value}`} />
                  <Tooltip formatter={(value) => [formatMoney(value), "Paid"]} labelFormatter={(label) => `Month: ${label}`} />
                  <Area type="monotone" dataKey="amount" stroke="#3478df" strokeWidth={3} fill="url(#clientPaymentGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : <p className="client-dashboard-empty">{loading ? "Loading payment activity…" : "No payment activity yet."}</p>}
          </div>
        </article>

        <article className="client-dashboard-panel">
          <div className="client-dashboard-panel-heading">
            <div>
              <h2>Campaign Health</h2>
              <p>Current status of your campaigns</p>
            </div>
            <Megaphone size={19} />
          </div>
          <div className="client-dashboard-campaign-health">
            {["Active", "Draft", "Paused", "Completed"].map((status) => {
              const count = Number(campaignStatusCounts[status] || 0);
              const total = Number(stats.totalCampaigns || 0);
              const percentage = total ? (count / total) * 100 : 0;
              return (
                <div className="client-dashboard-health-row" key={status}>
                  <div><span>{status}</span><strong>{count}</strong></div>
                  <div className="client-dashboard-progress"><span className={status.toLowerCase()} style={{ width: `${percentage}%` }} /></div>
                </div>
              );
            })}
          </div>
          <div className="client-dashboard-fleet">
            <div className="client-dashboard-fleet-icon"><CarFront size={19} /></div>
            <div className="client-dashboard-fleet-copy">
              <strong>Vehicle connectivity</strong>
              <span>{onlineVehicles} of {vehicleCount} vehicles online</span>
            </div>
            <strong>{fleetOnlinePercent}%</strong>
          </div>
        </article>
      </section>

      <section className="client-dashboard-bottom-grid">
        <article className="client-dashboard-panel">
          <div className="client-dashboard-panel-heading">
            <div><h2>Recent Campaigns</h2><p>Your latest campaign updates</p></div>
            <Link to="/client/campaigns">View all <ArrowRight size={15} /></Link>
          </div>
          <div className="client-dashboard-table-wrap">
            <table className="client-dashboard-table">
              <thead><tr><th>Campaign</th><th>Period</th><th>Status</th></tr></thead>
              <tbody>
                {campaigns.map((campaign) => (
                  <tr key={campaign._id}>
                    <td><strong>{campaign.campaignName}</strong></td>
                    <td>{formatDate(campaign.startDate)} – {formatDate(campaign.endDate)}</td>
                    <td><span className={statusClass(campaign.status)}>{campaign.status}</span></td>
                  </tr>
                ))}
                {!campaigns.length && <tr><td colSpan="3" className="client-dashboard-empty">{loading ? "Loading campaigns…" : "No campaigns yet."}</td></tr>}
              </tbody>
            </table>
          </div>
        </article>

        <article className="client-dashboard-panel">
          <div className="client-dashboard-panel-heading">
            <div><h2>Recent Payments</h2><p>Latest billing activity</p></div>
            <Link to="/client/billing">View all <ArrowRight size={15} /></Link>
          </div>
          <div className="client-dashboard-payment-list">
            {payments.map((payment) => (
              <div className="client-dashboard-payment" key={payment._id}>
                <div className={`client-dashboard-payment-icon ${payment.status === "Paid" ? "paid" : "pending"}`}>
                  {payment.status === "Paid" ? <CheckCircle2 size={18} /> : <Clock3 size={18} />}
                </div>
                <div className="client-dashboard-payment-info">
                  <strong>{payment.campaign}</strong>
                  <span>{formatDate(payment.date)} · {payment.method}</span>
                </div>
                <div className="client-dashboard-payment-amount">
                  <strong>{formatMoney(payment.amount)}</strong>
                  <span className={statusClass(payment.status)}>{payment.status}</span>
                </div>
              </div>
            ))}
            {!payments.length && <p className="client-dashboard-empty">{loading ? "Loading payments…" : "No payments recorded yet."}</p>}
          </div>
        </article>
      </section>
    </div>
  );
}

export default DashBoard;
