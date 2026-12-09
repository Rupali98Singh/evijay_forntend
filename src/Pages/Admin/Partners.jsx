
import { useState, useEffect } from "react";
import {
  Search, Plus, Users, CarFront, ShieldCheck,
  Phone, MapPin, Trash2, X, Wallet, Activity, Pencil, History
} from "lucide-react";

import API from "../../services/api";
import AuthenticatedImage from "../../Components/AuthenticatedImage";
import "../Admin/Css/Partners.css";

const initialForm = {
  name: "",
  email: "",
  password: "",
  phone: "",
  vehicle: "",
  city: "",
  operatingZone: "",
  bankAccountName: "",
  bankAccountNumber: "",
  ifscCode: "",
  upiId: "",
};

function Partners() {
  const [userRole] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null")?.role || "";
    } catch {
      return "";
    }
  });
  const canDeletePartners = ["admin", "super_admin"].includes(userRole);
  const [partners, setPartners] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [driverPhotoFile, setDriverPhotoFile] = useState(null);
  const [identityDocumentFiles, setIdentityDocumentFiles] = useState([]);
  const [savedIdentityDocuments, setSavedIdentityDocuments] = useState([]);
  const [historyData, setHistoryData] = useState(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyTab, setHistoryTab] = useState("assignments");

  const openHistoryModal = async (partner) => {
    setHistoryLoading(true);
    setHistoryTab("assignments");
    setHistoryData({ partner });
    try {
      const response = await API.get(`/partners/${partner._id}/history`);
      setHistoryData(response.data);
    } catch (err) {
      alert(err.response?.data?.message || "Unable to load partner history");
      setHistoryData(null);
    } finally {
      setHistoryLoading(false);
    }
  };

  const fetchPartners = async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/partners");
      setPartners(response.data.partners || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load partners");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPartners();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setForm(initialForm);
    setDriverPhotoFile(null);
    setIdentityDocumentFiles([]);
    setSavedIdentityDocuments([]);
    setShowModal(true);
  };

  const openEditModal = (partner) => {
    setEditingId(partner._id);

    setForm({
      name: partner.name || "",
      email: partner.email || "",
      password: "",
      phone: partner.phone || "",
      vehicle: partner.vehicle || "",
      city: partner.city || "",
      operatingZone: partner.operatingZone || "",
      bankAccountName: partner.bankAccountName || "",
      bankAccountNumber: partner.bankAccountNumber || "",
      ifscCode: partner.ifscCode || "",
      upiId: partner.upiId || "",
    });

    setShowModal(true);
    setDriverPhotoFile(null);
    setIdentityDocumentFiles([]);
    setSavedIdentityDocuments(partner.identityDocuments || []);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm(initialForm);
    setDriverPhotoFile(null);
    setIdentityDocumentFiles([]);
    setSavedIdentityDocuments([]);
  };

  const handleSavePartner = async (e) => {
    e.preventDefault();

    let savedPartnerId = editingId;
    try {
      setSaving(true);

      let response;
      if (editingId) {
        response = await API.put(`/partners/${editingId}`, {
          name: form.name,
          phone: form.phone,
          vehicle: form.vehicle,
          city: form.city,
          operatingZone: form.operatingZone,
          bankAccountName: form.bankAccountName,
          bankAccountNumber: form.bankAccountNumber,
          ifscCode: form.ifscCode,
          upiId: form.upiId,
        });

      } else {
        response = await API.post("/partners", form);
      }
      savedPartnerId = response.data.partner?._id || savedPartnerId;
      if ((identityDocumentFiles.length || driverPhotoFile) && !savedPartnerId) {
        throw new Error("Partner was saved but the attachment target could not be identified.");
      }

      for (const file of identityDocumentFiles) {
        const fileData = new FormData();
        fileData.append("file", file);
        fileData.append("category", "identity_document");
        fileData.append("partnerId", savedPartnerId);
        await API.post("/files/upload", fileData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      if (driverPhotoFile) {
        const fileData = new FormData();
        fileData.append("file", driverPhotoFile);
        fileData.append("category", "driver_photo");
        fileData.append("partnerId", savedPartnerId);
        await API.post("/files/upload", fileData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      closeModal();
      await fetchPartners();
      alert(editingId ? "Partner updated successfully!" : "Partner and login account created successfully!");
    } catch (err) {
      const message = err.response?.data?.message || "Unable to save partner";
      if (savedPartnerId) {
        closeModal();
        await fetchPartners();
        alert(`Partner saved, but one or more files could not be uploaded: ${message}`);
      } else {
        alert(message);
      }
    } finally {
      setSaving(false);
    }
  };

  const openIdentityDocument = async (document) => {
    const documentWindow = window.open("", "_blank");
    if (!documentWindow) {
      alert("Allow pop-ups in your browser to view this document.");
      return;
    }
    documentWindow.document.body.textContent = "Loading document...";
    try {
      const response = await API.get(`/files/${document.storedName}`, {
        responseType: "blob",
      });
      const url = URL.createObjectURL(response.data);
      documentWindow.location.href = url;
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (err) {
      documentWindow.close();
      alert(err.response?.data?.message || "Unable to open identity document");
    }
  };

  // CHANGE PARTNER STATUS
  const handleStatusChange = async (partner, newStatus) => {
    if (partner.status === newStatus) return;
    let statusReason = "";
    if (newStatus === "Suspended") {
      const enteredReason = window.prompt("Enter the suspension reason:");
      if (enteredReason === null) return;
      statusReason = enteredReason.trim();
      if (!statusReason) {
        alert("A suspension reason is required.");
        return;
      }
    }

    try {
      setUpdatingStatusId(partner._id);

      const response = await API.put(`/partners/${partner._id}`, {
        status: newStatus,
        statusReason,
      });

      setPartners((prev) =>
        prev.map((item) =>
          item._id === partner._id
            ? { ...item, ...response.data.partner }
            : item
        )
      );

      alert(`Partner status changed to ${newStatus}`);
    } catch (err) {
      alert(err.response?.data?.message || "Unable to update partner status");
    } finally {
      setUpdatingStatusId(null);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this partner?")) {
      return;
    }

    try {
      await API.delete(`/partners/${id}`);
      setPartners((prev) => prev.filter((partner) => partner._id !== id));
      alert("Partner deleted successfully!");
    } catch (err) {
      alert(err.response?.data?.message || "Unable to delete partner");
    }
  };

  const filteredPartners = partners.filter((partner) => {
    const matchesSearch =
      `${partner.name} ${partner.email || ""} ${partner.phone} ${partner.vehicle} ${partner.city}`
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" || (partner.status || "Pending") === filter;

    return matchesSearch && matchesFilter;
  });

  const activeCount = partners.filter(
    (p) => p.status === "Active"
  ).length;

  const pendingCount = partners.filter(
    (p) => !p.status || p.status === "Pending"
  ).length;

  const totalEarnings = partners.reduce(
    (sum, p) => sum + (Number(p.earnings) || 0),
    0
  );

  return (
    <div className="partners-page">
      <div className="partners-heading">
        <div>
          <span className="partners-eyebrow">NETWORK MANAGEMENT</span>
          <h1>Partners Management</h1>
          <p>Manage your E-Rickshaw partners and vehicle details.</p>
        </div>

        <button className="add-partner-btn" onClick={openAddModal}>
          <Plus size={19} /> Add New Partner
        </button>
      </div>

      <div className="partners-stats">
        <div className="partner-stat-card">
          <div className="partner-stat-icon blue">
            <Users size={22} />
          </div>
          <div>
            <span>Total Partners</span>
            <h2>{loading ? "..." : partners.length}</h2>
          </div>
        </div>

        <div className="partner-stat-card">
          <div className="partner-stat-icon green">
            <ShieldCheck size={22} />
          </div>
          <div>
            <span>Active Partners</span>
            <h2>{loading ? "..." : activeCount}</h2>
          </div>
        </div>

        <div className="partner-stat-card">
          <div className="partner-stat-icon orange">
            <Activity size={22} />
          </div>
          <div>
            <span>Pending Verification</span>
            <h2>{loading ? "..." : pendingCount}</h2>
          </div>
        </div>

        <div className="partner-stat-card">
          <div className="partner-stat-icon purple">
            <Wallet size={22} />
          </div>
          <div>
            <span>Total Earnings</span>
            <h2>₹{totalEarnings.toLocaleString("en-IN")}</h2>
          </div>
        </div>
      </div>

      <div className="partners-panel">
        <div className="partners-toolbar">
          <div>
            <h3>All Partners</h3>
            <p>View and manage registered E-Rickshaw partners.</p>
          </div>

          <div className="partner-filters">
            <div className="partner-search">
              <Search size={18} />
              <input
                placeholder="Search partners..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="All">All Status</option>
              <option value="Active">Active</option>
              <option value="Pending">Pending</option>
              <option value="Suspended">Suspended</option>
            </select>
          </div>
        </div>

        <div className="partners-table-wrap">
          <table className="partners-table">
            <thead>
              <tr>
                <th>PARTNER</th>
                <th>EMAIL</th>
                <th>CONTACT</th>
                <th>VEHICLE NUMBER</th>
                <th>GPS STATUS</th>
                <th>EARNINGS</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="8" className="partner-empty">
                    Loading partners...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="8" className="partner-empty">
                    {error}
                  </td>
                </tr>
              ) : filteredPartners.map((partner) => (
                <tr key={partner._id}>
                  <td>
                    <div className="partner-name-cell">
                      <div className="partner-avatar">
                        {partner.profileImage ? (
                          <AuthenticatedImage src={partner.profileImage} alt={`${partner.name} photo`} />
                        ) : (
                          partner.name?.charAt(0).toUpperCase()
                        )}
                      </div>
                      <div>
                        <strong>{partner.name}</strong>
                        <span>
                          <MapPin size={12} /> {partner.city}
                          {partner.partnerId ? ` · ${partner.partnerId}` : ""}
                        </span>
                        {partner.activeCampaign && (
                          <small style={{ display: "block", color: "#15803d", fontWeight: 600 }}>
                            Running: {partner.activeCampaign}
                          </small>
                        )}
                      </div>
                    </div>
                  </td>

                  <td>{partner.email || "Not linked"}</td>

                  <td>
                    <span className="partner-contact">
                      <Phone size={14} /> {partner.phone}
                    </span>
                  </td>

                  <td>
                    <span className="vehicle-number">
                      <CarFront size={15} /> {partner.vehicle}
                    </span>
                  </td>

                  <td>
                    <span className={`gps-status ${(partner.gpsStatus || partner.gps || "Offline").toLowerCase()}`}>
                      <span></span>
                      {partner.gpsStatus || partner.gps || "Offline"}
                    </span>
                  </td>

                  <td className="partner-earning">
                    <div>₹{(partner.earnings || 0).toLocaleString("en-IN")}</div>
                    {(partner.paidAmount > 0 || partner.pendingAmount > 0) && (
                      <small style={{ display: "block", color: "#64748b", fontSize: 11 }}>
                        Paid ₹{(partner.paidAmount || 0).toLocaleString("en-IN")} · Pend ₹{(partner.pendingAmount || 0).toLocaleString("en-IN")}
                      </small>
                    )}
                  </td>

                  <td>
                    <select
                      className={`partner-status-select status-control ${(partner.status || "Pending").toLowerCase()}`}
                      value={partner.status || "Pending"}
                      disabled={updatingStatusId === partner._id}
                      onChange={(e) =>
                        handleStatusChange(partner, e.target.value)
                      }
                      title={partner.statusReason || ""}
                    >
                      <option value="Pending">Pending</option>
                      <option value="Active">Active</option>
                      <option value="Suspended">Suspended</option>
                    </select>
                  </td>

                  <td>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        type="button"
                        className="history-partner-btn"
                        title="View Partner History (Ads, Earnings, Payouts, Support, GPS)"
                        onClick={() => openHistoryModal(partner)}
                      >
                        <History size={16} />
                      </button>

                      <button
                        type="button"
                        className="edit-partner-btn"
                        title="Edit partner"
                        onClick={() => openEditModal(partner)}
                      >
                        <Pencil size={16} />
                      </button>

                      {canDeletePartners && (
                        <button
                          className="delete-partner-btn"
                          title="Delete partner"
                          onClick={() => handleDelete(partner._id)}
                        >
                          <Trash2 size={16} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}

              {!loading && !error && filteredPartners.length === 0 && (
                <tr>
                  <td colSpan="8" className="partner-empty">
                    No partners found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="partners-footer">
          Showing {filteredPartners.length} of {partners.length} partners
        </div>
      </div>

      {showModal && (
        <div
          className="partner-modal-overlay"
          onClick={closeModal}
        >
          <div
            className="partner-modal"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="partner-modal-heading">
              <div>
                <h2>{editingId ? "Edit Partner" : "Add New Partner"}</h2>
                <p>
                  {editingId
                    ? "Update partner information."
                    : "Enter partner details and create login account."}
                </p>
              </div>

              <button type="button" onClick={closeModal}>
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSavePartner}>
              <label>Partner Name</label>
              <input
                required
                placeholder="Enter partner name"
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
              />

              {!editingId && (
                <>
                  <label>Email Address (Login ID)</label>
                  <input
                    required
                    type="email"
                    placeholder="partner@example.com"
                    value={form.email}
                    onChange={(e) =>
                      setForm({ ...form, email: e.target.value })
                    }
                  />

                  <label>Password (Minimum 6 characters)</label>
                  <input
                    required
                    type="password"
                    minLength="6"
                    placeholder="Create login password"
                    value={form.password}
                    onChange={(e) =>
                      setForm({ ...form, password: e.target.value })
                    }
                  />
                </>
              )}

              {editingId && (
                <>
                  <label>Email Address</label>
                  <input value={form.email} disabled readOnly />
                </>
              )}

              <label>Mobile Number</label>
              <input
                required
                type="tel"
                pattern="[0-9]{10}"
                maxLength="10"
                placeholder="10 digit mobile number"
                value={form.phone}
                onChange={(e) =>
                  setForm({ ...form, phone: e.target.value })
                }
              />

              <label>Vehicle Number</label>
              <input
                required
                placeholder="Example: UP78 AB 1234"
                value={form.vehicle}
                onChange={(e) =>
                  setForm({ ...form, vehicle: e.target.value })
                }
              />

              <label>City</label>
              <input
                required
                placeholder="Enter city"
                value={form.city}
                onChange={(e) =>
                  setForm({ ...form, city: e.target.value })
                }
              />

              <label>Driver Photo (Optional)</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setDriverPhotoFile(event.target.files?.[0] || null)}
              />

              {canDeletePartners && (
                <>
                  <label>Identity / Vehicle Documents (Optional)</label>
                  {savedIdentityDocuments.map((document) => (
                    <button
                      type="button"
                      key={document._id}
                      className="partner-document-link"
                      onClick={() => openIdentityDocument(document)}
                    >
                      {document.originalName}
                    </button>
                  ))}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    multiple
                    onChange={(event) => setIdentityDocumentFiles(Array.from(event.target.files || []))}
                  />
                </>
              )}

              <label>Operating Area</label>
              <input
                placeholder="Enter operating area"
                value={form.operatingZone}
                onChange={(e) =>
                  setForm({ ...form, operatingZone: e.target.value })
                }
              />

              <label>Bank Account Holder</label>
              <input
                value={form.bankAccountName}
                onChange={(e) =>
                  setForm({ ...form, bankAccountName: e.target.value })
                }
              />

              <label>Bank Account Number</label>
              <input
                inputMode="numeric"
                value={form.bankAccountNumber}
                onChange={(e) =>
                  setForm({ ...form, bankAccountNumber: e.target.value })
                }
              />

              <label>IFSC Code</label>
              <input
                value={form.ifscCode}
                onChange={(e) =>
                  setForm({ ...form, ifscCode: e.target.value })
                }
              />

              <label>UPI ID</label>
              <input
                value={form.upiId}
                onChange={(e) =>
                  setForm({ ...form, upiId: e.target.value })
                }
              />

              <div className="partner-modal-actions">
                <button
                  type="button"
                  className="partner-cancel"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="partner-save"
                  disabled={saving}
                >
                  {saving
                    ? "Please wait..."
                    : editingId
                      ? "Update Partner"
                      : "Create Partner Account"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {historyData && (
        <div
          className="partner-modal-overlay"
          onClick={() => setHistoryData(null)}
        >
          <div
            className="partner-modal"
            style={{ maxWidth: 880, width: "95%", maxHeight: "90vh", overflowY: "auto" }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="partner-modal-heading">
              <div>
                <h2>
                  {historyData.partner?.name} · {historyData.partner?.vehicle}
                </h2>
                <p>
                  {historyData.partner?.partnerId || "Partner"} · {historyData.partner?.city} · Status: {historyData.partner?.status}
                </p>
              </div>
              <button type="button" onClick={() => setHistoryData(null)}>
                <X size={21} />
              </button>
            </div>

            {historyLoading ? (
              <p style={{ padding: 20 }}>Loading full partner history…</p>
            ) : (
              <div style={{ display: "grid", gap: 16 }}>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 10 }}>
                  <div style={{ background: "#f8fafc", padding: 12, borderRadius: 10, border: "1px solid #e2e8f0" }}>
                    <small style={{ color: "#64748b" }}>Total Earned</small>
                    <strong style={{ display: "block", fontSize: 18 }}>₹{(historyData.summary?.totalEarned || 0).toLocaleString("en-IN")}</strong>
                  </div>
                  <div style={{ background: "#f0fdf4", padding: 12, borderRadius: 10, border: "1px solid #bbf7d0" }}>
                    <small style={{ color: "#15803d" }}>Paid Amount</small>
                    <strong style={{ display: "block", fontSize: 18, color: "#15803d" }}>₹{(historyData.summary?.paidAmount || 0).toLocaleString("en-IN")}</strong>
                  </div>
                  <div style={{ background: "#fffbeb", padding: 12, borderRadius: 10, border: "1px solid #fde68a" }}>
                    <small style={{ color: "#b45309" }}>Pending Payout</small>
                    <strong style={{ display: "block", fontSize: 18, color: "#b45309" }}>₹{(historyData.summary?.pendingAmount || 0).toLocaleString("en-IN")}</strong>
                  </div>
                  <div style={{ background: "#f8fafc", padding: 12, borderRadius: 10, border: "1px solid #e2e8f0" }}>
                    <small style={{ color: "#64748b" }}>Active Days / Ads</small>
                    <strong style={{ display: "block", fontSize: 18 }}>
                      {historyData.summary?.totalActiveDays || 0}d · {historyData.summary?.totalAssignments || 0} ads
                    </strong>
                  </div>
                </div>

                {historyData.partner?.phone && (
                  <div style={{ display: "flex", justifyContent: "flex-end" }}>
                    <a
                      href={`https://wa.me/91${String(historyData.partner.phone).replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(
                        `Namaste ${historyData.partner.name} ji (eVijay Ads · ${historyData.partner.vehicle}), aapki total kamai ₹${Number(historyData.summary?.totalEarned || 0).toLocaleString("en-IN")} hai (Paid: ₹${Number(historyData.summary?.paidAmount || 0).toLocaleString("en-IN")}, Pending: ₹${Number(historyData.summary?.pendingAmount || 0).toLocaleString("en-IN")}).`
                      )}`}
                      target="_blank"
                      rel="noreferrer"
                      style={{ background: "#16a34a", color: "#fff", textDecoration: "none", padding: "7px 14px", borderRadius: 8, fontSize: 13, fontWeight: 600 }}
                    >
                      Send WhatsApp Earnings Summary
                    </a>
                  </div>
                )}

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap", borderBottom: "1px solid #e2e8f0", paddingBottom: 10 }}>
                  {[
                    ["assignments", `Ads & Timeline (${historyData.assignments?.length || 0})`],
                    ["earnings", `Earnings & Payouts (${historyData.earnings?.length || 0})`],
                    ["support", `Tickets & Requests (${(historyData.supportTickets?.length || 0) + (historyData.adRequests?.length || 0)})`],
                    ["gps", `Vehicle & GPS (${historyData.gpsHistory?.length || 0})`],
                  ].map(([key, label]) => (
                    <button
                      key={key}
                      type="button"
                      onClick={() => setHistoryTab(key)}
                      style={{
                        padding: "7px 14px",
                        borderRadius: 8,
                        border: "1px solid #cbd5e1",
                        background: historyTab === key ? "#0f172a" : "#fff",
                        color: historyTab === key ? "#fff" : "#0f172a",
                        cursor: "pointer",
                        fontWeight: 600,
                        fontSize: 13,
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {historyTab === "assignments" && (
                  <div style={{ display: "grid", gap: 10 }}>
                    {!(historyData.assignments?.length) && <p>No advertisement assignments found.</p>}
                    {(historyData.assignments || []).map((a) => (
                      <div key={a._id} style={{ border: "1px solid #e2e8f0", borderRadius: 10, padding: 12 }}>
                        <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
                          <strong>{a.campaignName}</strong>
                          <span>Status: <b>{a.status}</b> · Verification: {a.verificationStatus || "Not Submitted"}</span>
                        </div>
                        <small style={{ color: "#475569", display: "block", marginTop: 4 }}>
                          {new Date(a.startDate).toLocaleDateString("en-IN")} – {new Date(a.endDate).toLocaleDateString("en-IN")} ·{" "}
                          {a.activeDays || 0} active days · ₹{a.partnerDailyRate || 0}/day
                        </small>
                        {a.statusHistory?.length > 0 && (
                          <div style={{ marginTop: 8, paddingTop: 8, borderTop: "1px dashed #e2e8f0", fontSize: 12, color: "#475569" }}>
                            {a.statusHistory.map((h, i) => (
                              <div key={i}>
                                • <b>{h.status}</b> on {new Date(h.changedAt).toLocaleString("en-IN")}
                                {h.reason ? ` — ${h.reason}` : ""}
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {historyTab === "earnings" && (
                  <div style={{ display: "grid", gap: 14 }}>
                    <h4 style={{ margin: 0 }}>Earning Ledger</h4>
                    {!(historyData.earnings?.length) ? (
                      <p>No earning records yet.</p>
                    ) : (
                      <table className="partners-table" style={{ fontSize: 13 }}>
                        <thead>
                          <tr><th>Campaign</th><th>Days</th><th>Rate</th><th>Amount</th><th>Status</th><th>Payout / Ref</th></tr>
                        </thead>
                        <tbody>
                          {historyData.earnings.map((e) => (
                            <tr key={e._id}>
                              <td>{e.campaign}</td>
                              <td>{e.activeDays}</td>
                              <td>₹{e.dailyRate}</td>
                              <td><strong>₹{Number(e.amount || 0).toLocaleString("en-IN")}</strong></td>
                              <td>{e.status}</td>
                              <td>
                                {e.status === "Paid"
                                  ? `${e.paymentMethod} · ${e.transactionReference} (${e.paidAt ? new Date(e.paidAt).toLocaleDateString("en-IN") : ""})`
                                  : e.status === "Voided"
                                    ? e.voidReason
                                    : "Pending payout"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                    <h4 style={{ margin: "6px 0 0" }}>Payout Batches</h4>
                    {!(historyData.payoutBatches?.length) ? (
                      <p>No consolidated payout batches yet.</p>
                    ) : (
                      <table className="partners-table" style={{ fontSize: 13 }}>
                        <thead>
                          <tr><th>Batch</th><th>Amount</th><th>Method</th><th>UTR / Reference</th><th>Date</th><th>Bank Check</th></tr>
                        </thead>
                        <tbody>
                          {historyData.payoutBatches.map((b) => (
                            <tr key={b._id}>
                              <td><strong>{b.batchNo}</strong></td>
                              <td>₹{Number(b.totalAmount || 0).toLocaleString("en-IN")}</td>
                              <td>{b.method}</td>
                              <td>{b.transactionReference}</td>
                              <td>{new Date(b.paidAt).toLocaleDateString("en-IN")}</td>
                              <td>{b.reconciled ? "Reconciled" : "Pending"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}

                {historyTab === "support" && (
                  <div style={{ display: "grid", gap: 12 }}>
                    <h4 style={{ margin: 0 }}>Ad Requests ("I WANT AN AD")</h4>
                    {!(historyData.adRequests?.length) && <p>No ad requests.</p>}
                    {(historyData.adRequests || []).map((r) => (
                      <div key={r._id} style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 10, fontSize: 13 }}>
                        <strong>{r.status}</strong> · {new Date(r.createdAt).toLocaleString("en-IN")}
                        <div>{r.message}</div>
                        {r.adminRemarks && <small style={{ color: "#475569" }}>Admin note: {r.adminRemarks}</small>}
                      </div>
                    ))}
                    <h4 style={{ margin: "6px 0 0" }}>Support Tickets</h4>
                    {!(historyData.supportTickets?.length) && <p>No support tickets.</p>}
                    {(historyData.supportTickets || []).map((t) => (
                      <div key={t._id} style={{ border: "1px solid #e2e8f0", borderRadius: 8, padding: 10, fontSize: 13 }}>
                        <strong>{t.ticketId || t._id}</strong> · {t.subject} ({t.category} · {t.priority} · <b>{t.status}</b>)
                        <div style={{ color: "#475569", marginTop: 4 }}>{t.description}</div>
                      </div>
                    ))}
                  </div>
                )}

                {historyTab === "gps" && (
                  <div style={{ display: "grid", gap: 10 }}>
                    {historyData.vehicle ? (
                      <div style={{ background: "#f8fafc", padding: 12, borderRadius: 10, fontSize: 13 }}>
                        <strong>Vehicle:</strong> {historyData.vehicle.vehicleNumber} ({historyData.vehicle.vehicleId}) ·{" "}
                        <strong>GPS:</strong> {historyData.vehicle.gpsStatus} ·{" "}
                        <strong>Last Update:</strong>{" "}
                        {historyData.vehicle.lastLocationUpdate
                          ? new Date(historyData.vehicle.lastLocationUpdate).toLocaleString("en-IN")
                          : "Never"}
                      </div>
                    ) : (
                      <p>No vehicle record linked.</p>
                    )}
                    {(historyData.gpsHistory || []).length > 0 && (
                      <table className="partners-table" style={{ fontSize: 12 }}>
                        <thead><tr><th>Timestamp</th><th>Latitude</th><th>Longitude</th><th>Speed</th><th>Accuracy</th></tr></thead>
                        <tbody>
                          {historyData.gpsHistory.map((g) => (
                            <tr key={g._id}>
                              <td>{new Date(g.recordedAt).toLocaleString("en-IN")}</td>
                              <td>{g.latitude?.toFixed(5)}</td>
                              <td>{g.longitude?.toFixed(5)}</td>
                              <td>{g.speed != null ? `${g.speed} km/h` : "—"}</td>
                              <td>{g.accuracy != null ? `${g.accuracy} m` : "—"}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default Partners;
