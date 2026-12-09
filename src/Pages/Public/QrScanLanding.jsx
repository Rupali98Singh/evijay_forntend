import { useEffect, useState } from "react";
import { useParams, useSearchParams } from "react-router-dom";
import { CheckCircle2, Copy, ExternalLink, Gift, Send } from "lucide-react";
import API from "../../services/api";

function QrScanLanding() {
  const { code } = useParams();
  const [searchParams] = useSearchParams();
  const vehicleNumber = searchParams.get("v") || "";

  const [campaign, setCampaign] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const [leadForm, setLeadForm] = useState({ leadName: "", leadPhone: "", leadEmail: "" });
  const [leadSubmitted, setLeadSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    API.get(`/qr/public/${encodeURIComponent(code || "")}`, {
      params: { track: "1", v: vehicleNumber || undefined },
    })
      .then((res) => {
        if (!active) return;
        const c = res.data.campaign;
        setCampaign(c);
        if (c?.scanLandingMode === "direct" && c?.destinationUrl) {
          window.setTimeout(() => {
            window.location.replace(c.destinationUrl);
          }, 500);
        }
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || "Campaign QR code not found.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [code, vehicleNumber]);

  const logEvent = async (eventType, extra = {}) => {
    await API.post(`/qr/public/${encodeURIComponent(code || "")}/event`, {
      eventType,
      vehicleNumber,
      ...extra,
    }).catch(() => null);
  };

  const handleCopyCoupon = async () => {
    if (!campaign?.promoCode) return;
    navigator.clipboard?.writeText(campaign.promoCode);
    setCopied(true);
    await logEvent("coupon_claim");
  };

  const handleVisitWebsite = async () => {
    if (!campaign?.destinationUrl) return;
    await logEvent("website_click");
    window.location.href = campaign.destinationUrl;
  };

  const handleLeadSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await API.post(`/qr/public/${encodeURIComponent(code || "")}/event`, {
        eventType: "lead",
        vehicleNumber,
        ...leadForm,
      });
      setLeadSubmitted(true);
    } catch (err) {
      alert(err.response?.data?.message || "Unable to submit your details");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)", display: "grid", placeItems: "center", padding: 18 }}>
      <div style={{ background: "#fff", borderRadius: 20, padding: 26, width: "100%", maxWidth: 440, boxShadow: "0 20px 50px rgba(0,0,0,.28)" }}>
        <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: ".08em", color: "#2563eb", textTransform: "uppercase" }}>
          eVijay Ads · Verified Campaign
        </div>

        {loading ? (
          <p style={{ padding: "24px 0" }}>Loading offer details…</p>
        ) : error ? (
          <div style={{ padding: "18px 0", color: "#b91c1c" }}>{error}</div>
        ) : campaign?.scanLandingMode === "direct" && campaign?.destinationUrl ? (
          <div style={{ textAlign: "center", padding: "24px 0" }}>
            <h2 style={{ margin: "0 0 8px" }}>{campaign.clientName}</h2>
            <p style={{ color: "#475569" }}>Opening {campaign.destinationUrl}…</p>
            <a href={campaign.destinationUrl} style={{ color: "#2563eb", fontWeight: 700 }}>Click here if not redirected</a>
          </div>
        ) : (
          <div style={{ display: "grid", gap: 16, marginTop: 8 }}>
            <div>
              <h1 style={{ margin: "0 0 6px", fontSize: 24, color: "#0f172a" }}>{campaign.clientName}</h1>
              <h2 style={{ margin: "0 0 6px", fontSize: 17, color: "#1d4ed8", fontWeight: 600 }}>
                {campaign.offerTitle || campaign.campaignName}
              </h2>
              {campaign.description && (
                <p style={{ margin: 0, color: "#475569", fontSize: 14 }}>{campaign.description}</p>
              )}
            </div>

            {campaign.promoCode && (
              <div style={{ background: "#eff6ff", border: "2px dashed #3b82f6", borderRadius: 12, padding: 14, textAlign: "center" }}>
                <div style={{ fontSize: 12, color: "#1e40af", fontWeight: 600, marginBottom: 4 }}>
                  <Gift size={14} style={{ verticalAlign: "middle", marginRight: 4 }} />
                  EXCLUSIVE PROMO CODE
                </div>
                <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: ".08em", color: "#0f172a" }}>
                  {campaign.promoCode}
                </div>
                <button
                  type="button"
                  onClick={handleCopyCoupon}
                  style={{ marginTop: 8, background: "#2563eb", color: "#fff", border: 0, borderRadius: 8, padding: "7px 14px", fontWeight: 600, cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6 }}
                >
                  {copied ? <CheckCircle2 size={15} /> : <Copy size={15} />}
                  {copied ? "Code Copied!" : "Copy Coupon Code"}
                </button>
              </div>
            )}

            {campaign.destinationUrl && (
              <button
                type="button"
                onClick={handleVisitWebsite}
                style={{ width: "100%", background: "#0f172a", color: "#fff", border: 0, borderRadius: 10, padding: "12px 16px", fontSize: 15, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: 8 }}
              >
                Visit Official Website <ExternalLink size={16} />
              </button>
            )}

            <div style={{ borderTop: "1px solid #e2e8f0", paddingTop: 14 }}>
              <h3 style={{ margin: "0 0 8px", fontSize: 15, color: "#0f172a" }}>
                Claim Offer / Request Callback
              </h3>
              {leadSubmitted ? (
                <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 10, padding: 12, color: "#15803d", fontSize: 14 }}>
                  <CheckCircle2 size={16} style={{ verticalAlign: "middle", marginRight: 6 }} />
                  Thank you! Your offer claim has been registered with {campaign.clientName}.
                </div>
              ) : (
                <form onSubmit={handleLeadSubmit} style={{ display: "grid", gap: 9 }}>
                  <input
                    required
                    placeholder="Your Name"
                    value={leadForm.leadName}
                    onChange={(e) => setLeadForm({ ...leadForm, leadName: e.target.value })}
                    style={{ padding: 10, borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 14 }}
                  />
                  <input
                    required
                    type="tel"
                    placeholder="Mobile Number"
                    value={leadForm.leadPhone}
                    onChange={(e) => setLeadForm({ ...leadForm, leadPhone: e.target.value })}
                    style={{ padding: 10, borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 14 }}
                  />
                  <input
                    type="email"
                    placeholder="Email (Optional)"
                    value={leadForm.leadEmail}
                    onChange={(e) => setLeadForm({ ...leadForm, leadEmail: e.target.value })}
                    style={{ padding: 10, borderRadius: 8, border: "1px solid #cbd5e1", fontSize: 14 }}
                  />
                  <button
                    type="submit"
                    disabled={submitting}
                    style={{ background: "#16a34a", color: "#fff", border: 0, borderRadius: 8, padding: "10px 14px", fontWeight: 700, cursor: "pointer", display: "inline-flex", alignItems: "center", justifyContent: "center", gap: 6 }}
                  >
                    <Send size={15} />
                    {submitting ? "Submitting…" : "Claim Offer Now"}
                  </button>
                </form>
              )}
            </div>

            <div style={{ fontSize: 11, color: "#94a3b8", textAlign: "center" }}>
              Powered by eVijay Ads{vehicleNumber ? ` · Vehicle ${vehicleNumber}` : ""}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default QrScanLanding;
