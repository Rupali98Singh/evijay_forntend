import { useEffect, useMemo, useState } from "react";
import API from "../../services/api";
import "./Css/Profit.css";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const pct = (value) => `${Number(value || 0).toFixed(1)}%`;
const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;
const clamp = (value, min, max) => Math.min(max, Math.max(min, Number(value) || 0));

// Same maths as backend/utils/profit.js (calculatePlanner).
const plan = (input) => {
  const vehicles = Math.max(0, Math.floor(Number(input.vehicles) || 0));
  const days = Math.max(0, Math.floor(Number(input.days) || 0));
  const rate = Math.max(0, Number(input.rate) || 0);
  const vehicleDays = vehicles * days;
  const revenue = round2(vehicleDays * rate);
  const gst = round2((revenue * clamp(input.gst, 0, 100)) / 100);
  const partner = round2((revenue * clamp(input.share, 0, 100)) / 100);
  const print = round2(vehicles * Math.max(0, Number(input.print) || 0));
  const overhead = round2(vehicleDays * Math.max(0, Number(input.overhead) || 0));
  const profit = round2(revenue - partner - print - overhead);
  return {
    revenue, gst, partner, print, overhead, profit,
    clientTotal: round2(revenue + gst),
    margin: revenue ? (profit / revenue) * 100 : 0,
    partnerDaily: round2((rate * clamp(input.share, 0, 100)) / 100),
    breakEven: revenue ? Math.max(0, ((revenue - print - overhead) / revenue) * 100) : 0,
  };
};

const csvCell = (value) => `"${String(value ?? "").replace(/"/g, '""')}"`;

