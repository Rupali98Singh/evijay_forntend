
import { useState, useEffect } from "react";
import {
  Search,
  Plus,
  Megaphone,
  CheckCircle,
  Clock,
  PauseCircle,
  Trash2,
  X,
  CalendarDays,
  Edit,
  QrCode,
  Download,
  Copy,
} from "lucide-react";

import API from "../../services/api";
import "../Admin/Css/Campaigns.css";

function Campaigns() {
  const [campaigns, setCampaigns] = useState([]);
  const [campaignRequests, setCampaignRequests] = useState([]);
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [qrModalCampaign, setQrModalCampaign] = useState(null);
  const [qrImageUrl, setQrImageUrl] = useState("");
  const [qrLoading, setQrLoading] = useState(false);

  const initialForm = {
    campaignName: "",
    client: "",
    clientName: "",
    description: "",
    startDate: "",
    endDate: "",
    budget: "",
    taxRate: "0",
    vehicleCapacity: "",
    partnerSharePercent: "35",
    printInstallCostPerVehicle: "0",
    overheadPerVehicleDay: "0",
    city: "",
    targetAreas: "",
    billingModel: "Negotiated",
    printDetails: "",
    destinationUrl: "",
    promoCode: "",
    offerTitle: "",
    scanLandingMode: "landing",
    estimatedOrderValue: "500",
    creativeFile: null,
  };

  const [form, setForm] = useState(initialForm);

  // FETCH CAMPAIGNS
  const fetchCampaigns = async () => {
    try {
      const res = await API.get("/campaigns");

      const campaignList = (res.data.campaigns || []).map((campaign) => ({
        ...campaign,
        status: campaign.status || "Draft",
      }));

      setCampaigns(campaignList);
    } catch (error) {
      alert(error.response?.data?.message || "Campaigns load failed");
    } finally {
      setLoading(false);
    }
  };

  const fetchClients = async () => {
    try {
      const [clientRes, reqRes] = await Promise.all([
        API.get("/clients"),
        API.get("/campaigns/requests").catch(() => ({ data: { requests: [] } })),
      ]);
      setClients(clientRes.data.clients || []);
      setCampaignRequests(reqRes.data?.requests || []);
    } catch (error) {
      alert(error.response?.data?.message || "Clients load failed");
    }
  };

  const reviewBookingRequest = async (reqItem, status) => {
    let adminRemarks = "";
    if (status === "Rejected") {
      const entered = window.prompt("Enter rejection reason for client:");
      if (entered === null || !entered.trim()) return;
      adminRemarks = entered.trim();
    }
    try {
      await API.put(`/campaigns/requests/${reqItem._id}/review`, { status, adminRemarks });
      await Promise.all([fetchCampaigns(), fetchClients()]);
      alert(`Booking request ${status.toLowerCase()}!`);
    } catch (err) {
      alert(err.response?.data?.message || "Action failed");
    }
  };

  useEffect(() => {
    fetchCampaigns();
    fetchClients();
  }, []);

  // OPEN ADD MODAL
  const openAddModal = () => {
    setEditingId(null);
    setForm(initialForm);
    setShowModal(true);
  };

  // ADD / UPDATE CAMPAIGN
  const saveCampaign = async (e) => {
    e.preventDefault();

    if (form.endDate < form.startDate) {
      alert("End date must be after start date.");
      return;
    }

    if (Number(form.budget) <= 0) {
      alert("Budget must be greater than zero.");
      return;
    }
    if (!Number.isFinite(Number(form.taxRate)) || Number(form.taxRate) < 0 || Number(form.taxRate) > 100) {
      alert("Tax rate must be between 0 and 100 percent.");
      return;
    }
    if (
      form.vehicleCapacity !== "" &&
      (!Number.isInteger(Number(form.vehicleCapacity)) ||
        Number(form.vehicleCapacity) < 0)
    ) {
      alert("Vehicle capacity must be a non-negative whole number.");
      return;
    }

    const normalizeClientName = (value) =>
      String(value || "").trim().toLowerCase();
    const clientReference = form.clientName || form.client;
    const selectedClient = clients.find(
      (client) =>
        String(client._id) === String(form.client) ||
        normalizeClientName(client.companyName) ===
          normalizeClientName(clientReference) ||
        normalizeClientName(client.name) ===
          normalizeClientName(clientReference)
    );

    if (!selectedClient) {
      alert("Select a registered client for this campaign.");
      return;
    }

    let campaignSaved = false;
    try {
      const { creativeFile, ...campaignForm } = form;
      const campaignData = {
        ...campaignForm,
        client: selectedClient._id,
        targetAreas: String(campaignForm.targetAreas || "")
          .split(",")
          .map((area) => area.trim())
          .filter(Boolean),
        budget: Number(form.budget),
        taxRate: Number(form.taxRate),
        vehicleCapacity:
          form.vehicleCapacity === "" ? null : Number(form.vehicleCapacity),
      };

      let campaignId = editingId;
      if (editingId) {
        await API.put(`/campaigns/${editingId}`, campaignData);
        alert("Campaign updated successfully");
      } else {
        const response = await API.post("/campaigns", campaignData);
        campaignId = response.data.campaign._id;
        alert("Campaign added successfully");
      }
      campaignSaved = true;

      if (creativeFile) {
        const fileData = new FormData();
        fileData.append("file", creativeFile);
        fileData.append("category", "creative");
        fileData.append("campaignId", campaignId);
        await API.post("/files/upload", fileData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      closeModal();
      await fetchCampaigns();
    } catch (error) {
      const message =
        error.response?.data?.message || error.message || "Something went wrong";
      alert(
        campaignSaved
          ? `Campaign was saved, but its creative upload failed: ${message}`
          : message
      );
    }
  };

  // EDIT CAMPAIGN
  const editCampaign = (campaign) => {
    setEditingId(campaign._id);

    setForm({
      campaignName: campaign.campaignName || "",
      client:
        campaign.clientId ||
        clients.find(
          (client) =>
            client.name === campaign.clientName ||
            client.companyName === campaign.clientName
        )?._id ||
        "",
      clientName: campaign.clientName || "",
      description: campaign.description || "",
      startDate: campaign.startDate
        ? new Date(campaign.startDate).toISOString().split("T")[0]
        : "",
      endDate: campaign.endDate
        ? new Date(campaign.endDate).toISOString().split("T")[0]
        : "",
      budget: campaign.budget ?? "",
      taxRate: campaign.taxRate ?? 0,
      vehicleCapacity: campaign.vehicleCapacity ?? "",
      partnerSharePercent: campaign.partnerSharePercent ?? 35,
      printInstallCostPerVehicle: campaign.printInstallCostPerVehicle ?? 0,
      overheadPerVehicleDay: campaign.overheadPerVehicleDay ?? 0,
      city: campaign.city || "",
      targetAreas: (campaign.targetAreas || []).join(", "),
      billingModel: campaign.billingModel || "Negotiated",
      printDetails: campaign.printDetails || "",
      destinationUrl: campaign.destinationUrl || "",
      promoCode: campaign.promoCode || "",
      offerTitle: campaign.offerTitle || "",
      scanLandingMode: campaign.scanLandingMode || "landing",
      estimatedOrderValue: campaign.estimatedOrderValue ?? 500,
      creativeFile: null,
    });

    setShowModal(true);
  };

  // DELETE CAMPAIGN
  const deleteCampaign = async (id) => {
    if (!window.confirm("Are you sure you want to delete this campaign?")) {
      return;
    }

    try {
      await API.delete(`/campaigns/${id}`);
      alert("Campaign deleted successfully");
      await fetchCampaigns();
    } catch (error) {
      alert(error.response?.data?.message || "Delete failed");
    }
  };

  // UPDATE CAMPAIGN STATUS
  const updateStatus = async (campaign, newStatus) => {
    try {
      const res = await API.put(`/campaigns/${campaign._id}`, {
        status: newStatus,
      });

      setCampaigns((previous) =>
        previous.map((item) =>
          item._id === campaign._id
            ? { ...item, ...res.data.campaign, status: newStatus }
            : item
        )
      );

      alert(`Campaign status changed to ${newStatus}`);
    } catch (error) {
      alert(error.response?.data?.message || "Status update failed");
    }
  };

  // CLOSE MODAL
  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm(initialForm);
  };

  // SEARCH AND FILTER
  const filteredCampaigns = campaigns.filter((item) => {
    const matchesSearch =
      item.campaignName?.toLowerCase().includes(search.toLowerCase()) ||
      item.clientName?.toLowerCase().includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" || (item.status || "Draft") === filter;

    return matchesSearch && matchesFilter;
  });

  // STATISTICS
  const active = campaigns.filter((c) => c.status === "Active").length;
  const draft = campaigns.filter((c) => c.status === "Draft").length;
  const completed = campaigns.filter((c) => c.status === "Completed").length;

  // DATE FORMAT
  const formatDate = (date) => {
    if (!date) return "";
    return new Date(date).toLocaleDateString("en-IN");
  };

  // BUDGET FORMAT
  const formatBudget = (budget) => {
    return `₹${Number(budget || 0).toLocaleString("en-IN")}`;
  };

  const openQrModal = async (campaign) => {
    setQrModalCampaign(campaign);
    setQrImageUrl("");
    setQrLoading(true);
    try {
      const response = await API.get(`/qr/campaigns/${campaign._id}/image?format=png`, {
        responseType: "blob",
      });
      setQrImageUrl(URL.createObjectURL(response.data));
    } catch (err) {
      alert(err.response?.data?.message || "Unable to load QR code");
    } finally {
      setQrLoading(false);
    }
  };

  const closeQrModal = () => {
    if (qrImageUrl) URL.revokeObjectURL(qrImageUrl);
    setQrImageUrl("");
    setQrModalCampaign(null);
  };

  const downloadCampaignAsset = async (campaign, endpoint, filename) => {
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
    } catch (err) {
      alert(err.response?.data?.message || "Download failed");
    }
  };

  const openCreative = async (file) => {
    const creativeWindow = window.open("", "_blank");
    if (!creativeWindow) {
      alert("Allow pop-ups in your browser to view this creative.");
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
    } catch (error) {
      creativeWindow.close();
      alert(error.response?.data?.message || "Unable to open creative file");
    }
  };

  return (
    <div className="campaigns-page">
      <div className="campaigns-heading">
        <div>
          <span className="campaigns-label">ADVERTISING NETWORK</span>
          <h1>Campaigns Management</h1>
          <p>Create and manage advertising campaigns.</p>
        </div>

        <button className="add-campaign-btn" onClick={openAddModal}>
          <Plus size={19} /> Add New Campaign
        </button>
      </div>

      <div className="campaign-stats">
        <div className="campaign-stat-card">
          <div className="campaign-stat-icon blue">
            <Megaphone />
          </div>
          <div>
            <p>Total Campaigns</p>
            <h2>{campaigns.length}</h2>
          </div>
        </div>

        <div className="campaign-stat-card">
          <div className="campaign-stat-icon green">
            <CheckCircle />
          </div>
          <div>
            <p>Active Campaigns</p>
            <h2>{active}</h2>
          </div>
        </div>

        <div className="campaign-stat-card">
          <div className="campaign-stat-icon orange">
            <Clock />
          </div>
          <div>
            <p>Draft Campaigns</p>
            <h2>{draft}</h2>
          </div>
        </div>

        <div className="campaign-stat-card">
          <div className="campaign-stat-icon purple">
            <PauseCircle />
          </div>
          <div>
            <p>Completed Campaigns</p>
            <h2>{completed}</h2>
          </div>
        </div>
      </div>

      {campaignRequests.some((r) => r.status === "Pending") && (
        <div className="campaigns-table-card" style={{ marginBottom: 20 }}>
          <div className="campaigns-table-header">
            <div>
              <h3>Client Booking Requests</h3>
              <p>Review client-submitted campaigns and activate them in 1 click (auto-generates invoice &amp; QR).</p>
            </div>
          </div>
          <div className="campaign-table-wrapper">
            <table className="campaign-table">
              <thead>
                <tr>
                  <th>CLIENT</th><th>CAMPAIGN</th><th>CITY &amp; FLEET</th><th>DATES</th><th>PROPOSED BUDGET</th><th>ACTION</th>
                </tr>
              </thead>
              <tbody>
                {campaignRequests.filter((r) => r.status === "Pending").map((r) => (
                  <tr key={r._id}>
                    <td><strong>{r.clientName}</strong></td>
                    <td>{r.campaignName}</td>
                    <td>{r.city} · {r.vehiclesNeeded} vehicles</td>
                    <td>{formatDate(r.startDate)} – {formatDate(r.endDate)}</td>
                    <td className="campaign-budget">{formatBudget(r.proposedBudget)}</td>
                    <td style={{ display: "flex", gap: 8 }}>
                      <button type="button" className="add-campaign-btn" style={{ padding: "6px 12px", fontSize: 12 }} onClick={() => reviewBookingRequest(r, "Approved")}>
                        Approve &amp; Activate
                      </button>
                      <button type="button" className="delete-campaign-btn" onClick={() => reviewBookingRequest(r, "Rejected")}>
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div className="campaigns-table-card">
        <div className="campaigns-table-header">
          <div>
            <h3>All Campaigns</h3>
            <p>View and manage advertising campaigns.</p>
          </div>

          <div className="campaign-controls">
            <div className="campaign-search">
              <Search size={18} />
              <input
                type="text"
                placeholder="Search campaigns..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="All">All Status</option>
              <option value="Draft">Draft</option>
              <option value="Active">Active</option>
              <option value="Paused">Paused</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        <div className="campaign-table-wrapper">
          <table className="campaign-table">
            <thead>
              <tr>
                <th>CAMPAIGN</th>
                <th>CLIENT</th>
                <th>CREATIVES</th>
                <th>START DATE</th>
                <th>END DATE</th>
                <th>BUDGET</th>
                <th>VEHICLE INVENTORY</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" className="no-campaigns">
                    Loading campaigns...
                  </td>
                </tr>
              ) : (
                filteredCampaigns.map((campaign) => {
                  const currentStatus = campaign.status || "Draft";

                  return (
                    <tr key={campaign._id}>
                      <td className="campaign-name">
                        <div className="campaign-name-icon">
                          <Megaphone size={18} />
                        </div>
                        {campaign.campaignName}
                      </td>

                      <td>{campaign.clientName}</td>
                      <td>
                        {(campaign.creativeFiles || []).length
                          ? campaign.creativeFiles.map((file) => (
                              <button
                                key={file._id}
                                type="button"
                                onClick={() => openCreative(file)}
                              >
                                {file.originalName}
                              </button>
                            ))
                          : "No creative"}
                      </td>

                      <td>
                        <CalendarDays size={15} />
                        {formatDate(campaign.startDate)}
                      </td>

                      <td>
                        <CalendarDays size={15} />
                        {formatDate(campaign.endDate)}
                      </td>

                      <td className="campaign-budget">
                        {formatBudget(campaign.budget)}
                      </td>

                      <td>
                        {campaign.currentlyAssignedVehicles || 0}
                        {campaign.vehicleCapacity == null
                          ? " active/paused · no cap"
                          : ` / ${campaign.vehicleCapacity} · ${campaign.remainingInventory} remaining`}
                        <small>
                          {campaign.assignedVehicles || 0} historical vehicles ·{" "}
                          {campaign.runningAssignments || 0} running ·{" "}
                          {campaign.pausedAssignments || 0} paused ·{" "}
                          {campaign.stoppedAssignments || 0} stopped
                        </small>
                      </td>

                      <td>
                        <select
                          className={`campaign-status-select status-control ${currentStatus.toLowerCase()}`}
                          value={currentStatus}
                          onChange={(e) =>
                            updateStatus(campaign, e.target.value)
                          }
                        >
                          <option value="Draft">Draft</option>
                          <option value="Active">Active</option>
                          <option value="Paused">Paused</option>
                          <option value="Completed">Completed</option>
                        </select>
                      </td>

                      <td className="campaign-row-actions">
                        <button
                          type="button"
                          className="ev-btn ev-btn-sm ev-btn-soft-teal"
                          onClick={() => openQrModal(campaign)}
                          title="Campaign QR Code & Print Poster"
                        >
                          <QrCode size={16} />
                        </button>

                        <button
                          type="button"
                          className="edit-campaign-btn"
                          onClick={() => editCampaign(campaign)}
                          title="Edit Campaign"
                        >
                          <Edit size={17} />
                        </button>

                        <button
                          type="button"
                          className="delete-campaign-btn"
                          onClick={() => deleteCampaign(campaign._id)}
                          title="Delete Campaign"
                        >
                          <Trash2 size={17} />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}

              {!loading && filteredCampaigns.length === 0 && (
                <tr>
                  <td colSpan="9" className="no-campaigns">
                    No campaigns found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showModal && (
        <div className="campaign-modal-overlay">
          <div className="campaign-modal">
            <div className="campaign-modal-heading">
              <div>
                <h2>
                  {editingId ? "Edit Campaign" : "Create New Campaign"}
                </h2>
                <p>Enter the campaign details below.</p>
              </div>

              <button type="button" onClick={closeModal}>
                <X />
              </button>
            </div>

            <form onSubmit={saveCampaign}>
              <label>Campaign Name</label>
              <input
                type="text"
                placeholder="Enter campaign name"
                value={form.campaignName}
                onChange={(e) =>
                  setForm({ ...form, campaignName: e.target.value })
                }
                required
              />

              <label>Client / Advertiser</label>
              <select
                value={form.client}
                onChange={(event) => {
                  const client = clients.find(
                    (item) => item._id === event.target.value
                  );
                  setForm({
                    ...form,
                    client: event.target.value,
                    clientName: client?.companyName || client?.name || "",
                  });
                }}
                required
              >
                <option value="">Select client</option>
                {clients.map((client) => (
                  <option key={client._id} value={client._id}>
                    {client.companyName || client.name} ({client.clientId})
                  </option>
                ))}
              </select>

              <label>Description</label>
              <textarea
                placeholder="Enter campaign description"
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />

              <label>City</label>
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Campaign city"
              />

              <label>Target Areas (comma-separated)</label>
              <input
                value={form.targetAreas}
                onChange={(e) =>
                  setForm({ ...form, targetAreas: e.target.value })
                }
                placeholder="Area 1, Area 2"
              />

              <label>Billing Model</label>
              <select
                value={form.billingModel}
                onChange={(e) =>
                  setForm({ ...form, billingModel: e.target.value })
                }
              >
                <option>Per Vehicle Per Day</option>
                <option>Fixed Package</option>
                <option>Negotiated</option>
              </select>

              <label>Stepney Cover / Print Details</label>
              <textarea
                value={form.printDetails}
                onChange={(e) =>
                  setForm({ ...form, printDetails: e.target.value })
                }
                placeholder="Size, material, print or installation instructions"
              />

              <label>Creative Artwork (JPG, PNG, WEBP or PDF)</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp,application/pdf"
                onChange={(e) =>
                  setForm({ ...form, creativeFile: e.target.files?.[0] || null })
                }
              />
              {editingId && (
                <p>Existing creatives are listed in the campaign table; uploads are added as new versions.</p>
              )}

              <div className="campaign-date-fields">
                <div>
                  <label>Start Date</label>
                  <input
                    type="date"
                    value={form.startDate}
                    onChange={(e) =>
                      setForm({ ...form, startDate: e.target.value })
                    }
                    required
                  />
                </div>

                <div>
                  <label>End Date</label>
                  <input
                    type="date"
                    min={form.startDate || undefined}
                    value={form.endDate}
                    onChange={(e) =>
                      setForm({ ...form, endDate: e.target.value })
                    }
                    required
                  />
                </div>
              </div>

              <label>Campaign Budget (₹)</label>
              <input
                type="number"
                min="1"
                placeholder="Enter budget"
                value={form.budget}
                onChange={(e) =>
                  setForm({ ...form, budget: e.target.value })
                }
                required
              />

              <label>Tax Rate / GST (%, optional)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.01"
                value={form.taxRate}
                onChange={(e) => setForm({ ...form, taxRate: e.target.value })}
              />
              <small>Enter the agreed tax percentage. Campaign budget is the pre-tax amount.</small>

              <label>Vehicle Capacity (optional)</label>
              <input
                type="number"
                min="0"
                step="1"
                placeholder="Leave blank for no capacity limit"
                value={form.vehicleCapacity}
                onChange={(e) =>
                  setForm({ ...form, vehicleCapacity: e.target.value })
                }
              />

              <label>Partner Share (% of client rate)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.5"
                value={form.partnerSharePercent}
                onChange={(e) =>
                  setForm({ ...form, partnerSharePercent: e.target.value })
                }
              />
              <small>
                Share of the client's pre-GST amount that goes to partners.
                {Number(form.budget) > 0 && Number(form.vehicleCapacity) > 0 && form.startDate && form.endDate
                  ? ` Suggested partner daily rate: ₹${(
                      (Number(form.budget) /
                        (Number(form.vehicleCapacity) *
                          (Math.round((new Date(form.endDate) - new Date(form.startDate)) / 86400000) + 1))) *
                      (Number(form.partnerSharePercent) || 0) / 100
                    ).toFixed(2)}`
                  : " Fill budget, capacity and dates to see the suggested daily rate."}
              </small>

              <label>Print + Installation cost per vehicle (₹, one time)</label>
              <input
                type="number"
                min="0"
                step="1"
                value={form.printInstallCostPerVehicle}
                onChange={(e) =>
                  setForm({ ...form, printInstallCostPerVehicle: e.target.value })
                }
              />

              <label>Overhead per vehicle per day (₹: GPS, server, SMS, support)</label>
              <input
                type="number"
                min="0"
                step="0.5"
                value={form.overheadPerVehicleDay}
                onChange={(e) =>
                  setForm({ ...form, overheadPerVehicleDay: e.target.value })
                }
              />

              <label>QR Destination Website URL (Optional)</label>
              <input
                type="url"
                placeholder="https://client-website.com/offer"
                value={form.destinationUrl}
                onChange={(e) =>
                  setForm({ ...form, destinationUrl: e.target.value })
                }
              />

              <label>QR Offer Headline (Optional)</label>
              <input
                placeholder="e.g. Flat 20% Off on Festival Orders!"
                value={form.offerTitle}
                onChange={(e) =>
                  setForm({ ...form, offerTitle: e.target.value })
                }
              />

              <div className="campaign-date-fields">
                <div>
                  <label>Promo / Coupon Code</label>
                  <input
                    placeholder="e.g. DIWALI20"
                    value={form.promoCode}
                    onChange={(e) =>
                      setForm({ ...form, promoCode: e.target.value.toUpperCase() })
                    }
                  />
                </div>
                <div>
                  <label>QR Scan Mode</label>
                  <select
                    value={form.scanLandingMode}
                    onChange={(e) =>
                      setForm({ ...form, scanLandingMode: e.target.value })
                    }
                  >
                    <option value="landing">Offer Card + Lead Capture</option>
                    <option value="direct">Direct Website Redirect</option>
                  </select>
                </div>
              </div>

              <label>Avg Order / Conversion Value for ROI (₹)</label>
              <input
                type="number"
                min="0"
                step="10"
                value={form.estimatedOrderValue}
                onChange={(e) =>
                  setForm({ ...form, estimatedOrderValue: e.target.value })
                }
              />

              <button type="submit" className="save-campaign-btn">
                {editingId ? "Update Campaign" : "Create Campaign"}
              </button>
            </form>
          </div>
        </div>
      )}

      {qrModalCampaign && (
        <div className="campaign-modal-overlay" onClick={closeQrModal}>
          <div className="campaign-modal" style={{ maxWidth: 480 }} onClick={(e) => e.stopPropagation()}>
            <div className="campaign-modal-heading">
              <div>
                <h2>Campaign QR Code</h2>
                <p>{qrModalCampaign.campaignName} · {qrModalCampaign.qrCode || "Auto-generated"}</p>
              </div>
              <button type="button" onClick={closeQrModal}>
                <X />
              </button>
            </div>
            <div style={{ display: "grid", gap: 14, textAlign: "center", padding: "8px 0" }}>
              {qrLoading ? (
                <p>Generating QR Code…</p>
              ) : qrImageUrl ? (
                <img
                  src={qrImageUrl}
                  alt={`QR Code for ${qrModalCampaign.campaignName}`}
                  style={{ width: 230, height: 230, margin: "0 auto", borderRadius: 12, border: "1px solid #e2e8f0" }}
                />
              ) : null}

              <div style={{ background: "#f8fafc", padding: 10, borderRadius: 10, fontSize: 13, textAlign: "left" }}>
                <div><strong>QR ID:</strong> {qrModalCampaign.qrCode || "—"}</div>
                <div><strong>Website:</strong> {qrModalCampaign.destinationUrl || "Not set (Offer card only)"}</div>
                <div><strong>Coupon:</strong> {qrModalCampaign.promoCode || "—"}</div>
                <div>
                  <strong>Scan Link:</strong>{" "}
                  <code>{`${window.location.origin}/q/${qrModalCampaign.qrCode}`}</code>
                </div>
              </div>

              <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "center" }}>
                <button
                  type="button"
                  className="save-campaign-btn"
                  style={{ width: "auto", padding: "9px 14px", display: "inline-flex", alignItems: "center", gap: 6 }}
                  onClick={() => {
                    navigator.clipboard?.writeText(`${window.location.origin}/q/${qrModalCampaign.qrCode}`);
                    alert("QR scan URL copied!");
                  }}
                >
                  <Copy size={15} /> Copy Link
                </button>
                <button
                  type="button"
                  className="save-campaign-btn"
                  style={{ width: "auto", padding: "9px 14px", background: "#0f766e", display: "inline-flex", alignItems: "center", gap: 6 }}
                  onClick={() =>
                    downloadCampaignAsset(
                      qrModalCampaign,
                      `/qr/campaigns/${qrModalCampaign._id}/image?format=png`,
                      `qr-${qrModalCampaign.qrCode || qrModalCampaign._id}.png`
                    )
                  }
                >
                  <Download size={15} /> PNG
                </button>
                <button
                  type="button"
                  className="save-campaign-btn"
                  style={{ width: "auto", padding: "9px 14px", background: "#475569", display: "inline-flex", alignItems: "center", gap: 6 }}
                  onClick={() =>
                    downloadCampaignAsset(
                      qrModalCampaign,
                      `/qr/campaigns/${qrModalCampaign._id}/image?format=svg`,
                      `qr-${qrModalCampaign.qrCode || qrModalCampaign._id}.svg`
                    )
                  }
                >
                  <Download size={15} /> SVG
                </button>
                <button
                  type="button"
                  className="save-campaign-btn"
                  style={{ width: "auto", padding: "9px 14px", background: "#1e293b", display: "inline-flex", alignItems: "center", gap: 6 }}
                  onClick={() =>
                    downloadCampaignAsset(
                      qrModalCampaign,
                      `/qr/campaigns/${qrModalCampaign._id}/poster`,
                      `stepney-qr-poster-${qrModalCampaign.qrCode || qrModalCampaign._id}.pdf`
                    )
                  }
                >
                  <Download size={15} /> Stepney Poster PDF
                </button>
                <button
                  type="button"
                  className="save-campaign-btn"
                  style={{ width: "auto", padding: "9px 14px", background: "#2563eb", display: "inline-flex", alignItems: "center", gap: 6 }}
                  onClick={() =>
                    downloadCampaignAsset(
                      qrModalCampaign,
                      `/qr/campaigns/${qrModalCampaign._id}/vehicle-stickers`,
                      `vehicle-qr-stickers-${qrModalCampaign.qrCode || qrModalCampaign._id}.pdf`
                    )
                  }
                >
                  <Download size={15} /> Vehicle Stickers PDF
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Campaigns;
