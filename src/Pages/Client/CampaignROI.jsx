import { useCallback, useEffect, useMemo, useState } from "react";
import { Calculator, Download, Save, TrendingUp } from "lucide-react";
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
const pct = (v) => `${Number(v || 0).toFixed(1)}%`;

function CampaignROI() {
  const [reports, setReports] = useState([]);
  const [totals, setTotals] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedId, setSelectedId] = useState("");
  const [editMetrics, setEditMetrics] = useState({ manualConversions: 0, estimatedOrderValue: 500 });
  const [saving, setSaving] = useState(false);

  // What-if simulator
  const [sim, setSim] = useState({
    budget: 25000,
    gst: 18,
    qrScans: 1200,
    leadRate: 15,
    conversionRate: 30,
    avgOrderValue: 800,
  });

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const canEdit = user.role !== "client" || user.clientRole !== "viewer";

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      const res = await API.get("/qr/reports");
      const list = res.data.reports || [];
      setReports(list);
      setTotals(res.data.totals || {});
      if (list.length && !selectedId) {
        setSelectedId(list[0].campaignId);
        setEditMetrics({
          manualConversions: list[0].manualConversions || 0,
          estimatedOrderValue: list[0].estimatedOrderValue ?? 500,
        });
      }
      setError("");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load ROI data");
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => {
    Promise.resolve().then(fetchData);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectCampaign = (id) => {
    setSelectedId(id);
    const found = reports.find((r) => r.campaignId === id);
    if (found) {
      setEditMetrics({
        manualConversions: found.manualConversions || 0,
        estimatedOrderValue: found.estimatedOrderValue ?? 500,
      });
    }
  };

  const saveMetrics = async (e) => {
    e.preventDefault();
    if (!selectedId) return;
    setSaving(true);
    try {
      await API.put(`/qr/campaigns/${selectedId}/roi-metrics`, {
        manualConversions: Number(editMetrics.manualConversions) || 0,
        estimatedOrderValue: Number(editMetrics.estimatedOrderValue) || 0,
      });
      await fetchData();
      alert("Campaign conversion metrics updated!");
    } catch (err) {
      alert(err.response?.data?.message || "Unable to save metrics");
    } finally {
      setSaving(false);
    }
  };

  const simResult = useMemo(() => {
    const budget = Math.max(0, Number(sim.budget) || 0);
    const spend = budget * (1 + Math.max(0, Number(sim.gst) || 0) / 100);
    const scans = Math.max(0, Number(sim.qrScans) || 0);
    const leads = Math.round((scans * Math.max(0, Number(sim.leadRate) || 0)) / 100);
    const conversions = Math.round((leads * Math.max(0, Number(sim.conversionRate) || 0)) / 100);
    const revenue = conversions * Math.max(0, Number(sim.avgOrderValue) || 0);
    const netReturn = revenue - spend;
    const roiPercent = spend > 0 ? (netReturn / spend) * 100 : 0;
    const roas = spend > 0 ? revenue / spend : 0;
    return {
      spend,
      leads,
      conversions,
      revenue,
      netReturn,
      roiPercent,
      roas,
      cpl: leads > 0 ? spend / leads : 0,
      cpa: conversions > 0 ? spend / conversions : 0,
    };
  }, [sim]);

  const exportCsv = () => {
    const headers = [
      "Campaign", "Budget (incl. GST)", "QR Scans", "Unique Scans", "QR Leads",
      "Coupon Redemptions", "Manual Conversions", "Total Conversions",
      "Est. Revenue", "Cost/Scan", "Cost/Lead", "Cost/Conversion", "Net Return", "ROI %", "ROAS",
    ];
    const rows = reports.map((r) => [
      r.campaignName, r.totalSpend, r.totalScans, r.uniqueScans, r.leads,
      r.couponRedemptions, r.manualConversions, r.totalConversions,
      r.estimatedRevenue, r.costPerScan, r.costPerLead, r.costPerConversion,
      r.netReturn, r.roiPercent, r.roas,
    ].map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","));
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `evijay-campaign-roi-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="portal-page" style={{ display: "grid", gap: 20 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
        <div>
          <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: ".08em", color: "#64748b" }}>
            PERFORMANCE &amp; ATTRIBUTION
          </span>
          <h1 style={{ margin: "4px 0" }}>Campaign ROI Calculator</h1>
          <p style={{ margin: 0, color: "#64748b" }}>
            Compare campaign budget against QR scans, QR leads, coupon redemptions, conversions, and return on ad spend.
          </p>
        </div>
        <button type="button" className="ev-btn ev-btn-dark" onClick={exportCsv} disabled={!reports.length}>
          <Download size={15} />
          Export ROI CSV
        </button>
      </div>

      {error && <div role="alert" style={{ color: "#b91c1c" }}>{error}</div>}

      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))", gap: 14 }}>
        <div className="portal-card"><span>Total Ad Spend (incl. GST)</span><h3>{loading ? "…" : money(totals.totalSpend)}</h3></div>
        <div className="portal-card"><span>QR Scans / Leads</span><h3>{loading ? "…" : `${totals.totalScans || 0} / ${totals.leads || 0}`}</h3></div>
        <div className="portal-card"><span>Redemptions &amp; Conversions</span><h3>{loading ? "…" : totals.totalConversions || 0}</h3></div>
        <div className="portal-card"><span>Reach &amp; Impressions</span><h3>{loading ? "…" : Number(totals.estimatedImpressions || 0).toLocaleString("en-IN")}</h3><small style={{ color: "#64748b" }}>{Number(totals.distanceKm || 0).toLocaleString("en-IN")} km driven</small></div>
        <div className="portal-card"><span>Estimated Revenue</span><h3 style={{ color: "#15803d" }}>{loading ? "…" : money(totals.estimatedRevenue)}</h3></div>
        <div className="portal-card">
          <span>Overall ROI</span>
          <h3 style={{ color: (totals.roiPercent || 0) >= 0 ? "#15803d" : "#b91c1c" }}>
            {loading ? "…" : pct(totals.roiPercent)}
          </h3>
        </div>
      </div>

      <div className="portal-card" style={{ padding: 18 }}>
        <h3 style={{ marginTop: 0 }}>Campaign-by-Campaign ROI Comparison</h3>
        <div style={{ overflowX: "auto" }}>
          <table className="portal-table">
            <thead>
              <tr>
                <th>Campaign</th>
                <th>Total Spend</th>
                <th>QR Scans</th>
                <th>QR Leads</th>
                <th>Redemptions</th>
                <th>Conversions</th>
                <th>Est. Revenue</th>
                <th>CPM</th>
                <th>CPL</th>
                <th>CPA</th>
                <th>ROI %</th>
                <th>ROAS</th>
              </tr>
            </thead>
            <tbody>
              {!loading && reports.length === 0 && <tr><td colSpan="12">No campaigns found.</td></tr>}
              {reports.map((r) => (
                <tr key={r.campaignId}>
                  <td><strong>{r.campaignName}</strong></td>
                  <td>{money(r.totalSpend)}</td>
                  <td>{r.totalScans}</td>
                  <td>{r.leads}</td>
                  <td>{r.couponRedemptions}</td>
                  <td><strong>{r.totalConversions}</strong></td>
                  <td>{money(r.estimatedRevenue)}</td>
                  <td>{r.cpm ? money(r.cpm) : "—"}</td>
                  <td>{r.costPerLead ? money(r.costPerLead) : "—"}</td>
                  <td>{r.costPerConversion ? money(r.costPerConversion) : "—"}</td>
                  <td style={{ color: r.roiPercent >= 0 ? "#15803d" : "#b91c1c", fontWeight: 700 }}>
                    {pct(r.roiPercent)}
                  </td>
                  <td>{r.roas}x</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {reports.length > 0 && (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
          <div className="portal-card" style={{ padding: 18 }}>
            <h3 style={{ marginTop: 0 }}><TrendingUp size={17} style={{ verticalAlign: "middle", marginRight: 6 }} />Spend vs Estimated Return</h3>
            <div style={{ height: 260 }}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={reports}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="campaignName" fontSize={11} />
                  <YAxis fontSize={11} tickFormatter={(v) => `₹${v >= 1000 ? `${Math.round(v / 1000)}k` : v}`} />
                  <Tooltip formatter={(val) => money(val)} />
                  <Legend />
                  <Bar dataKey="totalSpend" name="Budget + GST" fill="#64748b" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="estimatedRevenue" name="Estimated Revenue" fill="#16a34a" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {canEdit && (
            <div className="portal-card" style={{ padding: 18 }}>
              <h3 style={{ marginTop: 0 }}>Update Offline Conversions &amp; Order Value</h3>
              <p style={{ fontSize: 13, color: "#64748b", marginTop: 0 }}>
                Add walk-in / phone conversions not captured via QR coupon redemption to calculate true campaign ROI.
              </p>
              <form onSubmit={saveMetrics} style={{ display: "grid", gap: 10 }}>
                <label style={{ fontSize: 13, fontWeight: 600 }}>
                  Select Campaign
                  <select
                    value={selectedId}
                    onChange={(e) => handleSelectCampaign(e.target.value)}
                    style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4 }}
                  >
                    {reports.map((r) => (
                      <option key={r.campaignId} value={r.campaignId}>{r.campaignName}</option>
                    ))}
                  </select>
                </label>
                <label style={{ fontSize: 13, fontWeight: 600 }}>
                  Offline / Manual Conversions
                  <input
                    type="number"
                    min="0"
                    value={editMetrics.manualConversions}
                    onChange={(e) => setEditMetrics({ ...editMetrics, manualConversions: e.target.value })}
                    style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4 }}
                  />
                </label>
                <label style={{ fontSize: 13, fontWeight: 600 }}>
                  Average Order Value (₹)
                  <input
                    type="number"
                    min="0"
                    step="10"
                    value={editMetrics.estimatedOrderValue}
                    onChange={(e) => setEditMetrics({ ...editMetrics, estimatedOrderValue: e.target.value })}
                    style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4 }}
                  />
                </label>
                <button
                  type="submit"
                  disabled={saving}
                  style={{ background: "#0f172a", color: "#fff", border: 0, borderRadius: 8, padding: 10, fontWeight: 600, cursor: "pointer" }}
                >
                  <Save size={14} style={{ verticalAlign: "middle", marginRight: 6 }} />
                  {saving ? "Saving…" : "Save Campaign ROI Metrics"}
                </button>
              </form>
            </div>
          )}
        </div>
      )}

      <div className="portal-card" style={{ padding: 18 }}>
        <h3 style={{ marginTop: 0 }}>
          <Calculator size={17} style={{ verticalAlign: "middle", marginRight: 6 }} />
          Interactive What-If ROI Simulator
        </h3>
        <p style={{ fontSize: 13, color: "#64748b", marginTop: 0 }}>
          Model expected ROI before launching your next E-Rickshaw Stepney campaign.
        </p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: 20 }}>
          <div style={{ display: "grid", gap: 10 }}>
            {[
              ["budget", "Campaign Budget (pre-GST ₹)", 1000],
              ["gst", "GST %", 1],
              ["qrScans", "Expected QR Scans", 50],
              ["leadRate", "Scan-to-Lead Rate (%)", 1],
              ["conversionRate", "Lead-to-Sale Conversion (%)", 1],
              ["avgOrderValue", "Avg Order Value (₹)", 50],
            ].map(([key, label, step]) => (
              <label key={key} style={{ fontSize: 13, fontWeight: 600 }}>
                {label}
                <input
                  type="number"
                  min="0"
                  step={step}
                  value={sim[key]}
                  onChange={(e) => setSim({ ...sim, [key]: e.target.value })}
                  style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4 }}
                />
              </label>
            ))}
          </div>
          <div style={{ background: "#f8fafc", padding: 16, borderRadius: 12, border: "1px solid #e2e8f0", display: "grid", gap: 10, alignContent: "start" }}>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span>Total Spend (incl. GST)</span><strong>{money(simResult.spend)}</strong></div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span>Projected QR Leads</span><strong>{simResult.leads}</strong></div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span>Projected Conversions</span><strong>{simResult.conversions}</strong></div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span>Cost per Lead (CPL)</span><strong>{money(simResult.cpl)}</strong></div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span>Cost per Acquisition (CPA)</span><strong>{money(simResult.cpa)}</strong></div>
            <div style={{ display: "flex", justifyContent: "space-between" }}><span>Projected Revenue</span><strong style={{ color: "#15803d" }}>{money(simResult.revenue)}</strong></div>
            <div style={{ display: "flex", justifyContent: "space-between", borderTop: "2px solid #cbd5e1", paddingTop: 10, fontSize: 16 }}>
              <strong>Net Return / ROI</strong>
              <strong style={{ color: simResult.netReturn >= 0 ? "#15803d" : "#b91c1c" }}>
                {money(simResult.netReturn)} ({pct(simResult.roiPercent)} · {simResult.roas.toFixed(2)}x ROAS)
              </strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default CampaignROI;
