import { useEffect, useState } from "react";
import API from "../../services/api";

const money = (value) => `₹${Number(value || 0).toLocaleString("en-IN")}`;
const today = () => new Date().toISOString().slice(0, 10);

// Settle all pending earnings of one partner with ONE transfer reference,
// then reconcile the batch against the bank/UPI statement.
function PayoutBatches({ earnings, onChanged }) {
  const [batches, setBatches] = useState([]);
  const [selected, setSelected] = useState(null);
  const [form, setForm] = useState({ paidAt: today(), method: "UPI", transactionReference: "" });
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const loadBatches = () =>
    API.get("/earnings/payout-batches")
      .then((res) => setBatches(res.data.batches || []))
      .catch(() => setBatches([]));

  useEffect(() => {
    loadBatches();
  }, []);

  const pendingByPartner = Object.values(
    earnings
      .filter((item) => item.status === "Pending" && Number(item.amount) > 0)
      .reduce((groups, item) => {
        const key = String(item.partnerId || item.partner);
        groups[key] ||= { key, partnerId: item.partnerId, partner: item.partner, amount: 0, rows: 0 };
        groups[key].amount += Number(item.amount);
        groups[key].rows += 1;
        return groups;
      }, {})
  );

  const run = async (action, success) => {
    setBusy(true);
    setMessage("");
    try {
      await action();
      setMessage(success);
      await Promise.all([loadBatches(), onChanged()]);
    } catch (error) {
      setMessage(error.response?.data?.message || "Action failed");
    } finally {
      setBusy(false);
    }
  };

  const settle = (event) => {
    event.preventDefault();
    run(async () => {
      await API.post("/earnings/payout-batch", { partnerId: selected.partnerId, ...form });
      setSelected(null);
      setForm({ paidAt: today(), method: "UPI", transactionReference: "" });
    }, "Payout batch recorded and partner notified");
  };

  return (
    <div className="earnings-table-card" style={{ marginBottom: 20 }}>
      <div className="earnings-table-header" style={{ flexWrap: "wrap", gap: 10 }}>
        <div>
          <h3>Payout Batches</h3>
          <p>Pay a partner once for all pending days, then reconcile with your bank statement.</p>
        </div>
        <button
          type="button"
          className="add-earning-btn"
          disabled={busy}
          onClick={() => run(() => API.post("/earnings/accrue-all"), "Earnings recalculated for all assignments")}
        >
          Recalculate all earnings
        </button>
      </div>

      {message && <p style={{ margin: "8px 0", fontWeight: 600 }}>{message}</p>}

      <div style={{ overflowX: "auto" }}>
        <table className="earning-table">
          <thead>
            <tr><th>Partner</th><th>Pending rows</th><th>Pending amount</th><th>Action</th></tr>
          </thead>
          <tbody>
            {pendingByPartner.length === 0 && (
              <tr><td colSpan="4">No pending partner earnings.</td></tr>
            )}
            {pendingByPartner.map((row) => (
              <tr key={row.key}>
                <td>{row.partner}</td>
                <td>{row.rows}</td>
                <td>{money(row.amount)}</td>
                <td>
                  <button
                    type="button"
                    className="ev-btn ev-btn-sm ev-btn-primary"
                    disabled={!row.partnerId || busy}
                    onClick={() => setSelected(row)}
                  >
                    Pay all
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {selected && (
        <form onSubmit={settle} style={{ display: "grid", gap: 8, maxWidth: 420, margin: "14px 0" }}>
          <strong>Pay {selected.partner}: {money(selected.amount)}</strong>
          <input type="date" max={today()} value={form.paidAt} required
            onChange={(e) => setForm({ ...form, paidAt: e.target.value })} />
          <select value={form.method} onChange={(e) => setForm({ ...form, method: e.target.value })}>
            {["UPI", "Bank Transfer", "Cash", "Other"].map((m) => <option key={m}>{m}</option>)}
          </select>
          <input placeholder="Transaction reference (UTR / UPI ref)" maxLength={120} required
            value={form.transactionReference}
            onChange={(e) => setForm({ ...form, transactionReference: e.target.value })} />
          <div style={{ display: "flex", gap: 8 }}>
            <button type="submit" disabled={busy}>Record payout</button>
            <button type="button" onClick={() => setSelected(null)}>Cancel</button>
          </div>
        </form>
      )}

      <h4 style={{ margin: "18px 0 8px" }}>Recent batches</h4>
      <div style={{ overflowX: "auto" }}>
        <table className="earning-table">
          <thead>
            <tr><th>Batch</th><th>Partner</th><th>Amount</th><th>Method / Ref</th><th>Date</th><th>Bank check</th></tr>
          </thead>
          <tbody>
            {batches.length === 0 && <tr><td colSpan="6">No batches yet.</td></tr>}
            {batches.map((batch) => (
              <tr key={batch._id}>
                <td>{batch.batchNo}</td>
                <td>{batch.partnerName}</td>
                <td>{money(batch.totalAmount)}</td>
                <td>{batch.method} · {batch.transactionReference}</td>
                <td>{new Date(batch.paidAt).toLocaleDateString("en-IN")}</td>
                <td>
                  {batch.reconciled ? (
                    <span className="status-badge paid">Reconciled</span>
                  ) : (
                    <button
                      type="button"
                      className="ev-btn ev-btn-sm ev-btn-soft-success"
                      disabled={busy}
                      onClick={() => run(() => API.put(`/earnings/payout-batches/${batch._id}/reconcile`), "Batch marked as reconciled")}
                    >
                      Mark reconciled
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default PayoutBatches;
