
import { useEffect, useState } from "react";
import {
  Users, Megaphone, Wallet, MoreHorizontal,
  ArrowUpRight, MapPin, Clock, CheckCircle2,
  UserX, UserCheck, CalendarDays, PlayCircle,
  CircleOff, IndianRupee, Banknote,
  Radio, AlertTriangle, WifiOff, Clock3, Headset, RefreshCw
} from "lucide-react";

import {
  ResponsiveContainer, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip
} from "recharts";

import { Link } from "react-router-dom";
import API from "../../services/api";
import "../Admin/Css/DashBoard.css";
function DashBoard() {
  const [dashboardData, setDashboardData] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [upcomingCampaigns, setUpcomingCampaigns] = useState([]);
  const [chartData, setChartData] = useState([]);
  const [serverAlerts, setServerAlerts] = useState([]);
  const [alertFilter, setAlertFilter] = useState("all");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let isMounted = true;

    const fetchDashboard = async () => {
      try {
        API.get("/admin/alerts")
          .then((res) => isMounted && setServerAlerts(res.data.alerts || []))
          .catch(() => null);
        const response = await API.get("/admin/dashboard");

        if (isMounted && response.data.success) {
          setDashboardData(response.data.stats);
          setCampaigns(response.data.recentCampaigns || []);
          setUpcomingCampaigns(response.data.upcomingCampaigns || []);
          setChartData(response.data.monthlyRevenue || []);
          setError("");
        }
      } catch (err) {
        if (isMounted) {
          setError(
            err.response?.data?.message ||
            "Dashboard data load nahi ho paya."
          );
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    fetchDashboard();

    const interval = setInterval(fetchDashboard, 30000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [refreshVersion]);

  const stats = [
    {
      title: "Total Clients",
      value: dashboardData?.totalClients ?? 0,
      icon: Users,
      color: "blue"
    },
    {
      title: "Active Clients",
      value: dashboardData?.activeClients ?? 0,
      icon: UserCheck,
      color: "purple"
    },
    {
      title: "Inactive Clients",
      value: dashboardData?.inactiveClients ?? 0,
      icon: UserX,
      color: "orange"
    },
    {
      title: "Total Partners",
      value: dashboardData?.totalPartners ?? 0,
      icon: Megaphone,
      color: "orange"
    },
    {
      title: "Active Partners",
      value: dashboardData?.activePartners ?? 0,
      icon: Wallet,
      color: "green"
    },
    {
      title: "Pending Approvals",
      value: dashboardData?.pendingPartners ?? 0,
      icon: Clock,
      color: "purple"
    },
    {
      title: "Open Support Tickets",
      value: dashboardData?.openSupportTickets ?? 0,
      icon: Headset,
      color: "blue"
    }
  ];

  const vehicleTotal = dashboardData?.totalVehicles ?? 0;
  const activeVehicles = dashboardData?.activeVehicles ?? 0;
  const inactiveVehicles = dashboardData?.inactiveVehicles ?? 0;
  const onlineVehicles = dashboardData?.onlineVehicles ?? 0;
  const offlineVehicles = dashboardData?.offlineVehicles ?? 0;

  const gpsOnline = dashboardData?.gpsOnline ?? 0;
  const gpsStale = dashboardData?.gpsStale ?? 0;
  const gpsUnavailable = dashboardData?.gpsUnavailable ?? 0;
  const gpsStaleAfterMinutes = dashboardData?.gpsStaleAfterMinutes ?? 10;
  const stoppedAds = dashboardData?.stoppedAds ?? 0;

  const activeAds = dashboardData?.activeAds ?? 0;
  const pendingAds = dashboardData?.pendingAds ?? 0;
  const noCurrentAd = dashboardData?.noCurrentAd ?? 0;

  const receivedAmount = dashboardData?.receivedAmount ?? 0;
  const pendingAmount = dashboardData?.pendingAmount ?? 0;
  const partnerPayable = dashboardData?.partnerPayable ?? 0;
  const payoutsMade = dashboardData?.payoutsMade ?? 0;
  const operationalAlerts = [
    {
      label: "Campaigns ending within 7 days",
      count: upcomingCampaigns.length,
    },
    { label: "Stopped advertisements", count: stoppedAds },
    {
      label: "GPS updates stale or unavailable",
      count: gpsStale + gpsUnavailable,
    },
    {
      label: "Unresolved support tickets",
      count: dashboardData?.openSupportTickets ?? 0,
    },
  ].filter((alert) => alert.count > 0);

  const formatMoney = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

  const formatDate = (date) => {
    if (!date) return "Date not available";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric"
    });
  };

  return (
    <div className="dashboard">

      <div className="dashboard-heading">
        <div>
          <span className="dashboard-date">OVERVIEW</span>
          <h1>Dashboard Overview</h1>
          <p>Here's what's happening with your advertising network.</p>
        </div>

        <button
          type="button"
          className="date-filter"
          onClick={() => {
            setRefreshing(true);
            setRefreshVersion((version) => version + 1);
          }}
          disabled={refreshing}
          aria-label="Refresh dashboard data"
          title="Dashboard data refreshes every 30 seconds. Click to refresh now."
        >
          <RefreshCw size={16} className={refreshing ? "refresh-icon spinning" : "refresh-icon"} />
          {refreshing ? "Refreshing..." : "Live Overview"}
        </button>
      </div>

      {error && (
        <p style={{ color: "red", marginBottom: "15px" }}>
          {error}
        </p>
      )}

      <div className="operational-alerts-panel">
        <div className="panel-heading">
          <div>
            <h3>Operational Alerts</h3>
            <p className="alert-subtitle">Items that may need the operations team&apos;s attention.</p>
          </div>
          <div className="alerts-summary-bar">
            {["all", "high", "medium", "low"].map((sev) => {
              const count =
                sev === "all"
                  ? serverAlerts.length
                  : serverAlerts.filter((a) => a.severity === sev).length;
              return (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setAlertFilter(sev)}
                  className={`alert-filter-chip ${sev} ${alertFilter === sev ? "active" : ""}`}
                >
                  {sev.toUpperCase()} ({count})
                </button>
              );
            })}
          </div>
        </div>
        {loading ? (
          <p className="alert-subtitle">Loading alerts...</p>
        ) : serverAlerts.length ? (
          <div className="operational-alerts-list">
            {serverAlerts
              .filter((alert) => alertFilter === "all" || alert.severity === alertFilter)
              .map((alert) => (
                <Link key={alert.id} to={alert.link} className={`operational-alert-item ${alert.severity}`}>
                  <div className="alert-left">
                    <span className="alert-priority">{alert.severity}</span>
                    <div className="alert-content">
                      <h4>{alert.title}</h4>
                      {alert.detail && <p>{alert.detail}</p>}
                    </div>
                  </div>
                  <div className="alert-right">
                    <span className="alert-count">{alert.count}</span>
                    <span className="alert-action-pill">
                      Review <ArrowUpRight size={14} />
                    </span>
                  </div>
                </Link>
              ))}
          </div>
        ) : operationalAlerts.length ? (
          <div className="operational-alerts-list">
            {operationalAlerts.map((alert) => (
              <div key={alert.label} className="operational-alert-item medium">
                <div className="alert-left">
                  <span className="alert-priority">INFO</span>
                  <div className="alert-content">
                    <h4>{alert.label}</h4>
                  </div>
                </div>
                <div className="alert-right">
                  <span className="alert-count">{alert.count}</span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="no-operational-alerts">
            <CheckCircle2 size={18} />
            <span>All clear! No operational alerts right now.</span>
          </div>
        )}
      </div>

      {/* Statistics Cards */}
      <div className="stats-grid">
        {stats.map((item, index) => {
          const Icon = item.icon;

          return (
            <div className="stat-card" key={index}>
              <div className="stat-top">
                <div className={`stat-icon ${item.color}`}>
                  <Icon size={22} />
                </div>

                <button className="more-btn">
                  <MoreHorizontal size={21} />
                </button>
              </div>

              <p className="stat-title">{item.title}</p>

              <div className="stat-bottom">
                <h2>{loading ? "..." : item.value}</h2>
                <span className="stat-change up">
                  {loading ? "Loading" : "Live Data"}
                </span>
              </div>

              <span className="stat-caption">
                {loading ? "Loading data..." : "From MongoDB database"}
              </span>
            </div>
          );
        })}
      </div>

      {/* Revenue and Vehicle Status */}
      <div className="dashboard-middle">

        <div className="dashboard-panel revenue-panel">
          <div className="panel-heading">
            <div>
              <h3>Revenue Overview</h3>
              <p>Monthly revenue from paid payments</p>
            </div>
            <button className="more-btn">
              <MoreHorizontal size={22} />
            </button>
          </div>

          <div className="revenue-total">
            <h2>{loading ? "..." : formatMoney(receivedAmount)}</h2>
            <span>Received Amount</span>
          </div>

          <div style={{ marginBottom: "15px", fontSize: "14px" }}>
            Pending Amount:{" "}
            <strong>{loading ? "..." : formatMoney(pendingAmount)}</strong>
          </div>

          <div className="chart-container">
            {chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient
                      id="revenueGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor="#3478df" stopOpacity={0.25} />
                      <stop offset="95%" stopColor="#3478df" stopOpacity={0} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f5" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fill: "#929bad", fontSize: 11 }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fill: "#929bad", fontSize: 11 }} tickFormatter={(value) => `₹${value / 1000}k`} />
                  <Tooltip formatter={(value) => [formatMoney(value), "Revenue"]} />
                  <Area type="monotone" dataKey="revenue" stroke="#3478df" strokeWidth={3} fill="url(#revenueGradient)" />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <p style={{ textAlign: "center", padding: "40px 10px" }}>
                {loading ? "Loading revenue..." : "No revenue data available."}
              </p>
            )}
          </div>
        </div>

        {/* Vehicle Status */}
        <div className="dashboard-panel vehicle-panel">
          <div className="panel-heading">
            <div>
              <h3>Vehicle Status</h3>
              <p>Live vehicle data from MongoDB</p>
            </div>
            <MoreHorizontal size={22} color="#8490a5" />
          </div>

          <div className="vehicle-total">
            <h2>{loading ? "..." : vehicleTotal}</h2>
            <span>Total Vehicles</span>
          </div>

          <div className="vehicle-progress">
            <div
              className="progress-segment running"
              style={{ width: vehicleTotal ? `${(activeVehicles / vehicleTotal) * 100}%` : "0%" }}
            ></div>
            <div
              className="progress-segment idle"
              style={{ width: vehicleTotal ? `${(inactiveVehicles / vehicleTotal) * 100}%` : "0%" }}
            ></div>
          </div>

          <div className="vehicle-legend">
            <div>
              <span className="legend-dot running-dot"></span>
              <span>Active Vehicles</span>
              <strong>{loading ? "..." : activeVehicles}</strong>
            </div>
            <div>
              <span className="legend-dot idle-dot"></span>
              <span>Inactive Vehicles</span>
              <strong>{loading ? "..." : inactiveVehicles}</strong>
            </div>
            <div>
              <span className="legend-dot running-dot"></span>
              <span>GPS Online</span>
              <strong>{loading ? "..." : onlineVehicles}</strong>
            </div>
            <div>
              <span className="legend-dot offline-dot"></span>
              <span>GPS Offline</span>
              <strong>{loading ? "..." : offlineVehicles}</strong>
            </div>
          </div>

          <div className="vehicle-note">
            <MapPin size={17} />
            <span>Vehicle data from MongoDB database.</span>
          </div>
        </div>
      </div>

      {/* GPS Tracking Overview */}
      <div className="dashboard-panel campaigns-panel">
        <div className="panel-heading">
          <div>
            <h3>GPS Tracking Overview</h3>
            <p>Automatic vehicle location freshness status</p>
          </div>
          <MapPin size={22} color="#8490a5" />
        </div>

        <div className="stats-grid" style={{ marginTop: "20px" }}>

          <div className="stat-card">
            <div className="stat-top">
              <div className="stat-icon green">
                <Radio size={22} />
              </div>
            </div>
            <p className="stat-title">GPS Online</p>
            <div className="stat-bottom">
              <h2>{loading ? "..." : gpsOnline}</h2>
              <span className="stat-change up">Fresh</span>
            </div>
            <span className="stat-caption">Updated within 1 minute</span>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <div className="stat-icon orange">
                <AlertTriangle size={22} />
              </div>
            </div>
            <p className="stat-title">GPS Stale</p>
            <div className="stat-bottom">
              <h2>{loading ? "..." : gpsStale}</h2>
              <span className="stat-change">Old Data</span>
            </div>
            <span className="stat-caption">
              Last update between 1 and {gpsStaleAfterMinutes} minutes
            </span>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <div className="stat-icon purple">
                <WifiOff size={22} />
              </div>
            </div>
            <p className="stat-title">GPS Unavailable</p>
            <div className="stat-bottom">
              <h2>{loading ? "..." : gpsUnavailable}</h2>
              <span className="stat-change">Unavailable</span>
            </div>
            <span className="stat-caption">
              No update for over {gpsStaleAfterMinutes} minutes or no location
            </span>
          </div>

        </div>
      </div>

      {/* Advertisement Status */}
      <div className="dashboard-panel campaigns-panel">
        <div className="panel-heading">
          <div>
            <h3>Advertisement Status</h3>
            <p>Vehicle advertisement assignment overview</p>
          </div>
          <Megaphone size={22} color="#8490a5" />
        </div>

        <div className="stats-grid" style={{ marginTop: "20px" }}>
          <div className="stat-card">
            <div className="stat-top">
              <div className="stat-icon green">
                <PlayCircle size={22} />
              </div>
            </div>
            <p className="stat-title">Active Ads</p>
            <div className="stat-bottom">
              <h2>{loading ? "..." : activeAds}</h2>
              <span className="stat-change up">Live Data</span>
            </div>
            <span className="stat-caption">Currently active assignments</span>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <div className="stat-icon orange">
                <Clock3 size={22} />
              </div>
            </div>
            <p className="stat-title">Pending Ads</p>
            <div className="stat-bottom">
              <h2>{loading ? "..." : pendingAds}</h2>
              <span className="stat-change">Pending</span>
            </div>
            <span className="stat-caption">Assignments waiting for activation</span>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <div className="stat-icon purple">
                <CircleOff size={22} />
              </div>
            </div>
            <p className="stat-title">No Current Ad</p>
            <div className="stat-bottom">
              <h2>{loading ? "..." : noCurrentAd}</h2>
              <span className="stat-change">Available</span>
            </div>
            <span className="stat-caption">Vehicles without active ads</span>
          </div>
        </div>
      </div>

      {/* Partner Financial Overview */}
      <div className="dashboard-panel campaigns-panel">
        <div className="panel-heading">
          <div>
            <h3>Partner Financial Overview</h3>
            <p>Partner earnings and payout summary</p>
          </div>
          <Wallet size={22} color="#8490a5" />
        </div>

        <div className="stats-grid" style={{ marginTop: "20px" }}>
          <div className="stat-card">
            <div className="stat-top">
              <div className="stat-icon orange">
                <IndianRupee size={22} />
              </div>
            </div>
            <p className="stat-title">Partner Payable</p>
            <div className="stat-bottom">
              <h2>{loading ? "..." : formatMoney(partnerPayable)}</h2>
              <span className="stat-change">Pending</span>
            </div>
            <span className="stat-caption">Amount pending for partner payout</span>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <div className="stat-icon green">
                <Banknote size={22} />
              </div>
            </div>
            <p className="stat-title">Payouts Made</p>
            <div className="stat-bottom">
              <h2>{loading ? "..." : formatMoney(payoutsMade)}</h2>
              <span className="stat-change up">Paid</span>
            </div>
            <span className="stat-caption">Total amount paid to partners</span>
          </div>

          <div className="stat-card">
            <div className="stat-top">
              <div className="stat-icon purple">
                <IndianRupee size={22} />
              </div>
            </div>
            <p className="stat-title">Client Outstanding</p>
            <div className="stat-bottom">
              <h2>
                {loading
                  ? "..."
                  : formatMoney(dashboardData?.clientOutstanding ?? 0)}
              </h2>
              <span className="stat-change">Unpaid budget</span>
            </div>
            <span className="stat-caption">
              Campaign budgets less recorded paid payments
            </span>
          </div>
        </div>
      </div>

      {/* Upcoming Campaigns */}
      <div className="dashboard-panel campaigns-panel">
        <div className="panel-heading">
          <div>
            <h3>Upcoming Campaign End Dates</h3>
            <p>Active campaigns ending soon</p>
          </div>
          <CalendarDays size={22} color="#8490a5" />
        </div>

        <div className="campaign-table-wrap">
          <table className="campaign-table">
            <thead>
              <tr>
                <th>CAMPAIGN NAME</th>
                <th>CLIENT</th>
                <th>END DATE</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="4" style={{ textAlign: "center" }}>Loading campaigns...</td></tr>
              ) : upcomingCampaigns.length === 0 ? (
                <tr><td colSpan="4" style={{ textAlign: "center" }}>No upcoming campaign end dates.</td></tr>
              ) : (
                upcomingCampaigns.map((campaign) => (
                  <tr key={campaign._id}>
                    <td className="campaign-name">{campaign.campaignName}</td>
                    <td>{campaign.clientName}</td>
                    <td>{formatDate(campaign.endDate)}</td>
                    <td>
                      <span className="campaign-status active">{campaign.status}</span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Campaigns */}
      <div className="dashboard-panel campaigns-panel">
        <div className="panel-heading">
          <div>
            <h3>Recent Campaigns</h3>
            <p>Latest campaigns from MongoDB</p>
          </div>
          <button className="view-all">
            View All <ArrowUpRight size={16} />
          </button>
        </div>

        <div className="campaign-table-wrap">
          <table className="campaign-table">
            <thead>
              <tr>
                <th>CAMPAIGN NAME</th>
                <th>CLIENT</th>
                <th>BUDGET</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="5" style={{ textAlign: "center" }}>Loading campaigns...</td></tr>
              ) : campaigns.length === 0 ? (
                <tr><td colSpan="5" style={{ textAlign: "center" }}>No campaigns found.</td></tr>
              ) : (
                campaigns.map((campaign) => (
                  <tr key={campaign._id}>
                    <td className="campaign-name">{campaign.campaignName}</td>
                    <td>{campaign.clientName}</td>
                    <td>{formatMoney(campaign.budget)}</td>
                    <td>
                      <span className={`campaign-status ${campaign.status?.toLowerCase()}`}>
                        {campaign.status === "Completed" && <CheckCircle2 size={13} />}
                        {campaign.status}
                      </span>
                    </td>
                    <td>
                      <button className="more-btn">
                        <MoreHorizontal size={20} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
}

export default DashBoard;
