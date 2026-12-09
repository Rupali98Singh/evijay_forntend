import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  ExternalLink,
  RefreshCw,
  X,
} from "lucide-react";
import { Link } from "react-router-dom";
import API from "../../services/api";
import "./Css/AdRequests.css";

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "—"
    : date.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      });
};

function AdRequests() {
  const [requests, setRequests] = useState([]);
  const [filter, setFilter] = useState("Pending");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [reviewRequest, setReviewRequest] = useState(null);
  const [reviewStatus, setReviewStatus] = useState("");
  const [adminRemarks, setAdminRemarks] = useState("");

  const fetchRequests = useCallback(async () => {
    try {
      const response = await API.get("/ad-requests");
      setRequests(response.data.requests || []);
      setError("");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Unable to load ad requests."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const initialRequest = window.setTimeout(fetchRequests, 0);
    const interval = window.setInterval(fetchRequests, 30000);
    return () => {
      window.clearTimeout(initialRequest);
      window.clearInterval(interval);
    };
  }, [fetchRequests]);

  const requestCounts = useMemo(() => ({
    pending: requests.filter((request) => request.status === "Pending").length,
    approved: requests.filter((request) => request.status === "Approved").length,
    rejected: requests.filter((request) => request.status === "Rejected").length,
  }), [requests]);

  const filteredRequests = useMemo(() => {
    const query = search.trim().toLowerCase();
    return requests.filter((request) => {
      const matchesStatus = filter === "All" || request.status === filter;
      const searchable = [
        request.partnerName,
        request.vehicleNumber,
        request.city,
        request.message,
      ].filter(Boolean).join(" ").toLowerCase();
      return matchesStatus && (!query || searchable.includes(query));
    });
  }, [filter, requests, search]);

  const openReview = (request, status) => {
    setReviewRequest(request);
    setReviewStatus(status);
    setAdminRemarks(request.adminRemarks || "");
    setError("");
    setNotice("");
  };

  const closeReview = () => {
    if (saving) return;
    setReviewRequest(null);
    setReviewStatus("");
    setAdminRemarks("");
  };

  const submitReview = async (event) => {
    event.preventDefault();
    const remarks = adminRemarks.trim();
    if (reviewStatus === "Rejected" && !remarks) {
      setError("Add a short reason before rejecting this request.");
      return;
    }

    try {
      setSaving(true);
      setError("");
      const response = await API.put(`/ad-requests/${reviewRequest._id}`, {
        status: reviewStatus,
        adminRemarks: remarks,
      });
      setRequests((current) =>
        current.map((request) =>
          request._id === reviewRequest._id
            ? response.data.request
            : request
        )
      );
      setNotice(
        reviewStatus === "Approved"
          ? "Request approved. Now assign an active campaign to this vehicle."
          : "Request rejected and the reason was sent to the partner."
      );
      setReviewRequest(null);
      setReviewStatus("");
      setAdminRemarks("");
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || "Unable to review this request."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="ad-requests-page">
      <header className="ad-requests-heading">
        <div>
          <span className="ad-requests-eyebrow">PARTNER OPERATIONS</span>
          <h1>Ad Requests</h1>
          <p>Review partner requests, then assign a suitable campaign and vehicle.</p>
        </div>
        <button type="button" className="ad-requests-refresh" onClick={fetchRequests}>
          <RefreshCw size={16} /> Refresh
        </button>
      </header>

      <div className="ad-requests-guide">
        <AlertCircle size={19} />
        <p>
          Approving a request does not assign an advertisement. To show an ad in
          the partner dashboard, open Assignments and assign an active campaign
          to the partner&apos;s vehicle.
        </p>
        <Link to="/admin/assignments">
          Go to Assignments <ExternalLink size={15} />
        </Link>
      </div>

      {error && <div className="ad-requests-alert error" role="alert">{error}</div>}
      {notice && <div className="ad-requests-alert success" role="status">{notice}</div>}

      <section className="ad-requests-stats" aria-label="Ad request totals">
        <article><Clock3 size={19} /><span>Pending</span><strong>{requestCounts.pending}</strong></article>
        <article><CheckCircle2 size={19} /><span>Approved</span><strong>{requestCounts.approved}</strong></article>
        <article><X size={19} /><span>Rejected</span><strong>{requestCounts.rejected}</strong></article>
      </section>

      <section className="ad-requests-card">
        <div className="ad-requests-toolbar">
          <div>
            <h2>Partner requests</h2>
            <p>New requests refresh automatically every 30 seconds.</p>
          </div>
          <div className="ad-requests-filters">
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Search partner, vehicle or city"
              aria-label="Search ad requests"
            />
            <select
              value={filter}
              onChange={(event) => setFilter(event.target.value)}
              aria-label="Filter requests by status"
            >
              {["Pending", "Approved", "Rejected", "All"].map((status) => (
                <option key={status} value={status}>{status}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="ad-requests-table-wrap">
          <table className="ad-requests-table">
            <thead>
              <tr>
                <th>Partner / Vehicle</th>
                <th>City</th>
                <th>Request</th>
                <th>Submitted</th>
                <th>Status / Admin note</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredRequests.map((request) => (
                <tr key={request._id}>
                  <td>
                    <strong>{request.partnerName || request.partner?.name || "Partner"}</strong>
                    <span>{request.vehicleNumber || request.vehicle?.vehicleNumber || "—"}</span>
                    {request.partner?.phone && <span>{request.partner.phone}</span>}
                  </td>
                  <td>{request.city || "—"}</td>
                  <td>{request.message || "Ad request"}</td>
                  <td>{formatDate(request.createdAt)}</td>
                  <td>
                    <span className={`ad-request-status ${request.status?.toLowerCase()}`}>
                      {request.status}
                    </span>
                    <small>{request.adminRemarks || "No admin note"}</small>
                  </td>
                  <td>
                    {request.status === "Pending" ? (
                      <div className="ad-request-actions">
                        <button type="button" onClick={() => openReview(request, "Approved")}>
                          Approve
                        </button>
                        <button type="button" className="reject" onClick={() => openReview(request, "Rejected")}>
                          Reject
                        </button>
                      </div>
                    ) : "Reviewed"}
                  </td>
                </tr>
              ))}
              {loading && (
                <tr><td colSpan="6" className="ad-requests-empty">Loading requests…</td></tr>
              )}
              {!loading && filteredRequests.length === 0 && (
                <tr>
                  <td colSpan="6" className="ad-requests-empty">
                    {requests.length
                      ? "No requests match this search or status."
                      : "No partner ad requests yet. Partners can submit one from their Ads page."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {reviewRequest && (
        <div className="ad-request-modal-overlay" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeReview();
        }}>
          <section
            className="ad-request-modal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="ad-request-review-title"
          >
            <header>
              <div>
                <h2 id="ad-request-review-title">
                  {reviewStatus === "Approved" ? "Approve request" : "Reject request"}
                </h2>
                <p>{reviewRequest.partnerName} · {reviewRequest.vehicleNumber}</p>
              </div>
              <button type="button" className="ad-request-close" onClick={closeReview} aria-label="Close">
                <X size={19} />
              </button>
            </header>
            <form onSubmit={submitReview}>
              <label htmlFor="ad-request-remarks">
                {reviewStatus === "Rejected" ? "Reason (required)" : "Note for partner (optional)"}
              </label>
              <textarea
                id="ad-request-remarks"
                value={adminRemarks}
                onChange={(event) => setAdminRemarks(event.target.value)}
                maxLength={500}
                rows={4}
                placeholder={reviewStatus === "Rejected"
                  ? "Explain why this request cannot be approved."
                  : "Let the partner know what happens next."}
              />
              {error && <p className="ad-requests-alert error" role="alert">{error}</p>}
              <p className="ad-request-modal-hint">
                An approved request still needs a campaign assignment before an ad appears.
              </p>
              <div className="ad-request-modal-actions">
                <button type="button" onClick={closeReview} disabled={saving}>Cancel</button>
                <button
                  type="submit"
                  className={reviewStatus === "Rejected" ? "reject" : ""}
                  disabled={saving}
                >
                  {saving ? "Saving…" : reviewStatus === "Approved" ? "Approve request" : "Reject request"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}

export default AdRequests;
