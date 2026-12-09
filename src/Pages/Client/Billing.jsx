import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, CreditCard, Download, ShieldCheck, X } from "lucide-react";
import API from "../../services/api";

const formatDate = (value) => {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString("en-IN");
};

const getErrorMessage = async (error) => {
  const responseData = error.response?.data;
  if (responseData instanceof Blob) {
    try {
      const payload = JSON.parse(await responseData.text());
      if (payload.message) return payload.message;
    } catch {
      return "Unable to open this file. Please try again.";
    }
  }
  return responseData?.message || error.message || "Request failed.";
};

const loadRazorpayScript = () =>
  new Promise((resolve) => {
    if (window.Razorpay) {
      resolve(true);
      return;
    }
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });

function Billing() {
  const [data, setData] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [pendingAlerts, setPendingAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [receiptLoadingId, setReceiptLoadingId] = useState("");
  const [payingInvoice, setPayingInvoice] = useState(null);
  const [payAmount, setPayAmount] = useState("");
  const [demoOrder, setDemoOrder] = useState(null);
  const [demoMethod, setDemoMethod] = useState("UPI");
  const [payBusy, setPayBusy] = useState(false);

  const user = JSON.parse(localStorage.getItem("user") || "{}");
  const canPay = user.clientRole !== "viewer";

  const fetchBilling = useCallback(async () => {
    try {
      setLoading(true);
      const [billingRes, invoiceRes] = await Promise.all([
        API.get("/clients/billing"),
        API.get("/billing/invoices").catch(() => ({ data: { invoices: [], pendingAlerts: [] } })),
      ]);
      setData(billingRes.data);
      setInvoices(invoiceRes.data?.invoices || []);
      setPendingAlerts(invoiceRes.data?.pendingAlerts || []);
      setError("");
    } catch (requestError) {
      setError(requestError.response?.data?.message || "Unable to load billing history.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(fetchBilling);
  }, [fetchBilling]);

  const downloadBlob = async (endpoint, filename, loadingKey) => {
    setError("");
    setReceiptLoadingId(loadingKey);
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
    } catch (requestError) {
      setError(await getErrorMessage(requestError));
    } finally {
      setReceiptLoadingId("");
    }
  };

  const viewReceipt = async (payment) => {
    const receiptWindow = window.open("", "_blank");
    if (!receiptWindow) {
      setError("Allow pop-ups in your browser to view the payment receipt.");
      return;
    }

    receiptWindow.document.title = "Payment receipt";
    receiptWindow.document.body.textContent = "Loading payment receipt…";
    setError("");
    setReceiptLoadingId(payment._id);
    try {
      const response = await API.get(`/payments/${payment._id}/invoice`, {
        responseType: "blob",
      });
      const receiptUrl = URL.createObjectURL(response.data);
      receiptWindow.location.href = receiptUrl;
      window.setTimeout(() => URL.revokeObjectURL(receiptUrl), 60_000);
    } catch (requestError) {
      receiptWindow.close();
      setError(await getErrorMessage(requestError));
    } finally {
      setReceiptLoadingId("");
    }
  };

  const openPayModal = (invoice) => {
    setPayingInvoice(invoice);
    setPayAmount(String(invoice.balanceDue));
    setError("");
    setNotice("");
  };

  const initiateRazorpayPayment = async (event) => {
    event.preventDefault();
    if (!payingInvoice) return;
    setPayBusy(true);
    setError("");
    try {
      const res = await API.post("/billing/razorpay/order", {
        invoiceId: payingInvoice._id,
        amount: Number(payAmount),
      });
      const order = res.data.order;

      if (order.mode === "demo") {
        setDemoOrder(order);
        setPayingInvoice(null);
        return;
      }

      const loaded = await loadRazorpayScript();
      if (!loaded) {
        setError("Unable to load Razorpay Checkout SDK. Check your internet connection.");
        return;
      }

      const rzp = new window.Razorpay({
        key: order.keyId,
        amount: order.amount,
        currency: order.currency,
        name: "eVijay Ads",
        description: `${order.campaignName} (${order.invoiceNumber})`,
        order_id: order.orderId,
        prefill: {
          name: order.clientName,
          email: order.clientEmail,
        },
        handler: async (response) => {
          try {
            await API.post("/billing/razorpay/verify", {
              invoiceId: order.invoiceId,
              amountInRupees: order.amountInRupees,
              mode: "live",
              ...response,
            });
            setNotice(`Payment of ₹${Number(order.amountInRupees).toLocaleString("en-IN")} successful for ${order.invoiceNumber}!`);
            setPayingInvoice(null);
            await fetchBilling();
          } catch (verifyErr) {
            setError(verifyErr.response?.data?.message || "Payment verification failed");
          }
        },
      });
      rzp.open();
    } catch (err) {
      setError(err.response?.data?.message || "Unable to initiate Razorpay payment");
    } finally {
      setPayBusy(false);
    }
  };

  const confirmDemoPayment = async () => {
    if (!demoOrder) return;
    setPayBusy(true);
    setError("");
    try {
      const sim = await API.post("/billing/razorpay/demo-complete", {
        orderId: demoOrder.orderId,
      });
      await API.post("/billing/razorpay/verify", {
        invoiceId: demoOrder.invoiceId,
        amountInRupees: demoOrder.amountInRupees,
        ...sim.data,
      });
      setNotice(`Test Razorpay payment (${demoMethod}) of ₹${Number(demoOrder.amountInRupees).toLocaleString("en-IN")} verified for ${demoOrder.invoiceNumber}!`);
      setDemoOrder(null);
      await fetchBilling();
    } catch (err) {
      setError(err.response?.data?.message || "Demo payment verification failed");
    } finally {
      setPayBusy(false);
    }
  };

  const payments = data?.payments || [];
  const billingSummary = data?.billingSummary || {};
  const formatMoney = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;

  return (
    <div className="portal-page">
      <h1>Billing &amp; Invoices</h1>
      <p>Automated campaign invoices, Razorpay online payments, and downloadable PDF receipts.</p>
      {error && <div role="alert" style={{ color: "#b42318", background: "#fef2f2", padding: "10px 14px", borderRadius: 10, marginBottom: 16 }}>{error}</div>}
      {notice && <div role="status" style={{ color: "#15803d", background: "#f0fdf4", border: "1px solid #bbf7d0", padding: "10px 14px", borderRadius: 10, marginBottom: 16 }}>{notice}</div>}

      {pendingAlerts.length > 0 && (
        <div
          style={{
            background: "#fffbeb",
            border: "1px solid #fde68a",
            borderRadius: 12,
            padding: "14px 18px",
            marginBottom: 18,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            flexWrap: "wrap",
            gap: 12,
          }}
        >
          <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
            <AlertTriangle size={20} color="#b45309" />
            <div>
              <strong style={{ color: "#92400e", display: "block" }}>
                Pending Payment Alert: {pendingAlerts.length} invoice{pendingAlerts.length > 1 ? "s" : ""} awaiting payment
              </strong>
              <span style={{ fontSize: 13, color: "#78350f" }}>
                Total outstanding balance: {formatMoney(billingSummary.outstandingBalance)}
              </span>
            </div>
          </div>
          {canPay && (
            <button
              type="button"
              onClick={() => openPayModal(invoices.find((i) => i._id === pendingAlerts[0].invoiceId))}
              style={{
                background: "#2563eb",
                color: "#fff",
                border: 0,
                borderRadius: 8,
                padding: "9px 16px",
                fontWeight: 600,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <CreditCard size={16} /> Pay Next Due ({pendingAlerts[0].invoiceNumber})
            </button>
          )}
        </div>
      )}

      <section className="portal-grid" aria-label="Billing summary">
        <article className="portal-card">
          <span>Total contract amount (including tax)</span>
          <h3>{loading ? "…" : formatMoney(billingSummary.totalContractAmount ?? billingSummary.totalBudget)}</h3>
        </article>
        <article className="portal-card">
          <span>Tax included</span>
          <h3>{loading ? "…" : formatMoney(billingSummary.totalTax)}</h3>
        </article>
        <article className="portal-card">
          <span>Payments received</span>
          <h3>{loading ? "…" : formatMoney(billingSummary.receivedAmount)}</h3>
        </article>
        <article className="portal-card">
          <span>Outstanding balance</span>
          <h3 style={{ color: (billingSummary.outstandingBalance || 0) > 0 ? "#b91c1c" : "#15803d" }}>
            {loading ? "…" : formatMoney(billingSummary.outstandingBalance)}
          </h3>
        </article>
      </section>

      <h3 style={{ marginTop: 24 }}>Campaign Invoices</h3>
      <table className="portal-table">
        <thead>
          <tr>
            <th>Invoice #</th>
            <th>Campaign</th>
            <th>Pre-tax + GST</th>
            <th>Total</th>
            <th>Paid</th>
            <th>Balance Due</th>
            <th>Status</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {invoices.map((inv) => (
            <tr key={inv._id}>
              <td><strong>{inv.invoiceNumber}</strong></td>
              <td>{inv.campaignName}</td>
              <td>{formatMoney(inv.subtotal)} + {inv.taxRate}%</td>
              <td><strong>{formatMoney(inv.totalAmount)}</strong></td>
              <td style={{ color: "#15803d" }}>{formatMoney(inv.amountPaid)}</td>
              <td style={{ color: inv.balanceDue > 0 ? "#b91c1c" : "#15803d", fontWeight: 700 }}>
                {formatMoney(inv.balanceDue)}
              </td>
              <td><span className="status-badge">{inv.status}</span></td>
              <td style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="ev-btn ev-btn-sm"
                  onClick={() => downloadBlob(`/billing/invoices/${inv._id}/pdf`, `${inv.invoiceNumber}.pdf`, inv._id)}
                  disabled={Boolean(receiptLoadingId)}
                >
                  <Download size={14} />
                  {receiptLoadingId === inv._id ? "Downloading…" : "PDF"}
                </button>
                {inv.balanceDue > 0 && canPay && (
                  <button
                    type="button"
                    className="ev-btn ev-btn-sm ev-btn-primary"
                    onClick={() => openPayModal(inv)}
                  >
                    <CreditCard size={14} /> Pay Now
                  </button>
                )}
              </td>
            </tr>
          ))}
          {!loading && invoices.length === 0 && (
            <tr><td colSpan="8">No campaign invoices yet.</td></tr>
          )}
        </tbody>
      </table>

      <h3 style={{ marginTop: 28 }}>Payment History</h3>
      <table className="portal-table">
        <thead>
          <tr>
            <th>Campaign</th>
            <th>Amount</th>
            <th>Method</th>
            <th>Reference</th>
            <th>Date</th>
            <th>Status</th>
            <th>Receipt</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((item) => (
            <tr key={item._id}>
              <td>{item.campaign}</td>
              <td>₹{Number(item.amount || 0).toLocaleString("en-IN")}</td>
              <td>{item.method || "—"}</td>
              <td>{item.transactionReference || item.razorpayPaymentId || "—"}</td>
              <td>{formatDate(item.date)}</td>
              <td>{item.status}</td>
              <td style={{ display: "flex", gap: 6 }}>
                <button
                  type="button"
                  className="ev-btn ev-btn-sm ev-btn-soft-primary"
                  onClick={() => viewReceipt(item)}
                  disabled={Boolean(receiptLoadingId)}
                >
                  {receiptLoadingId === item._id ? "Loading…" : "View"}
                </button>
                <button
                  type="button"
                  className="ev-btn ev-btn-sm"
                  onClick={() =>
                    downloadBlob(
                      `/payments/${item._id}/pdf`,
                      `receipt-${String(item._id).slice(-8).toUpperCase()}.pdf`,
                      `pdf-${item._id}`
                    )
                  }
                  disabled={Boolean(receiptLoadingId)}
                >
                  <Download size={13} /> PDF
                </button>
              </td>
            </tr>
          ))}
          {loading && <tr><td colSpan="7">Loading payment history…</td></tr>}
          {!loading && payments.length === 0 && (
            <tr><td colSpan="7">No payment history yet.</td></tr>
          )}
        </tbody>
      </table>

      {payingInvoice && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,.5)", display: "grid", placeItems: "center", zIndex: 100 }} onClick={() => setPayingInvoice(null)}>
          <div style={{ background: "#fff", padding: 24, borderRadius: 14, width: "92%", maxWidth: 420 }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
              <h3 style={{ margin: 0 }}>Pay {payingInvoice.invoiceNumber}</h3>
              <button type="button" onClick={() => setPayingInvoice(null)} style={{ border: 0, background: "transparent", cursor: "pointer" }}><X size={19} /></button>
            </div>
            <p style={{ margin: "0 0 12px", color: "#475569", fontSize: 13 }}>
              Campaign: <strong>{payingInvoice.campaignName}</strong> · Balance Due: <strong>{formatMoney(payingInvoice.balanceDue)}</strong>
            </p>
            <form onSubmit={initiateRazorpayPayment} style={{ display: "grid", gap: 12 }}>
              <label style={{ fontSize: 13, fontWeight: 600 }}>
                Amount to pay (₹)
                <input
                  type="number"
                  min="1"
                  max={payingInvoice.balanceDue}
                  step="0.01"
                  value={payAmount}
                  onChange={(e) => setPayAmount(e.target.value)}
                  required
                  style={{ width: "100%", padding: 9, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4 }}
                />
              </label>
              <button
                type="submit"
                disabled={payBusy}
                style={{ background: "#2563eb", color: "#fff", border: 0, borderRadius: 8, padding: "11px 16px", fontWeight: 600, cursor: "pointer" }}
              >
                {payBusy ? "Creating Razorpay Order…" : "Proceed to Razorpay Checkout"}
              </button>
            </form>
          </div>
        </div>
      )}

      {demoOrder && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(15,23,42,.55)", display: "grid", placeItems: "center", zIndex: 110 }}>
          <div style={{ background: "#fff", padding: 24, borderRadius: 14, width: "92%", maxWidth: 420 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <ShieldCheck size={20} color="#2563eb" />
                <h3 style={{ margin: 0 }}>Razorpay Test Checkout</h3>
              </div>
              <button type="button" onClick={() => setDemoOrder(null)} style={{ border: 0, background: "transparent", cursor: "pointer" }}><X size={19} /></button>
            </div>
            <p style={{ fontSize: 12, color: "#64748b", margin: "0 0 12px" }}>
              Razorpay live keys are not configured in `.env`, so sandbox test simulation is active. Order: <code>{demoOrder.orderId}</code>
            </p>
            <div style={{ background: "#f8fafc", padding: 12, borderRadius: 10, marginBottom: 14, fontSize: 13 }}>
              <div><strong>Invoice:</strong> {demoOrder.invoiceNumber}</div>
              <div><strong>Campaign:</strong> {demoOrder.campaignName}</div>
              <div style={{ fontSize: 18, marginTop: 6 }}><strong>Payable: {formatMoney(demoOrder.amountInRupees)}</strong></div>
            </div>
            <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 12 }}>
              Test Payment Method
              <select
                value={demoMethod}
                onChange={(e) => setDemoMethod(e.target.value)}
                style={{ width: "100%", padding: 9, borderRadius: 8, border: "1px solid #cbd5e1", marginTop: 4 }}
              >
                <option value="UPI">UPI (success@razorpay)</option>
                <option value="Card">Test Visa / RuPay Card</option>
                <option value="Netbanking">Netbanking (HDFC / SBI)</option>
              </select>
            </label>
            <button
              type="button"
              onClick={confirmDemoPayment}
              disabled={payBusy}
              style={{ width: "100%", background: "#16a34a", color: "#fff", border: 0, borderRadius: 8, padding: "11px 16px", fontWeight: 700, cursor: "pointer" }}
            >
              {payBusy ? "Verifying Signature…" : `Simulate Successful Payment (${formatMoney(demoOrder.amountInRupees)})`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default Billing;
