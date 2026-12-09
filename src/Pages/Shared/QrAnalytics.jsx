import { useCallback, useEffect, useState } from "react";
import {
  QrCode,
  Download,
  Copy,
  Users,
  MousePointerClick,
  Tag,
  TrendingUp,
  CheckCircle2,
  X,
  ExternalLink,
  Settings2,
  Eye,
  Navigation,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";
import API from "../../services/api";

const money = (v) => `₹${Number(v || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

function QrAnalytics() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedReport, setSelectedReport] = useState(null);
  const [qrModal, setQrModal] = useState(null);
  const [qrImageUrl, setQrImageUrl] = useState("");
  const [leadsModal, setLeadsModal] = useState(null);
  const [leads, setLeads] = useState([]);
  const [leadsLoading, setLeadsLoading] = useState(false);
  const [editModal, setEditModal] = useState(null);
  const [editForm, setEditForm] = useState({
    destinationUrl: "",
    promoCode: "",
    offerTitle: "",
    scanLandingMode: "landing",
  });

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const canEdit = user.role !== "client" || user.clientRole !== "viewer";

  const fetchReports = useCallback(async () => {
    try {
      setLoading(true);
      const res = await API.get("/qr/reports");
      setData(res.data);
      if (res.data.reports?.length && !selectedReport) {
        setSelectedReport(res.data.reports[0]);
      } else if (res.data.reports?.length && selectedReport) {
        const updated = res.data.reports.find((r) => r.campaignId === selectedReport.campaignId);
        if (updated) setSelectedReport(updated);
      }
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load QR scan reports");
    } finally {
      setLoading(false);
    }
  }, [selectedReport]);

  useEffect(() => {
    Promise.resolve().then(fetchReports);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const openQrPreview = async (report) => {
    setQrModal(report);
    setQrImageUrl("");
    try {
      const res = await API.get(`/qr/campaigns/${report.campaignId}/image?format=png`, {
        responseType: "blob",
      });
      setQrImageUrl(URL.createObjectURL(res.data));
    } catch (err) {
      alert(err.response?.data?.message || "Unable to load QR image");
    }
  };

  const closeQrModal = () => {
    if (qrImageUrl) URL.revokeObjectURL(qrImageUrl);
    setQrImageUrl("");
    setQrModal(null);
  };

  const downloadAsset = async (endpoint, filename) => {
    try {
      const res = await API.get(endpoint, { responseType: "blob" });
      const url = URL.createObjectURL(res.data);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (err) {
      alert(err.response?.data?.message || "Download failed");
    }
  };

  const openLeads = async (report) => {
    setLeadsModal(report);
    setLeads([]);
    setLeadsLoading(true);
    try {
      const res = await API.get(`/qr/campaigns/${report.campaignId}/leads`);
      setLeads(res.data.leads || []);
    } catch (err) {
      alert(err.response?.data?.message || "Unable to load QR leads");
    } finally {
      setLeadsLoading(false);
    }
  };

  const markRedeemed = async (lead) => {
    const val = window.prompt(
      "Enter order / conversion value (₹):",
      String(leadsModal?.estimatedOrderValue ?? 500)
    );
    if (val === null) return;
    try {
      await API.post(`/qr/events/${lead._id}/redeem`, { orderValue: Number(val) || 0 });
      await openLeads(leadsModal);
      await fetchReports();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to mark as redeemed");
    }
  };

  const openEditQr = (report) => {
    setEditModal(report);
    setEditForm({
      destinationUrl: report.destinationUrl || "",
      promoCode: report.promoCode || "",
      offerTitle: report.offerTitle || "",
      scanLandingMode: report.scanLandingMode || "landing",
    });
  };

  const saveEditQr = async (e) => {
    e.preventDefault();
    try {
      await API.put(`/qr/campaigns/${editModal.campaignId}/roi-metrics`, editForm);
      setEditModal(null);
      await fetchReports();
    } catch (err) {
      alert(err.response?.data?.message || "Unable to save QR settings");
    }
  };

  const totals = data?.totals || {};
  const reports = data?.reports || [];

  return (
    <div className="portal-page" style={{ display: "grid", gap: 20 }}>
      <div>
        <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: ".08em", color: "#64748b" }}>
          QR CODE ADVERTISING
        </span>
        <h1 style={{ margin: "4px 0" }}>QR Scans &amp; Campaign Engagement</h1>
        <p style={{ margin: 0, color: "#64748b" }}>
          Unique QR code per campaign, customer website redirects, lead capture, coupon redemptions, and Stepney cover print posters.
        </p>
      </div>

      {error && <div role="alert" style={{ color: "#b91c1c" }}>{error}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 14 }}>
        <div className="portal-card">
          <span><QrCode size={15} /> Total QR Scans</span>
          <h3>{loading ? "…" : totals.totalScans ?? 0}</h3>
          <small style={{ color: "#64748b" }}>{totals.uniqueScans ?? 0} unique scanners</small>
        </div>
        <div className="portal-card">
          <span><Users size={15} /> QR Leads Captured</span>
          <h3>{loading ? "…" : totals.leads ?? 0}</h3>
        </div>
        <div className="portal-card">
          <span><Tag size={15} /> Coupon Redemptions</span>
          <h3>{loading ? "…" : totals.couponRedemptions ?? 0}</h3>
          <small style={{ color: "#64748b" }}>{totals.couponClaims ?? 0} claims</small>
        </div>
        <div className="portal-card">
          <span><TrendingUp size={15} /> Total Conversions</span>
          <h3>{loading ? "…" : totals.totalConversions ?? 0}</h3>
          <small style={{ color: "#15803d" }}>ROI {Number(totals.roiPercent || 0).toFixed(1)}%</small>
        </div>
        <div className="portal-card">
          <span><Eye size={15} /> Est. Impressions</span>
          <h3>{loading ? "…" : Number(totals.estimatedImpressions || 0).toLocaleString("en-IN")}</h3>
          <small style={{ color: "#64748b" }}>
            <Navigation size={11} style={{ verticalAlign: "middle" }} /> {Number(totals.distanceKm || 0).toLocaleString("en-IN")} km tracked
          </small>
        </div>
      </div>

      <div className="portal-card" style={{ padding: 18 }}>
        <h3 style={{ marginTop: 0 }}>Campaign-wise QR Scan Reports</h3>
        <div style={{ overflowX: "auto" }}>
          <table className="portal-table">
            <thead>
              <tr>
                <th>Campaign</th>
                <th>QR Code</th>
                <th>Destination / Coupon</th>
                <th>Total Scans</th>
                <th>Unique</th>
                <th>Leads</th>
                <th>Redeemed</th>
                <th>Clicks</th>
                <th>Distance / Reach</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan="10">Loading QR reports…</td></tr>}
              {!loading && reports.length === 0 && <tr><td colSpan="10">No campaigns available.</td></tr>}
              {reports.map((r) => (
                <tr
                  key={r.campaignId}
                  onClick={() => setSelectedReport(r)}
                  style={{
                    cursor: "pointer",
                    background: selectedReport?.campaignId === r.campaignId ? "#f8fafc" : undefined,
                  }}
                >
                  <td>
                    <strong>{r.campaignName}</strong>
                    <small style={{ display: "block", color: "#64748b" }}>{r.clientName}</small>
                  </td>
                  <td><code>{r.qrCode}</code></td>
                  <td>
                    {r.destinationUrl ? (
                      <a href={r.destinationUrl} target="_blank" rel="noreferrer" onClick={(e) => e.stopPropagation()}>
                        Website <ExternalLink size={12} />
                      </a>
                    ) : "Offer card"}
                    {r.promoCode && (
                      <small style={{ display: "block", color: "#2563eb", fontWeight: 600 }}>Code: {r.promoCode}</small>
                    )}
                  </td>
                  <td><strong>{r.totalScans}</strong></td>
                  <td>{r.uniqueScans}</td>
                  <td>{r.leads}</td>
                  <td>{r.couponRedemptions}</td>
                  <td>{r.websiteClicks}</td>
                  <td>
                    <strong>{Number(r.distanceKm || 0).toLocaleString("en-IN")} km</strong>
                    <small style={{ display: "block", color: "#64748b" }}>
                      {Number(r.estimatedImpressions || 0).toLocaleString("en-IN")} views · CPM {money(r.cpm)}
                    </small>
                  </td>
                  <td style={{ display: "flex", gap: 6, flexWrap: "wrap" }} onClick={(e) => e.stopPropagation()}>
                    <button type="button" className="ev-btn ev-btn-sm ev-btn-soft-teal" onClick={() => openQrPreview(r)}>
                      <QrCode size={14} /> QR
                    </button>
                    <button type="button" className="ev-btn ev-btn-sm ev-btn-soft-primary" onClick={() => openLeads(r)}>
                      <Users size={14} /> Leads ({r.leads + r.couponClaims})
                    </button>
                    {canEdit && (
                      <button type="button" className="ev-btn ev-btn-sm" onClick={() => openEditQr(r)} title="Configure QR URL & Offer">
                        <Settings2 size={14} />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {selectedReport && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 16 }}>
          <div className="portal-card" style={{ padding: 18 }}>
            <h3 style={{ marginTop: 0 }}>Scan Trend — {selectedReport.campaignName}</h3>
            <div style={{ height: 240 }}>
              {selectedReport.dailyTrend?.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={selectedReport.dailyTrend}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} />
                    <XAxis dataKey="date" fontSize={11} />
                    <YAxis fontSize={11} allowDecimals={false} />
                    <Tooltip />
                    <Legend />
                    <Bar dataKey="scans" name="QR Scans" fill="#2563eb" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="leads" name="Leads" fill="#16a34a" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="clicks" name="Website Clicks" fill="#f59e0b" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <p style={{ color: "#64748b", paddingTop: 40, textAlign: "center" }}>
                  No QR scans recorded yet for this campaign. Share or scan {selectedReport.qrCode} to track!
                </p>
              )}
            </div>
          </div>

          <div className="portal-card" style={{ padding: 18 }}>
            <h3 style={{ marginTop: 0 }}>Device &amp; Vehicle Attribution</h3>
            <p style={{ fontSize: 13, color: "#64748b", marginTop: 0 }}>
              Add <code>?v=VEHICLENO</code> on vehicle-specific stickers to see which rickshaw drives the most scans.
            </p>
            <div style={{ display: "grid", gap: 8, marginBottom: 14 }}>
              {(selectedReport.deviceBreakdown || []).map((d) => (
                <div key={d.device} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, borderBottom: "1px solid #f1f5f9", paddingBottom: 4 }}>
                  <span>{d.device}</span>
                  <strong>{d.count}</strong>
                </div>
              ))}
            </div>
            <h4 style={{ margin: "10px 0 6px" }}>Top Vehicles</h4>
            {selectedReport.vehicleBreakdown?.length ? (
              selectedReport.vehicleBreakdown.map((v) => (
                <div key={v.vehicleNumber} style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}>
                  <span>{v.vehicleNumber}</span>
                  <strong>{v.count} scans</strong>
                </div>
              ))
            ) : (
              <p style={{ fontSize: 13, color: "#64748b", margin: 0 }}>All scans currently attributed at campaign level.</p>
            )}
          </div>
        </div>
      )}

      {qrModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,.5)", display: "grid", placeItems: "center", zIndex: 100 }} onClick={closeQrModal}>
          <div style={{ background: "#fff", padding: 24, borderRadius: 14, width: "92%", maxWidth: 450, textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>{qrModal.campaignName}</h3>
              <button type="button" onClick={closeQrModal} style={{ border: 0, background: "transparent", cursor: "pointer" }}><X size={19} /></button>
            </div>
            {qrImageUrl ? (
              <img src={qrImageUrl} alt="Campaign QR" style={{ width: 220, height: 220, border: "1px solid #e2e8f0", borderRadius: 12 }} />
            ) : (
              <p>Generating QR…</p>
            )}
            <p style={{ fontSize: 12, wordBreak: "break-all", background: "#f8fafc", padding: 8, borderRadius: 8 }}>
              {`${window.location.origin}/q/${qrModal.qrCode}`}
            </p>
            <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
              <button
                type="button"
                className="ev-btn ev-btn-sm ev-btn-primary"
                onClick={() => {
                  navigator.clipboard?.writeText(`${window.location.origin}/q/${qrModal.qrCode}`);
                  alert("Copied scan URL!");
                }}
              >
                <Copy size={14} /> Copy URL
              </button>
              <button type="button" className="ev-btn ev-btn-sm ev-btn-soft-teal" onClick={() => downloadAsset(`/qr/campaigns/${qrModal.campaignId}/image?format=png`, `qr-${qrModal.qrCode}.png`)}>
                <Download size={14} /> PNG
              </button>
              <button type="button" className="ev-btn ev-btn-sm" onClick={() => downloadAsset(`/qr/campaigns/${qrModal.campaignId}/image?format=svg`, `qr-${qrModal.qrCode}.svg`)}>
                <Download size={14} /> SVG
              </button>
              <button type="button" className="ev-btn ev-btn-sm ev-btn-dark" onClick={() => downloadAsset(`/qr/campaigns/${qrModal.campaignId}/poster`, `stepney-poster-${qrModal.qrCode}.pdf`)}>
                <Download size={14} /> Stepney Poster PDF
              </button>
              <button type="button" className="ev-btn ev-btn-sm ev-btn-soft-primary" onClick={() => downloadAsset(`/qr/campaigns/${qrModal.campaignId}/vehicle-stickers`, `vehicle-qr-stickers-${qrModal.qrCode}.pdf`)}>
                <Download size={14} /> Vehicle Stickers PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {leadsModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,.5)", display: "grid", placeItems: "center", zIndex: 100 }} onClick={() => setLeadsModal(null)}>
          <div style={{ background: "#fff", padding: 24, borderRadius: 14, width: "94%", maxWidth: 720, maxHeight: "85vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>QR Leads &amp; Coupon Claims — {leadsModal.campaignName}</h3>
              <button type="button" onClick={() => setLeadsModal(null)} style={{ border: 0, background: "transparent", cursor: "pointer" }}><X size={19} /></button>
            </div>
            {leadsLoading ? <p>Loading leads…</p> : leads.length === 0 ? (
              <p style={{ color: "#64748b" }}>No leads or coupon claims captured yet.</p>
            ) : (
              <table className="portal-table">
                <thead>
                  <tr><th>Customer</th><th>Phone</th><th>Type / Coupon</th><th>Date</th><th>Redemption</th></tr>
                </thead>
                <tbody>
                  {leads.map((l) => (
                    <tr key={l._id}>
                      <td><strong>{l.leadName || "Anonymous"}</strong>{l.leadEmail ? <small style={{ display: "block" }}>{l.leadEmail}</small> : null}</td>
                      <td>{l.leadPhone || "—"}</td>
                      <td>{l.eventType}{l.couponCode ? ` · ${l.couponCode}` : ""}</td>
                      <td>{new Date(l.createdAt).toLocaleString("en-IN")}</td>
                      <td>
                        {l.redeemed ? (
                          <span style={{ color: "#15803d", fontWeight: 600 }}>
                            <CheckCircle2 size={14} style={{ verticalAlign: "middle" }} /> Redeemed ({money(l.orderValue)})
                          </span>
                        ) : canEdit ? (
                          <button type="button" onClick={() => markRedeemed(l)}>Mark Redeemed</button>
                        ) : "Pending"}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {editModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,.5)", display: "grid", placeItems: "center", zIndex: 100 }} onClick={() => setEditModal(null)}>
          <div style={{ background: "#fff", padding: 24, borderRadius: 14, width: "92%", maxWidth: 440 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>QR &amp; Offer Settings</h3>
              <button type="button" onClick={() => setEditModal(null)} style={{ border: 0, background: "transparent", cursor: "pointer" }}><X size={19} /></button>
            </div>
            <form onSubmit={saveEditQr} style={{ display: "grid", gap: 10 }}>
              <label style={{ fontSize: 13, fontWeight: 600 }}>
                Destination Website URL
                <input
                  type="url"
                  placeholder="https://yourwebsite.com"
                  value={editForm.destinationUrl}
                  onChange={(e) => setEditForm({ ...editForm, destinationUrl: e.target.value })}
                  style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4 }}
                />
              </label>
              <label style={{ fontSize: 13, fontWeight: 600 }}>
                Offer Headline
                <input
                  value={editForm.offerTitle}
                  onChange={(e) => setEditForm({ ...editForm, offerTitle: e.target.value })}
                  style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4 }}
                />
              </label>
              <label style={{ fontSize: 13, fontWeight: 600 }}>
                Promo / Coupon Code
                <input
                  value={editForm.promoCode}
                  onChange={(e) => setEditForm({ ...editForm, promoCode: e.target.value.toUpperCase() })}
                  style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4 }}
                />
              </label>
              <label style={{ fontSize: 13, fontWeight: 600 }}>
                Scan Behaviour
                <select
                  value={editForm.scanLandingMode}
                  onChange={(e) => setEditForm({ ...editForm, scanLandingMode: e.target.value })}
                  style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4 }}
                >
                  <option value="landing">Branded Offer Card + Lead Capture</option>
                  <option value="direct">Instant Redirect to Website</option>
                </select>
              </label>
              <button type="submit" style={{ background: "#0f172a", color: "#fff", border: 0, borderRadius: 8, padding: 10, fontWeight: 600, cursor: "pointer" }}>
                <MousePointerClick size={14} style={{ verticalAlign: "middle", marginRight: 6 }} />
                Save QR Settings
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default QrAnalytics;