function Profit() {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [partnerSearch, setPartnerSearch] = useState("");
  const [historyTab, setHistoryTab] = useState("payouts");
  const [input, setInput] = useState({
    vehicles: 100, days: 30, rate: 80, gst: 18, share: 35, print: 250, overhead: 4,
  });

  useEffect(() => {
    API.get("/profit/summary")
      .then((res) => setData(res.data))
      .catch((err) => setError(err.response?.data?.message || "Could not load profit data"));
  }, []);

  const result = useMemo(() => plan(input), [input]);
  const set = (key) => (e) => setInput({ ...input, [key]: e.target.value });
  const total = result.revenue || 1;
  const summary = data?.summary;

  const filteredPartners = useMemo(() => {
    const q = partnerSearch.trim().toLowerCase();
    return (data?.byPartner || []).filter((p) =>
      !q || `${p.partnerName} ${p.partnerCode} ${p.vehicleNumber} ${p.city}`.toLowerCase().includes(q)
    );
  }, [data?.byPartner, partnerSearch]);

  const exportCsv = () => {
    const headers = ["Campaign", "Client", "Status", "Vehicles", "Contract (ex GST)", "GST", "Received", "Outstanding",
      "Partner cost", "Partner paid", "Partner pending", "Print+install", "Overhead", "Expected profit", "Margin %", "Cash profit"];
    const lines = (data?.campaigns || []).map((c) => [
      c.campaignName, c.clientName, c.status, c.vehicles, c.contractValue, c.gst, c.received, c.outstanding,
      c.partnerCostProjected, c.partnerPaid, c.partnerPending, c.printInstallCost, c.overheadProjected,
      c.expectedProfit, c.expectedMarginPercent, c.cashProfit,
    ].map(csvCell).join(","));
    const blob = new Blob([[headers.map(csvCell).join(","), ...lines].join("\n")], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `evijay-campaign-profit-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const exportPartnerCsv = () => {
    const headers = [
      "Partner ID", "Partner Name", "Vehicle", "City", "Status",
      "Assignments", "Active Days", "Partner Earned", "Paid", "Pending Payout",
      "Revenue Generated", "Direct Costs", "Net Platform Profit", "Margin %",
    ];
    const lines = filteredPartners.map((p) => [
      p.partnerCode, p.partnerName, p.vehicleNumber, p.city, p.status,
      p.assignmentsCount, p.totalActiveDays, p.partnerEarned, p.paidAmount, p.pendingAmount,
      p.revenueGenerated, p.directCosts, p.netPlatformProfit, p.marginPercent,
    ].map(csvCell).join(","));
    const blob = new Blob([[headers.map(csvCell).join(","), ...lines].join("\n")], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = `evijay-partner-profit-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return (
    <div className="pf-page">
      <div className="pf-head">
        <span className="pf-label">FINANCE</span>
        <h1>Profit &amp; Pricing</h1>
        <p>Client pays eVijay Ads. A fixed share goes to the partner, direct costs are covered, and the rest is profit. GST is only collected and passed on, so it is never counted as profit.</p>
      </div>

      {error && <p style={{ color: "#b91c1c" }}>{error}</p>}

      <div className="pf-grid">
        <div className="pf-card"><p>Contract value (ex GST)</p><h2>{money(summary?.contractValue)}</h2></div>
        <div className="pf-card"><p>Received from clients</p><h2>{money(summary?.received)}</h2></div>
        <div className="pf-card"><p>Client outstanding (incl. GST)</p><h2>{money(summary?.outstanding)}</h2></div>
        <div className="pf-card"><p>Partner cost (full term)</p><h2>{money(summary?.partnerCostProjected)}</h2></div>
        <div className="pf-card"><p>Partner paid</p><h2>{money(summary?.partnerPaid)}</h2></div>
        <div className="pf-card"><p>Partner payable now</p><h2>{money(summary?.partnerPending)}</h2></div>
        <div className={`pf-card ${(summary?.expectedProfit || 0) >= 0 ? "good" : "bad"}`}>
          <p>Expected net profit · {pct(summary?.expectedMarginPercent)}</p><h2>{money(summary?.expectedProfit)}</h2>
        </div>
        <div className={`pf-card ${(summary?.cashProfit || 0) >= 0 ? "good" : "bad"}`}>
          <p>Profit in hand (cash basis)</p><h2>{money(summary?.cashProfit)}</h2>
        </div>
      </div>

      <div className="pf-panel">
        <h3>Pricing Planner</h3>
        <p>Try numbers before quoting a client. Defaults are examples, so change them to your real rates.</p>
        <div className="pf-planner">
          <div className="pf-form">
            <label>Vehicles<input type="number" min="0" value={input.vehicles} onChange={set("vehicles")} /></label>
            <label>Days<input type="number" min="0" value={input.days} onChange={set("days")} /></label>
            <label>Client rate per vehicle per day (₹)<input type="number" min="0" value={input.rate} onChange={set("rate")} /></label>
            <label>GST (%)<input type="number" min="0" max="100" value={input.gst} onChange={set("gst")} /></label>
            <label>Partner share (% of client rate)<input type="number" min="0" max="100" value={input.share} onChange={set("share")} /></label>
            <label>Print + install per vehicle (₹)<input type="number" min="0" value={input.print} onChange={set("print")} /></label>
            <label>Overhead per vehicle per day (₹)<input type="number" min="0" step="0.5" value={input.overhead} onChange={set("overhead")} /></label>
          </div>

          <div>
            <div className="pf-split" aria-label="Where each rupee of client money goes">
              <span style={{ width: `${(result.partner / total) * 100}%`, background: "#2563eb" }} />
              <span style={{ width: `${((result.print + result.overhead) / total) * 100}%`, background: "#f59e0b" }} />
              <span style={{ width: `${Math.max(0, (result.profit / total) * 100)}%`, background: "#16a34a" }} />
            </div>
            <div className="pf-legend">
              <span><i className="pf-dot" style={{ background: "#2563eb" }} />Partner {pct(result.revenue ? (result.partner / result.revenue) * 100 : 0)}</span>
              <span><i className="pf-dot" style={{ background: "#f59e0b" }} />Direct costs {pct(result.revenue ? ((result.print + result.overhead) / result.revenue) * 100 : 0)}</span>
              <span><i className="pf-dot" style={{ background: "#16a34a" }} />Profit {pct(result.margin)}</span>
            </div>
            <table className="pf-rows">
              <tbody>
                <tr><td>Client pays (before GST)</td><td>{money(result.revenue)}</td></tr>
                <tr><td>GST collected (goes to government)</td><td>{money(result.gst)}</td></tr>
                <tr><td>Client total invoice</td><td>{money(result.clientTotal)}</td></tr>
                <tr><td>Partners get (all vehicles)</td><td>{money(result.partner)}</td></tr>
                <tr><td>Print + installation</td><td>{money(result.print)}</td></tr>
                <tr><td>Overhead (GPS, server, SMS, support)</td><td>{money(result.overhead)}</td></tr>
                <tr className="total"><td>Net profit</td><td className={result.profit >= 0 ? "pf-pos" : "pf-neg"}>{money(result.profit)} ({pct(result.margin)})</td></tr>
              </tbody>
            </table>
            <p className="pf-note">
              Each partner earns <strong>{money(result.partnerDaily)}</strong> per day (about {money(result.partnerDaily * 30)} per month).
              Do not give partners more than <strong>{pct(result.breakEven)}</strong> of the client rate, or this campaign makes no profit.
            </p>
          </div>
        </div>
      </div>

      <div className="pf-panel">
        <div className="pf-bar">
          <div>
            <h3>Campaign profit</h3>
            <p style={{ margin: 0 }}>Expected profit uses the full campaign term; cash profit uses only money received so far.</p>
          </div>
          <button type="button" className="pf-btn" onClick={exportCsv} disabled={!data?.campaigns?.length}>Export CSV</button>
        </div>
        <div className="pf-table-wrap">
          <table className="pf-table">
            <thead>
              <tr>
                <th>Campaign</th><th>Client</th><th className="num">Vehicles</th><th className="num">Contract</th>
                <th className="num">Received</th><th className="num">Partner cost</th><th className="num">Print+install</th>
                <th className="num">Overhead</th><th className="num">Expected profit</th><th className="num">Margin</th><th className="num">Cash profit</th>
              </tr>
            </thead>
            <tbody>
              {!data && <tr><td colSpan="11">Loading…</td></tr>}
              {data?.campaigns?.length === 0 && <tr><td colSpan="11">No campaigns yet.</td></tr>}
              {data?.campaigns?.map((c) => (
                <tr key={c.campaignId}>
                  <td>{c.campaignName}</td><td>{c.clientName}</td><td className="num">{c.vehicles}</td>
                  <td className="num">{money(c.contractValue)}</td><td className="num">{money(c.received)}</td>
                  <td className="num">{money(c.partnerCostProjected)}</td><td className="num">{money(c.printInstallCost)}</td>
                  <td className="num">{money(c.overheadProjected)}</td>
                  <td className={`num ${c.expectedProfit >= 0 ? "pf-pos" : "pf-neg"}`}>{money(c.expectedProfit)}</td>
                  <td className="num">{pct(c.expectedMarginPercent)}</td>
                  <td className={`num ${c.cashProfit >= 0 ? "pf-pos" : "pf-neg"}`}>{money(c.cashProfit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {data?.byClient?.length > 0 && (
        <div className="pf-panel">
          <h3>Profit by client</h3>
          <p>Which advertiser makes you the most money.</p>
          <div className="pf-table-wrap">
            <table className="pf-table" style={{ minWidth: 520 }}>
              <thead><tr><th>Client</th><th className="num">Campaigns</th><th className="num">Contract</th><th className="num">Expected profit</th><th className="num">Margin</th></tr></thead>
              <tbody>
                {data.byClient.map((c) => (
                  <tr key={c.clientName}>
                    <td>{c.clientName}</td><td className="num">{c.campaigns}</td><td className="num">{money(c.contractValue)}</td>
                    <td className={`num ${c.expectedProfit >= 0 ? "pf-pos" : "pf-neg"}`}>{money(c.expectedProfit)}</td>
                    <td className="num">{pct(c.expectedMarginPercent)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="pf-panel">
        <div className="pf-bar">
          <div>
            <h3>Partner Earnings &amp; Profit</h3>
            <p style={{ margin: 0 }}>Per-partner payouts, active days, attributed revenue, and net platform profit generated.</p>
          </div>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
            <input
              type="search"
              placeholder="Search partner, vehicle, city..."
              value={partnerSearch}
              onChange={(e) => setPartnerSearch(e.target.value)}
              style={{ padding: "8px 10px", border: "1px solid #cbd5e1", borderRadius: 8, fontSize: 13 }}
            />
            <button type="button" className="pf-btn" onClick={exportPartnerCsv} disabled={!filteredPartners.length}>
              Export Partner CSV
            </button>
          </div>
        </div>
        <div className="pf-table-wrap">
          <table className="pf-table">
            <thead>
              <tr>
                <th>Partner</th><th>Vehicle</th><th>City</th><th>Status</th>
                <th className="num">Ads (Act/Tot)</th><th className="num">Active Days</th>
                <th className="num">Partner Earned</th><th className="num">Paid</th><th className="num">Pending</th>
                <th className="num">Rev. Generated</th><th className="num">Direct Costs</th>
                <th className="num">Platform Profit</th><th className="num">Margin</th>
              </tr>
            </thead>
            <tbody>
              {!data && <tr><td colSpan="13">Loading…</td></tr>}
              {data && filteredPartners.length === 0 && <tr><td colSpan="13">No partners found.</td></tr>}
              {filteredPartners.map((p) => (
                <tr key={p.partnerId}>
                  <td>
                    <strong>{p.partnerName}</strong>
                    {p.partnerCode && <small style={{ display: "block", color: "#64748b" }}>{p.partnerCode}</small>}
                  </td>
                  <td>{p.vehicleNumber}</td>
                  <td>{p.city || "—"}</td>
                  <td>{p.status}</td>
                  <td className="num">{p.activeAssignments} / {p.assignmentsCount}</td>
                  <td className="num">{p.totalActiveDays}</td>
                  <td className="num">{money(p.partnerEarned)}</td>
                  <td className="num pf-pos">{money(p.paidAmount)}</td>
                  <td className="num" style={{ color: p.pendingAmount > 0 ? "#b45309" : "#64748b", fontWeight: 600 }}>
                    {money(p.pendingAmount)}
                  </td>
                  <td className="num">{money(p.revenueGenerated)}</td>
                  <td className="num">{money(p.directCosts)}</td>
                  <td className={`num ${p.netPlatformProfit >= 0 ? "pf-pos" : "pf-neg"}`}>{money(p.netPlatformProfit)}</td>
                  <td className="num">{pct(p.marginPercent)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="pf-panel">
        <div className="pf-bar">
          <div>
            <h3>Financial History</h3>
            <p style={{ margin: 0 }}>Recent partner payout batches and client payment receipts.</p>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="button"
              className="pf-btn"
              style={{ background: historyTab === "payouts" ? "#0f172a" : "#e2e8f0", color: historyTab === "payouts" ? "#fff" : "#0f172a" }}
              onClick={() => setHistoryTab("payouts")}
            >
              Partner Payout Batches ({data?.recentPayoutBatches?.length || 0})
            </button>
            <button
              type="button"
              className="pf-btn"
              style={{ background: historyTab === "payments" ? "#0f172a" : "#e2e8f0", color: historyTab === "payments" ? "#fff" : "#0f172a" }}
              onClick={() => setHistoryTab("payments")}
            >
              Client Payments ({data?.recentPayments?.length || 0})
            </button>
          </div>
        </div>

        <div className="pf-table-wrap">
          {historyTab === "payouts" ? (
            <table className="pf-table" style={{ minWidth: 640 }}>
              <thead>
                <tr>
                  <th>Batch No</th><th>Partner</th><th className="num">Amount</th>
                  <th>Method</th><th>Reference</th><th>Paid Date</th><th>Reconciled</th>
                </tr>
              </thead>
              <tbody>
                {!(data?.recentPayoutBatches?.length) && <tr><td colSpan="7">No partner payout batches recorded yet.</td></tr>}
                {(data?.recentPayoutBatches || []).map((b) => (
                  <tr key={b._id}>
                    <td><strong>{b.batchNo}</strong></td>
                    <td>{b.partnerName}</td>
                    <td className="num">{money(b.totalAmount)}</td>
                    <td>{b.method}</td>
                    <td>{b.transactionReference}</td>
                    <td>{new Date(b.paidAt).toLocaleDateString("en-IN")}</td>
                    <td>{b.reconciled ? "Reconciled" : "Pending check"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : (
            <table className="pf-table" style={{ minWidth: 640 }}>
              <thead>
                <tr>
                  <th>Client</th><th>Campaign</th><th className="num">Amount</th>
                  <th>Method</th><th>Reference</th><th>Status</th><th>Date</th>
                </tr>
              </thead>
              <tbody>
                {!(data?.recentPayments?.length) && <tr><td colSpan="7">No client payments recorded yet.</td></tr>}
                {(data?.recentPayments || []).map((p) => (
                  <tr key={p._id}>
                    <td><strong>{p.client}</strong></td>
                    <td>{p.campaign}</td>
                    <td className="num">{money(p.amount)}</td>
                    <td>{p.method}</td>
                    <td>{p.transactionReference || p.razorpayPaymentId || "—"}</td>
                    <td>{p.status}</td>
                    <td>{new Date(p.date).toLocaleDateString("en-IN")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}

export default Profit;
