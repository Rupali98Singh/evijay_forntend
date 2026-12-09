
import { useState, useEffect } from "react";
import {
  Wallet,
  Clock,
  Receipt,
  Search,
  Plus,
  X,
  CheckCircle,
  Ban,
  CreditCard,
  Download,
  AlertTriangle,
  RefreshCw,
} from "lucide-react";
import API from "../../services/api";
import "../Admin/Css/Payments.css";

const formatAmount = (amount) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount) || 0);

function Payments() {
  const [payments, setPayments] = useState([]);
  const [clients, setClients] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [invoices, setInvoices] = useState([]);
  const [pendingAlerts, setPendingAlerts] = useState([]);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [invoiceLoadingId, setInvoiceLoadingId] = useState("");
  const [invoiceError, setInvoiceError] = useState("");
  const [syncingInvoices, setSyncingInvoices] = useState(false);

  const [form, setForm] = useState({
    clientId: "",
    campaignId: "",
    amount: "",
    date: "",
    method: "UPI",
    status: "Pending",
    transactionReference: "",
  });

  // FETCH PAYMENTS, CLIENTS AND CAMPAIGNS
  const fetchData = async () => {
    try {
      setLoading(true);

      const [paymentRes, clientRes, campaignRes, invoiceRes] = await Promise.all([
        API.get("/payments"),
        API.get("/clients"),
        API.get("/campaigns"),
        API.get("/billing/invoices").catch(() => ({ data: { invoices: [], pendingAlerts: [] } })),
      ]);

      setPayments(paymentRes.data.payments || []);
      setClients(clientRes.data.clients || []);
      setCampaigns(campaignRes.data.campaigns || []);
      setInvoices(invoiceRes.data?.invoices || []);
      setPendingAlerts(invoiceRes.data?.pendingAlerts || []);
    } catch (error) {
      console.error("Error fetching payment data:", error);
      alert(
        error.response?.data?.message ||
        "Data load nahi ho paya. Backend check karein."
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const downloadPdf = async (endpoint, filename, loadingKey) => {
    setInvoiceError("");
    setInvoiceLoadingId(loadingKey);
    try {
      const response = await API.get(endpoint, { responseType: "blob" });
      const url = URL.createObjectURL(response.data);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 5000);
    } catch (error) {
      setInvoiceError(error.response?.data?.message || "Unable to download PDF.");
    } finally {
      setInvoiceLoadingId("");
    }
  };

  const syncAllInvoices = async () => {
    try {
      setSyncingInvoices(true);
      await API.post("/billing/invoices/sync");
      await fetchData();
    } catch (error) {
      alert(error.response?.data?.message || "Invoice sync failed");
    } finally {
      setSyncingInvoices(false);
    }
  };

  const openInvoice = async (payment) => {
    const invoiceWindow = window.open("", "_blank");
    if (!invoiceWindow) {
      setInvoiceError("Allow pop-ups in your browser to view this receipt.");
      return;
    }

    invoiceWindow.document.body.textContent = "Loading receipt...";
    setInvoiceError("");
    setInvoiceLoadingId(payment._id);
    try {
      const response = await API.get(`/payments/${payment._id}/invoice`, {
        responseType: "blob",
      });
      const invoiceUrl = URL.createObjectURL(response.data);
      invoiceWindow.location.href = invoiceUrl;
      window.setTimeout(() => URL.revokeObjectURL(invoiceUrl), 60_000);
    } catch (error) {
      invoiceWindow.close();
      let message = error.response?.data?.message;
      if (error.response?.data instanceof Blob) {
        try {
          const payload = JSON.parse(await error.response.data.text());
          message = payload.message;
        } catch {
          message = "";
        }
      }
      setInvoiceError(
        message || "Unable to open this receipt."
      );
    } finally {
      setInvoiceLoadingId("");
    }
  };

  const total = payments.reduce(
    (sum, p) => sum + (p.status === "Voided" ? 0 : Number(p.amount)),
    0
  );

  const received = payments
    .filter((p) => p.status === "Paid")
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const pending = payments
    .filter((p) => p.status === "Pending")
    .reduce((sum, p) => sum + Number(p.amount), 0);

  const filteredPayments = payments.filter((p) => {
    const matchesSearch =
      p.client?.toLowerCase().includes(search.toLowerCase()) ||
      p.campaign?.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" || p.status === filter;

    return matchesSearch && matchesFilter;
  });

  // ADD PAYMENT
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await API.post("/payments", {
        ...form,
        amount: Number(form.amount),
      });

      alert("Payment added successfully!");

      setForm({
        clientId: "",
        campaignId: "",
        amount: "",
        date: "",
        method: "UPI",
        status: "Pending",
        transactionReference: "",
      });

      setShowModal(false);
      fetchData();
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Payment add nahi ho paya."
      );
    }
  };

  // MARK PAYMENT AS PAID
  const markAsPaid = async (id) => {
    const transactionReference = window.prompt(
      "Enter the bank/UPI/cash transaction reference:"
    );
    if (!transactionReference?.trim()) return;
    try {
      await API.put(`/payments/${id}`, {
        status: "Paid",
        transactionReference: transactionReference.trim(),
      });

      fetchData();
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Payment status update nahi hua."
      );
    }
  };

  // DELETE PAYMENT
  const voidPayment = async (id) => {
    const reason = window.prompt("Enter the reason for voiding this payment:");
    if (!reason?.trim()) return;
    try {
      await API.put(`/payments/${id}`, {
        status: "Voided",
        reason: reason.trim(),
      });
      await fetchData();
    } catch (error) {
      alert(error.response?.data?.message || "Payment could not be voided.");
    }
  };

  return (
    <div className="payments-page">
      <div className="payments-heading">
        <div>
          <span className="payments-tag">FINANCE MANAGEMENT</span>
          <h1>Payments</h1>
          <p>Manage client payments and transaction history.</p>
        </div>
        {invoiceError && <p role="alert">{invoiceError}</p>}

        <button
          className="payment-add-btn"
          onClick={() => setShowModal(true)}
        >
          <Plus size={18} /> Add Payment
        </button>
      </div>

      <div className="payment-stats">
        <div className="payment-stat-card">
          <div className="payment-stat-icon purple">
            <Wallet size={22} />
          </div>
          <p>Total Payments</p>
          <h2>{formatAmount(total)}</h2>
          <span>All transactions</span>
        </div>

        <div className="payment-stat-card">
          <div className="payment-stat-icon green">
            <CheckCircle size={22} />
          </div>
          <p>Received Amount</p>
          <h2>{formatAmount(received)}</h2>
          <span>Successfully received</span>
        </div>

        <div className="payment-stat-card">
          <div className="payment-stat-icon orange">
            <Clock size={22} />
          </div>
          <p>Pending Amount</p>
          <h2>{formatAmount(pending)}</h2>
          <span>Awaiting payment</span>
        </div>

        <div className="payment-stat-card">
          <div className="payment-stat-icon blue">
            <Receipt size={22} />
          </div>
          <p>Total Records</p>
          <h2>{payments.length}</h2>
          <span>Payment entries</span>
        </div>
      </div>

      {pendingAlerts.length > 0 && (
        <div
          style={{
            background: "#fffbeb",
            border: "1px solid #fde68a",
            borderRadius: 12,
            padding: "14px 18px",
            marginBottom: 18,
            display: "flex",
            gap: 12,
            alignItems: "flex-start",
          }}
        >
          <AlertTriangle size={20} color="#b45309" style={{ flexShrink: 0, marginTop: 2 }} />
          <div style={{ fontSize: 13 }}>
            <strong style={{ color: "#92400e", display: "block", marginBottom: 4 }}>
              Pending Payment Alerts ({pendingAlerts.length} invoice{pendingAlerts.length === 1 ? "" : "s"} due)
            </strong>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 14px", color: "#78350f" }}>
              {pendingAlerts.slice(0, 5).map((a) => (
                <span key={a.invoiceId}>
                  <b>{a.invoiceNumber}</b> ({a.clientName} · {a.campaignName}): {formatAmount(a.balanceDue)} [{a.status}]
                </span>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="payment-table-card" style={{ marginBottom: 20 }}>
        <div className="payment-table-heading" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div>
            <h2>Automated Campaign Invoices</h2>
            <p>Auto-generated tax invoices with downloadable PDFs and live balance tracking</p>
          </div>
          <button
            type="button"
            className="ev-btn ev-btn-dark"
            onClick={syncAllInvoices}
            disabled={syncingInvoices}
          >
            <RefreshCw size={15} /> {syncingInvoices ? "Syncing…" : "Sync Invoices"}
          </button>
        </div>
        <div className="payment-table-wrapper">
          <table className="payment-table">
            <thead>
              <tr>
                <th>Invoice #</th>
                <th>Client</th>
                <th>Campaign</th>
                <th>Subtotal + GST</th>
                <th>Total</th>
                <th>Paid</th>
                <th>Balance Due</th>
                <th>Status</th>
                <th>PDF</th>
              </tr>
            </thead>
            <tbody>
              {invoices.length === 0 && (
                <tr><td colSpan="9" className="payment-empty">No invoices yet.</td></tr>
              )}
              {invoices.map((inv) => (
                <tr key={inv._id}>
                  <td><strong>{inv.invoiceNumber}</strong></td>
                  <td>{inv.clientName}</td>
                  <td>{inv.campaignName}</td>
                  <td>{formatAmount(inv.subtotal)} + {inv.taxRate}%</td>
                  <td><strong>{formatAmount(inv.totalAmount)}</strong></td>
                  <td style={{ color: "#15803d", fontWeight: 600 }}>{formatAmount(inv.amountPaid)}</td>
                  <td style={{ color: inv.balanceDue > 0 ? "#b91c1c" : "#15803d", fontWeight: 700 }}>
                    {formatAmount(inv.balanceDue)}
                  </td>
                  <td>
                    <span className={`payment-status ${inv.status === "Paid" ? "paid" : inv.status === "Voided" ? "voided" : "pending"}`}>
                      {inv.status}
                    </span>
                  </td>
                  <td style={{ display: "flex", gap: 6 }}>
                    <button
                      type="button"
                      className="mark-paid-btn"
                      onClick={() => downloadPdf(`/billing/invoices/${inv._id}/pdf`, `${inv.invoiceNumber}.pdf`, inv._id)}
                      disabled={Boolean(invoiceLoadingId)}
                      title="Download PDF Invoice"
                    >
                      <Download size={15} />
                    </button>
                    {inv.balanceDue > 0 && (
                      <a
                        className="ev-btn ev-btn-sm ev-btn-success"
                        title="Send WhatsApp Payment Reminder"
                        href={`https://wa.me/?text=${encodeURIComponent(
                          `Hello ${inv.clientName}, reminder from eVijay Ads: Invoice ${inv.invoiceNumber} for campaign "${inv.campaignName}" has a balance due of ₹${Number(inv.balanceDue).toLocaleString("en-IN")}. Please complete payment via your Client Billing portal.`
                        )}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        WA
                      </a>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="payment-table-card">
        <div className="payment-table-heading">
          <div>
            <h2>Payment History</h2>
            <p>Track all client transactions</p>
          </div>
        </div>

        <div className="payment-toolbar">
          <div className="payment-search">
            <Search size={18} />
            <input
              type="text"
              placeholder="Search client or campaign..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="All">All Payments</option>
            <option value="Paid">Paid</option>
            <option value="Pending">Pending</option>
            <option value="Voided">Voided</option>
          </select>
        </div>

        <div className="payment-table-wrapper">
          <table className="payment-table">
            <thead>
              <tr>
                <th>Client</th>
                <th>Campaign</th>
                <th>Amount</th>
                <th>Date</th>
                <th>Method</th>
                <th>Status</th>
                <th>Reference / Reason</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="payment-empty">
                    Loading payments...
                  </td>
                </tr>
              ) : (
                <>
                  {filteredPayments.map((payment) => (
                    <tr key={payment._id}>
                      <td>
                        <strong>{payment.client}</strong>
                      </td>

                      <td>{payment.campaign}</td>

                      <td className="payment-amount">
                        {formatAmount(payment.amount)}
                      </td>

                      <td>
                        {new Date(payment.date).toLocaleDateString("en-IN")}
                      </td>

                      <td>{payment.method}</td>

                      <td>
                        <span
                          className={`payment-status ${
                            payment.status === "Paid"
                              ? "paid"
                              : payment.status === "Voided"
                                ? "voided"
                                : "pending"
                          }`}
                        >
                          {payment.status}
                        </span>
                      </td>

                      <td>
                        {payment.status === "Voided"
                          ? payment.voidReason
                          : payment.transactionReference || "—"}
                      </td>

                      <td>
                        <div className="payment-actions">
                          {payment.status === "Pending" && (
                            <button
                              className="mark-paid-btn"
                              onClick={() => markAsPaid(payment._id)}
                              title="Mark as paid"
                            >
                              <CheckCircle size={16} />
                            </button>
                          )}

                          <button
                            type="button"
                            className="mark-paid-btn"
                            onClick={() => openInvoice(payment)}
                            disabled={Boolean(invoiceLoadingId)}
                            title="Print receipt"
                          >
                            {invoiceLoadingId === payment._id
                              ? "..."
                              : <Receipt size={16} />}
                          </button>

                          <button
                            type="button"
                            className="mark-paid-btn"
                            onClick={() => downloadPdf(`/payments/${payment._id}/pdf`, `receipt-${String(payment._id).slice(-8).toUpperCase()}.pdf`, `pdf-${payment._id}`)}
                            disabled={Boolean(invoiceLoadingId)}
                            title="Download Receipt PDF"
                          >
                            <Download size={16} />
                          </button>

                          {payment.status === "Pending" && (
                            <button
                              className="payment-delete-btn"
                              onClick={() => voidPayment(payment._id)}
                              title="Void with reason"
                            >
                              <Ban size={16} />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}

                  {filteredPayments.length === 0 && (
                    <tr>
                      <td colSpan="8" className="payment-empty">
                        No payments found.
                      </td>
                    </tr>
                  )}
                </>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="payment-modal-overlay">
          <div className="payment-modal">
            <div className="payment-modal-heading">
              <div>
                <h2>Add New Payment</h2>
                <p>Enter the payment details below.</p>
              </div>

              <button onClick={() => setShowModal(false)}>
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>
              <label>Client Name</label>
              <select
                required
                value={form.clientId}
                onChange={(event) =>
                  setForm({
                    ...form,
                    clientId: event.target.value,
                    campaignId: "",
                  })
                }
              >
                <option value="">Select Client</option>

                {clients.map((client) => {
                  const clientName =
                    client.companyName || client.name;

                  return (
                    <option key={client._id} value={client._id}>
                      {clientName}
                    </option>
                  );
                })}
              </select>

              <label>Campaign Name</label>
              <select
                required
                value={form.campaignId}
                onChange={(e) =>
                  setForm({ ...form, campaignId: e.target.value })
                }
              >
                <option value="">Select Campaign</option>

                {campaigns
                  .filter((campaign) => campaign.clientId === form.clientId)
                  .map((campaign) => (
                    <option key={campaign._id} value={campaign._id}>
                      {campaign.campaignName || campaign.name}
                    </option>
                  ))}
              </select>

              <label>Amount (₹)</label>
              <input
                required
                type="number"
                min="1"
                placeholder="Enter amount"
                value={form.amount}
                onChange={(e) =>
                  setForm({ ...form, amount: e.target.value })
                }
              />

              <label>Payment Date</label>
              <input
                required
                type="date"
                value={form.date}
                onChange={(e) =>
                  setForm({ ...form, date: e.target.value })
                }
              />

              <label>Payment Method</label>
              <select
                value={form.method}
                onChange={(e) =>
                  setForm({ ...form, method: e.target.value })
                }
              >
                <option value="UPI">UPI</option>
                <option value="Bank Transfer">Bank Transfer</option>
                <option value="Cash">Cash</option>
                <option value="Card">Card</option>
              </select>

              <label>Payment Status</label>
              <select
                className={`status-control ${form.status.toLowerCase()}`}
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value })
                }
              >
                <option value="Pending">Pending</option>
                <option value="Paid">Paid</option>
              </select>

              <label>Transaction Reference</label>
              <input
                maxLength="120"
                value={form.transactionReference}
                onChange={(e) =>
                  setForm({ ...form, transactionReference: e.target.value })
                }
              />
              <div className="payment-modal-actions">
                <button
                  type="button"
                  className="payment-cancel-btn"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="payment-submit-btn"
                >
                  <CreditCard size={17} /> Save Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Payments;
