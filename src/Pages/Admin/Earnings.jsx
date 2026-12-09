
import React, { useState, useEffect } from "react";
import {
  Search, Wallet, TrendingUp, Clock, CheckCircle,
  IndianRupee, Ban, Plus, X
} from "lucide-react";

import API from "../../services/api";
import PayoutBatches from "./PayoutBatches";
import "../Admin/Css/Earning.css";

function Earnings() {
  const [earnings, setEarnings] = useState([]);
  const [partners, setPartners] = useState([]);
  const [vehicles, setVehicles] = useState([]);
  const [campaigns, setCampaigns] = useState([]);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [payoutEarning, setPayoutEarning] = useState(null);
  const [payoutForm, setPayoutForm] = useState({
    paidAt: new Date().toISOString().slice(0, 10),
    paymentMethod: "Bank Transfer",
    transactionReference: "",
  });

  const initialForm = {
    partner: "",
    vehicle: "",
    campaign: "",
    activeDays: "",
    dailyRate: "",
  };

  const [form, setForm] = useState(initialForm);

  const fetchEarnings = async () => {
    try {
      const res = await API.get("/earnings");
      setEarnings(res.data.earnings || []);
    } catch (error) {
      alert(error.response?.data?.message || "Earnings load failed");
    } finally {
      setLoading(false);
    }
  };

  const fetchDropdownData = async () => {
    try {
      const [partnerRes, vehicleRes, campaignRes] = await Promise.all([
        API.get("/partners"),
        API.get("/vehicles"),
        API.get("/campaigns"),
      ]);

      setPartners(partnerRes.data.partners || []);
      setVehicles(vehicleRes.data.vehicles || []);
      setCampaigns(campaignRes.data.campaigns || []);
    } catch (error) {
      alert(error.response?.data?.message || "Dropdown data load failed");
    }
  };

  useEffect(() => {
    fetchEarnings();
    fetchDropdownData();
  }, []);

  const openModal = () => {
    setForm(initialForm);
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setForm(initialForm);
  };

  const addEarning = async (e) => {
    e.preventDefault();

    try {
      await API.post("/earnings", {
        ...form,
        activeDays: Number(form.activeDays),
        dailyRate: Number(form.dailyRate),
      });

      alert("Earning added successfully!");
      closeModal();
      await fetchEarnings();
    } catch (error) {
      alert(error.response?.data?.message || "Earning add failed");
    }
  };

  const openPayoutModal = (earning) => {
    setPayoutEarning(earning);
    setPayoutForm({
      paidAt: new Date().toISOString().slice(0, 10),
      paymentMethod: "Bank Transfer",
      transactionReference: "",
    });
  };

  const markAsPaid = async (event) => {
    event.preventDefault();
    try {
      await API.put(`/earnings/${payoutEarning._id}`, {
        ...payoutForm,
        status: "Paid",
      });
      setPayoutEarning(null);
      alert("Payout recorded successfully.");
      await fetchEarnings();
    } catch (error) {
      alert(error.response?.data?.message || "Payout could not be recorded.");
    }
  };

  const voidEarning = async (earning) => {
    const reason = window.prompt("Enter the reason for voiding this earning:");
    if (reason === null || !reason.trim()) return;
    try {
      await API.put(`/earnings/${earning._id}`, {
        status: "Voided",
        reason: reason.trim(),
      });
      await fetchEarnings();
    } catch (error) {
      alert(error.response?.data?.message || "Earning could not be voided.");
    }
  };

  const totalEarnings = earnings.reduce(
    (sum, item) => sum + (item.status === "Voided" ? 0 : Number(item.amount || 0)), 0
  );

  const paidAmount = earnings
    .filter((item) => item.status === "Paid")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const pendingAmount = earnings
    .filter((item) => item.status === "Pending")
    .reduce((sum, item) => sum + Number(item.amount || 0), 0);

  const filteredEarnings = earnings.filter((item) => {
    const text = search.toLowerCase();

    const matchesSearch =
      item.partner?.toLowerCase().includes(text) ||
      item.vehicle?.toLowerCase().includes(text) ||
      item.campaign?.toLowerCase().includes(text);

    const matchesFilter =
      filter === "All" || item.status === filter;

    return matchesSearch && matchesFilter;
  });

  const formatAmount = (amount) =>
    `₹${Number(amount || 0).toLocaleString("en-IN")}`;

  return (
    <div className="earnings-page">

      <div className="earnings-heading">
        <div>
          <span className="earnings-label">FINANCE MANAGEMENT</span>
          <h1>Earnings Management</h1>
          <p>Track partner earnings and manage payments.</p>
        </div>

        <button className="add-earning-btn" onClick={openModal}>
          <Plus size={19} /> Add Earning
        </button>
      </div>

      <div className="earning-stats">

        <div className="earning-stat-card">
          <div className="earning-stat-icon blue"><Wallet /></div>
          <div>
            <p>Total Earnings</p>
            <h2>{formatAmount(totalEarnings)}</h2>
          </div>
        </div>

        <div className="earning-stat-card">
          <div className="earning-stat-icon green"><CheckCircle /></div>
          <div>
            <p>Paid Amount</p>
            <h2>{formatAmount(paidAmount)}</h2>
          </div>
        </div>

        <div className="earning-stat-card">
          <div className="earning-stat-icon orange"><Clock /></div>
          <div>
            <p>Pending Payments</p>
            <h2>{formatAmount(pendingAmount)}</h2>
          </div>
        </div>

        <div className="earning-stat-card">
          <div className="earning-stat-icon purple"><TrendingUp /></div>
          <div>
            <p>Total Records</p>
            <h2>{earnings.length}</h2>
          </div>
        </div>

      </div>

      <PayoutBatches earnings={earnings} onChanged={fetchEarnings} />

      <div className="earnings-table-card">

        <div className="earnings-table-header">
          <div>
            <h3>Partner Earnings</h3>
            <p>Partner-wise earning and payment details.</p>
          </div>

          <div className="earning-controls">
            <div className="earning-search">
              <Search size={18} />
              <input
                placeholder="Search partner..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="All">All Records</option>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
              <option value="Voided">Voided</option>
            </select>
          </div>
        </div>

        <div className="earning-table-wrapper">
          <table className="earning-table">
            <thead>
              <tr>
                <th>PARTNER</th>
                <th>VEHICLE</th>
                <th>CAMPAIGN</th>
                <th>ACTIVE DAYS</th>
                <th>DAILY RATE</th>
                <th>TOTAL EARNING</th>
                <th>STATUS</th>
                <th>PAYOUT / VOID DETAILS</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" className="no-earnings">
                    Loading earnings...
                  </td>
                </tr>
              ) : (
                filteredEarnings.map((item) => (
                  <tr key={item._id}>
                    <td className="earning-partner">{item.partner}</td>
                    <td>{item.vehicle}</td>
                    <td>{item.campaign}</td>
                    <td>{item.activeDays} Days</td>
                    <td>{formatAmount(item.dailyRate)}</td>
                    <td className="earning-amount">
                      {formatAmount(item.amount)}
                    </td>
                    <td>
                      <span className={`earning-status ${item.status.toLowerCase()}`}>
                        {item.status}
                      </span>
                    </td>
                    <td>
                      {item.status === "Paid" ? (
                        <small>
                          {item.paymentMethod} · {item.transactionReference}
                          <br />
                          {item.paidAt ? new Date(item.paidAt).toLocaleDateString("en-IN") : ""}
                        </small>
                      ) : item.status === "Voided" ? (
                        <small>{item.voidReason}</small>
                      ) : "—"}
                      {item.payoutHistory?.length > 0 && (
                        <details style={{ marginTop: 4 }}>
                          <summary style={{ cursor: "pointer", fontSize: 12, color: "#3478df" }}>
                            History ({item.payoutHistory.length})
                          </summary>
                          {item.payoutHistory.map((h, idx) => (
                            <div key={idx} style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>
                              {h.event.toUpperCase()} · {formatAmount(h.amount)} · {h.method || h.reason || "—"} ·{" "}
                              {new Date(h.paidAt || h.recordedAt).toLocaleDateString("en-IN")}
                            </div>
                          ))}
                        </details>
                      )}
                    </td>
                    <td>
                      <div className="earning-actions">
                        {item.status === "Pending" && (
                          <button
                            className="mark-paid-btn"
                            onClick={() => openPayoutModal(item)}
                          >
                            Record Payout
                          </button>
                        )}
                        {item.status === "Pending" && (
                          <button
                            className="delete-earning-btn"
                            onClick={() => voidEarning(item)}
                            title="Void earning with a reason"
                          >
                            <Ban size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}

              {!loading && filteredEarnings.length === 0 && (
                <tr>
                  <td colSpan="9" className="no-earnings">
                    No earning records found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="earning-note">
          <IndianRupee size={17} />
          <span>
            Earning = Eligible Active Days × Daily Partner Rate
          </span>
        </div>

      </div>

      {showModal && (
        <div className="earning-modal-overlay">
          <div className="earning-modal">

            <div className="earning-modal-heading">
              <div>
                <h2>Add Partner Earning</h2>
                <p>Enter partner earning details.</p>
              </div>

              <button type="button" onClick={closeModal}>
                <X />
              </button>
            </div>

            <form onSubmit={addEarning}>

              <label>Partner Name</label>
              <select
                value={form.partner}
                onChange={(e) => setForm({ ...form, partner: e.target.value })}
                required
              >
                <option value="">Select Partner</option>
                {partners.map((item) => (
                  <option key={item._id} value={item.name}>
                    {item.name}
                  </option>
                ))}
              </select>

              <label>Vehicle Number</label>
              <select
                value={form.vehicle}
                onChange={(e) => setForm({ ...form, vehicle: e.target.value })}
                required
              >
                <option value="">Select Vehicle</option>
                {vehicles.map((item) => (
                  <option key={item._id} value={item.vehicleNumber}>
                    {item.vehicleNumber}
                  </option>
                ))}
              </select>

              <label>Campaign Name</label>
              <select
                value={form.campaign}
                onChange={(e) => setForm({ ...form, campaign: e.target.value })}
                required
              >
                <option value="">Select Campaign</option>
                {campaigns.map((item) => (
                  <option key={item._id} value={item.campaignName}>
                    {item.campaignName}
                  </option>
                ))}
              </select>

              <label>Eligible Active Days</label>
              <input
                type="number"
                min="1"
                placeholder="Enter active days"
                value={form.activeDays}
                onChange={(e) => setForm({ ...form, activeDays: e.target.value })}
                required
              />

              <label>Daily Partner Rate (₹)</label>
              <input
                type="number"
                min="1"
                placeholder="Enter daily rate"
                value={form.dailyRate}
                onChange={(e) => setForm({ ...form, dailyRate: e.target.value })}
                required
              />

              {form.activeDays && form.dailyRate && (
                <div className="earning-preview">
                  Estimated Earning:
                  <strong>
                    {formatAmount(
                      Number(form.activeDays) * Number(form.dailyRate)
                    )}
                  </strong>
                </div>
              )}

              <button type="submit" className="save-earning-btn">
                Add Earning
              </button>

            </form>
          </div>
        </div>
      )}

      {payoutEarning && (
        <div className="earning-modal-overlay">
          <div className="earning-modal">
            <div className="earning-modal-heading">
              <div>
                <h2>Record Partner Payout</h2>
                <p>
                  {payoutEarning.partner} · {formatAmount(payoutEarning.amount)}
                </p>
              </div>
              <button type="button" onClick={() => setPayoutEarning(null)}>
                <X />
              </button>
            </div>
            <form onSubmit={markAsPaid}>
              <label>Payment date</label>
              <input
                type="date"
                max={new Date().toISOString().slice(0, 10)}
                value={payoutForm.paidAt}
                onChange={(e) =>
                  setPayoutForm({ ...payoutForm, paidAt: e.target.value })
                }
                required
              />
              <label>Payment method</label>
              <select
                value={payoutForm.paymentMethod}
                onChange={(e) =>
                  setPayoutForm({
                    ...payoutForm,
                    paymentMethod: e.target.value,
                  })
                }
              >
                <option>Bank Transfer</option>
                <option>UPI</option>
                <option>Cash</option>
                <option>Other</option>
              </select>
              <label>Transaction reference</label>
              <input
                maxLength="120"
                value={payoutForm.transactionReference}
                onChange={(e) =>
                  setPayoutForm({
                    ...payoutForm,
                    transactionReference: e.target.value,
                  })
                }
                required
              />
              <button type="submit" className="save-earning-btn">
                Save Payout
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Earnings;
