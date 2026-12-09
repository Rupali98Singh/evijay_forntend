import { useEffect, useMemo, useState } from "react";
import { Building2, Download, FileText, Mail, Phone, ReceiptText } from "lucide-react";
import API from "../../services/api";
import "./Reports.css";

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

const csvCell = (value) => {
  let text = String(value ?? "");
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text.replaceAll('"', '""')}"`;
};

const csvRow = (values) => values.map(csvCell).join(",");

function Reports() {
  const [client, setClient] = useState(null);
  const [campaigns, setCampaigns] = useState([]);
  const [vehicleRows, setVehicleRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    Promise.all([
      API.get("/clients/reports"),
      API.get("/clients/vehicles"),
    ])
      .then(([campaignResponse, vehicleResponse]) => {
        if (!active) return;
        setClient(campaignResponse.data.client || null);
        setCampaigns(campaignResponse.data.campaigns || []);
        setVehicleRows(vehicleResponse.data.vehicles || []);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || "Unable to load campaign report.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const campaignSummary = useMemo(() => ({
    total: campaigns.length,
    active: campaigns.filter((campaign) => campaign.status === "Active").length,
    completed: campaigns.filter((campaign) => campaign.status === "Completed").length,
    totalBudget: campaigns.reduce((total, campaign) => total + Number(campaign.budget || 0), 0),
    assignedVehicles: vehicleRows.length,
  }), [campaigns, vehicleRows]);

  const downloadReport = () => {
    if (!client) {
      setError("Company details are not available. Reload the report and try again.");
      return;
    }

    const rows = [
      ["eVijay Ads", "Campaign Report"],
      ["Report generated", formatDate(new Date())],
      [],
      ["Client & Company Details"],
      ["Client name", client.name || "—"],
      ["Company name", client.companyName || "—"],
      ["Client ID", client.clientId || "—"],
      ["Email", client.email || "—"],
      ["Phone", client.phone || "—"],
      ["Billing address", client.billingAddress || client.address || "Not provided"],
      ["GSTIN", client.gstin || "Not provided"],
      [],
      ["Campaign Summary"],
      ["Total campaigns", campaignSummary.total],
      ["Active campaigns", campaignSummary.active],
      ["Completed campaigns", campaignSummary.completed],
      ["Total campaign budget (INR)", campaignSummary.totalBudget],
      [],
      ["Campaign Details"],
      ["Campaign", "Company", "Start date", "End date", "Status", "Budget (INR)", "Description"],
      ...campaigns.map((campaign) => [
        campaign.campaignName,
        client.companyName || client.name,
        formatDate(campaign.startDate),
        formatDate(campaign.endDate),
        campaign.status,
        campaign.budget || 0,
        campaign.description || "—",
      ]),
      [],
      ["Assigned Vehicle Details"],
      [
        "Campaign",
        "Vehicle ID",
        "City",
        "Operating area",
        "Ad status",
        "GPS status",
        "Ad start date",
        "Ad end date",
        "Eligible active days",
        "Last GPS update",
      ],
      ...vehicleRows.map(({ assignment = {}, vehicle = {} }) => [
        assignment.campaignName || "—",
        vehicle.vehicleId || "—",
        vehicle.city || "—",
        vehicle.operatingZone || "—",
        assignment.status || "—",
        vehicle.gpsStatus || "Unavailable",
        formatDate(assignment.startDate),
        formatDate(assignment.endDate),
        assignment.activeDays ?? 0,
        vehicle.lastLocationUpdate
          ? new Date(vehicle.lastLocationUpdate).toISOString()
          : "—",
      ]),
    ];
    const csv = `\uFEFF${rows.map(csvRow).join("\r\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    const companySlug = (client.companyName || "client")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");
    link.href = url;
    link.download = `evijay-${companySlug}-campaign-report.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    setError("");
  };

  return (
    <div className="portal-page client-report-page">
      <div className="client-report-heading">
        <div>
          <span className="client-report-eyebrow">EVIJAY ADS · CLIENT REPORT</span>
          <h1>Campaign Reports</h1>
          <p>Company, campaign and assigned-vehicle details in one downloadable report.</p>
        </div>
        <button
          type="button"
          className="client-report-download"
          onClick={downloadReport}
          disabled={loading || !client}
        >
          <Download size={17} />
          {loading ? "Preparing…" : "Download Campaign Report"}
        </button>
      </div>

      {error && <div className="client-report-error" role="alert">{error}</div>}

      {client && (
        <section className="client-report-company">
          <div className="client-report-company-icon"><Building2 size={22} /></div>
          <div className="client-report-company-main">
            <span>PREPARED FOR</span>
            <h2>{client.companyName || client.name}</h2>
            <p>{client.name}{client.clientId ? ` · ${client.clientId}` : ""}</p>
          </div>
          <div className="client-report-company-contact">
            {client.email && <span><Mail size={15} />{client.email}</span>}
            {client.phone && <span><Phone size={15} />{client.phone}</span>}
            {(client.billingAddress || client.address) && (
              <span><ReceiptText size={15} />{client.billingAddress || client.address}</span>
            )}
            {client.gstin && <span>GSTIN: {client.gstin}</span>}
          </div>
        </section>
      )}

      <section className="client-report-summary" aria-label="Campaign summary">
        <article><span>Total campaigns</span><strong>{loading ? "…" : campaignSummary.total}</strong></article>
        <article><span>Active campaigns</span><strong>{loading ? "…" : campaignSummary.active}</strong></article>
        <article><span>Completed campaigns</span><strong>{loading ? "…" : campaignSummary.completed}</strong></article>
        <article><span>Assigned vehicles</span><strong>{loading ? "…" : campaignSummary.assignedVehicles}</strong></article>
        <article>
          <span>Total campaign budget</span>
          <strong>{loading ? "…" : `₹${campaignSummary.totalBudget.toLocaleString("en-IN")}`}</strong>
        </article>
      </section>

      <section className="client-report-campaigns">
        <div className="client-report-table-heading">
          <div className="client-report-table-icon"><FileText size={18} /></div>
          <div>
            <h2>Campaign details</h2>
            <p>Campaign dates, status and budget; download also includes vehicle and GPS details.</p>
          </div>
          <span>{campaignSummary.total} {campaignSummary.total === 1 ? "campaign" : "campaigns"}</span>
        </div>
        <div className="client-report-table-wrap">
          <table className="portal-table">
            <thead>
              <tr><th>Campaign</th><th>Start date</th><th>End date</th><th>Budget</th><th>Status</th></tr>
            </thead>
            <tbody>
              {campaigns.map((campaign) => (
                <tr key={campaign._id}>
                  <td><strong>{campaign.campaignName}</strong></td>
                  <td>{formatDate(campaign.startDate)}</td>
                  <td>{formatDate(campaign.endDate)}</td>
                  <td>₹{Number(campaign.budget || 0).toLocaleString("en-IN")}</td>
                  <td><span className={`client-report-status ${String(campaign.status || "").toLowerCase()}`}>{campaign.status || "—"}</span></td>
                </tr>
              ))}
              {loading && <tr><td colSpan="5">Loading campaigns…</td></tr>}
              {!loading && campaigns.length === 0 && (
                <tr><td colSpan="5" className="client-report-empty">No campaign records yet. Your report will include company details and a zero-campaign summary.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default Reports;
