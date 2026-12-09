import { useCallback, useEffect, useState } from "react";
import { Download, Plus, QrCode, X } from "lucide-react";
import API from "../../services/api";

const initialBookForm = {
  campaignName: "",
  city: "",
  targetAreas: "",
  vehiclesNeeded: 10,
  startDate: "",
  endDate: "",
  billingModel: "Per Vehicle Per Day",
  proposedBudget: "",
  destinationUrl: "",
  promoCode: "",
  offerTitle: "",
  description: "",
};

function MyCampaigns() {
  const [campaigns, setCampaigns] = useState([]);
  const [requests, setRequests] = useState([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [qrCampaign, setQrCampaign] = useState(null);
  const [qrImageUrl, setQrImageUrl] = useState("");
  const [showBookModal, setShowBookModal] = useState(false);
  const [bookForm, setBookForm] = useState(initialBookForm);
  const [bookingBusy, setBookingBusy] = useState(false);

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const canBook = user.clientRole !== "viewer";

  const loadData = useCallback(async () => {
    try {
      const [cRes, rRes] = await Promise.all([
        API.get("/clients/campaigns"),
        API.get("/clients/campaign-requests").catch(() => ({ data: { requests: [] } })),
      ]);
      setCampaigns(cRes.data.campaigns || []);
      setRequests(rRes.data?.requests || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load campaigns");
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(loadData);
  }, [loadData]);

  const openQr = async (campaign) => {
    setQrCampaign(campaign);
    setQrImageUrl("");
    try {
      const res = await API.get(`/qr/campaigns/${campaign._id}/image?format=png`, {
        responseType: "blob",
      });
      setQrImageUrl(URL.createObjectURL(res.data));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load QR code");
    }
  };

  const closeQr = () => {
    if (qrImageUrl) URL.revokeObjectURL(qrImageUrl);
    setQrImageUrl("");
    setQrCampaign(null);
  };

  const downloadBlob = async (endpoint, filename) => {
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
      setError(err.response?.data?.message || "Unable to download file");
    }
  };

  const openCreative = async (file) => {
    const creativeWindow = window.open("", "_blank");
    if (!creativeWindow) {
      setError("Allow pop-ups in your browser to view this creative.");
      return;
    }
    creativeWindow.document.body.textContent = "Loading creative...";
    try {
      const response = await API.get(`/files/${file.storedName}`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(response.data);
      creativeWindow.location.href = url;
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (requestError) {
      creativeWindow.close();
      setError(requestError.response?.data?.message || "Unable to open creative file");
    }
  };

  const submitBooking = async (e) => {
    e.preventDefault();
    setBookingBusy(true);
    setError("");
    setNotice("");
    try {
      await API.post("/clients/campaign-requests", {
        ...bookForm,
        vehiclesNeeded: Number(bookForm.vehiclesNeeded),
        proposedBudget: Number(bookForm.proposedBudget),
      });
      setShowBookModal(false);
      setBookForm(initialBookForm);
      setNotice("Campaign booking request submitted! Our team will review and activate it shortly.");
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to submit campaign booking");
    } finally {
      setBookingBusy(false);
    }
  };

  const estimatedDays =
    bookForm.startDate && bookForm.endDate && bookForm.endDate >= bookForm.startDate
      ? Math.round((new Date(bookForm.endDate) - new Date(bookForm.startDate)) / 86400000) + 1
      : 0;
  const suggestedEstimate = estimatedDays * (Number(bookForm.vehiclesNeeded) || 0) * 80;

  return (
    <div className="portal-page">
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 12 }}>
        <div>
          <h1>My Campaigns</h1>
          <p style={{ margin: 0, color: "#64748b", fontSize: 14 }}>
            Campaign details, QR creatives, and self-serve campaign booking requests.
          </p>
        </div>
        {canBook && (
          <button
            type="button"
            className="ev-btn ev-btn-primary"
            onClick={() => setShowBookModal(true)}
          >
            <Plus size={16} /> Book New Campaign
          </button>
        )}
      </div>

      {error && <p style={{ color: "#b91c1c" }}>{error}</p>}
      {notice && <p style={{ color: "#15803d", background: "#f0fdf4", padding: "10px 14px", borderRadius: 10 }}>{notice}</p>}

      <table className="portal-table">
        <thead>
          <tr>
            <th>Campaign</th>
            <th>Dates</th>
            <th>City / Target</th>
            <th>Billing</th>
            <th>Creative</th>
            <th>QR Code</th>
            <th>Budget</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {campaigns.map((item) => (
            <tr key={item._id}>
              <td><strong>{item.campaignName}</strong></td>
              <td>{new Date(item.startDate).toLocaleDateString()} - {new Date(item.endDate).toLocaleDateString()}</td>
              <td>{[item.city, ...(item.targetAreas || [])].filter(Boolean).join(" · ") || item.description || "All areas"}</td>
              <td>{item.billingModel || "Negotiated"}</td>
              <td>
                {(item.creativeFiles || []).map((file) => (
                  <button key={file._id} type="button" className="ev-btn ev-btn-sm ev-btn-soft-primary" onClick={() => openCreative(file)}>
                    {file.originalName}
                  </button>
                ))}
              </td>
              <td>
                <button type="button" className="ev-btn ev-btn-sm ev-btn-soft-teal" onClick={() => openQr(item)}>
                  <QrCode size={14} /> {item.qrCode || "QR"}
                </button>
              </td>
              <td>₹{Number(item.budget || 0).toLocaleString("en-IN")}</td>
              <td><span className={`status-badge ${String(item.status || "").toLowerCase()}`}>{item.status}</span></td>
            </tr>
          ))}
          {campaigns.length === 0 && (
            <tr><td colSpan="8">No campaigns yet. Use "Book New Campaign" to request one!</td></tr>
          )}
        </tbody>
      </table>

      {requests.length > 0 && (
        <>
          <h3 style={{ margin: "12px 0 0" }}>My Campaign Booking Requests</h3>
          <table className="portal-table">
            <thead>
              <tr>
                <th>Campaign Name</th>
                <th>City &amp; Vehicles</th>
                <th>Period</th>
                <th>Proposed Budget</th>
                <th>Status</th>
                <th>Admin Note</th>
              </tr>
            </thead>
            <tbody>
              {requests.map((r) => (
                <tr key={r._id}>
                  <td><strong>{r.campaignName}</strong></td>
                  <td>{r.city} · {r.vehiclesNeeded} vehicles</td>
                  <td>{new Date(r.startDate).toLocaleDateString()} – {new Date(r.endDate).toLocaleDateString()}</td>
                  <td>₹{Number(r.proposedBudget || 0).toLocaleString("en-IN")}</td>
                  <td><span className={`status-badge ${r.status?.toLowerCase()}`}>{r.status}</span></td>
                  <td>{r.adminRemarks || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {qrCampaign && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,.5)", display: "grid", placeItems: "center", zIndex: 100 }} onClick={closeQr}>
          <div style={{ background: "#fff", padding: 24, borderRadius: 14, width: "92%", maxWidth: 420, textAlign: "center" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <h3 style={{ margin: 0 }}>{qrCampaign.campaignName}</h3>
              <button type="button" onClick={closeQr}><X size={16} /></button>
            </div>
            {qrImageUrl ? <img src={qrImageUrl} alt="Campaign QR" style={{ width: 200, height: 200, borderRadius: 10, border: "1px solid #e2e8f0" }} /> : <p>Loading QR…</p>}
            <p style={{ fontSize: 12, color: "#475569" }}>QR ID: <code>{qrCampaign.qrCode}</code></p>
            <div style={{ display: "flex", gap: 8, justifyContent: "center", flexWrap: "wrap" }}>
              <button type="button" className="ev-btn ev-btn-sm ev-btn-dark" onClick={() => downloadBlob(`/qr/campaigns/${qrCampaign._id}/poster`, `stepney-qr-poster-${qrCampaign.qrCode || qrCampaign._id}.pdf`)}>
                <Download size={14} /> Stepney Poster PDF
              </button>
              <button type="button" className="ev-btn ev-btn-sm ev-btn-soft-primary" onClick={() => downloadBlob(`/qr/campaigns/${qrCampaign._id}/vehicle-stickers`, `vehicle-qr-stickers-${qrCampaign.qrCode || qrCampaign._id}.pdf`)}>
                <Download size={14} /> Vehicle Stickers PDF
              </button>
            </div>
          </div>
        </div>
      )}

      {showBookModal && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,.5)", display: "grid", placeItems: "center", zIndex: 100 }} onClick={() => setShowBookModal(false)}>
          <div style={{ background: "#fff", padding: 24, borderRadius: 14, width: "94%", maxWidth: 520, maxHeight: "90vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
              <h3 style={{ margin: 0 }}>Book New E-Rickshaw Campaign</h3>
              <button type="button" onClick={() => setShowBookModal(false)}><X size={16} /></button>
            </div>
            <form onSubmit={submitBooking} style={{ display: "grid", gap: 10 }}>
              <input required placeholder="Campaign Name (e.g. Summer Mega Sale)" value={bookForm.campaignName} onChange={(e) => setBookForm({ ...bookForm, campaignName: e.target.value })} style={{ padding: 9, borderRadius: 8, border: "1px solid #cbd5e1" }} />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <input required placeholder="City (e.g. Lucknow)" value={bookForm.city} onChange={(e) => setBookForm({ ...bookForm, city: e.target.value })} style={{ padding: 9, borderRadius: 8, border: "1px solid #cbd5e1" }} />
                <input required type="number" min="1" placeholder="Vehicles Needed" value={bookForm.vehiclesNeeded} onChange={(e) => setBookForm({ ...bookForm, vehiclesNeeded: e.target.value })} style={{ padding: 9, borderRadius: 8, border: "1px solid #cbd5e1" }} />
              </div>
              <input placeholder="Target Areas (comma separated, e.g. Hazratganj, Gomti Nagar)" value={bookForm.targetAreas} onChange={(e) => setBookForm({ ...bookForm, targetAreas: e.target.value })} style={{ padding: 9, borderRadius: 8, border: "1px solid #cbd5e1" }} />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <label style={{ fontSize: 12 }}>Start Date<input required type="date" value={bookForm.startDate} onChange={(e) => setBookForm({ ...bookForm, startDate: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 3 }} /></label>
                <label style={{ fontSize: 12 }}>End Date<input required type="date" min={bookForm.startDate || undefined} value={bookForm.endDate} onChange={(e) => setBookForm({ ...bookForm, endDate: e.target.value })} style={{ width: "100%", padding: 8, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 3 }} /></label>
              </div>
              {suggestedEstimate > 0 && (
                <div style={{ background: "#eff6ff", padding: "8px 12px", borderRadius: 8, fontSize: 12, color: "#1d4ed8", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span>Standard estimate ({bookForm.vehiclesNeeded} vehicles × {estimatedDays}d × ₹80): <strong>₹{suggestedEstimate.toLocaleString("en-IN")}</strong></span>
                  <button type="button" onClick={() => setBookForm({ ...bookForm, proposedBudget: String(suggestedEstimate) })}>Use</button>
                </div>
              )}
              <input required type="number" min="1" placeholder="Proposed Budget (pre-GST ₹)" value={bookForm.proposedBudget} onChange={(e) => setBookForm({ ...bookForm, proposedBudget: e.target.value })} style={{ padding: 9, borderRadius: 8, border: "1px solid #cbd5e1" }} />
              <input type="url" placeholder="QR Destination Website URL (Optional)" value={bookForm.destinationUrl} onChange={(e) => setBookForm({ ...bookForm, destinationUrl: e.target.value })} style={{ padding: 9, borderRadius: 8, border: "1px solid #cbd5e1" }} />
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
                <input placeholder="Promo Code (Optional)" value={bookForm.promoCode} onChange={(e) => setBookForm({ ...bookForm, promoCode: e.target.value.toUpperCase() })} style={{ padding: 9, borderRadius: 8, border: "1px solid #cbd5e1" }} />
                <input placeholder="Offer Headline (Optional)" value={bookForm.offerTitle} onChange={(e) => setBookForm({ ...bookForm, offerTitle: e.target.value })} style={{ padding: 9, borderRadius: 8, border: "1px solid #cbd5e1" }} />
              </div>
              <textarea rows="2" placeholder="Campaign notes / creative instructions" value={bookForm.description} onChange={(e) => setBookForm({ ...bookForm, description: e.target.value })} style={{ padding: 9, borderRadius: 8, border: "1px solid #cbd5e1" }} />
              <button type="submit" disabled={bookingBusy} style={{ background: "#2563eb", color: "#fff", borderColor: "#2563eb", justifyContent: "center", padding: 11 }}>
                {bookingBusy ? "Submitting…" : "Submit Booking Request"}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default MyCampaigns;
