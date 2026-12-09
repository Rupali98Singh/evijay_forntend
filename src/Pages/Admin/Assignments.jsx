
import { useState, useEffect } from "react";
import {
  Search, Plus, ClipboardList, CheckCircle, Clock,
  Trash2, X, CalendarDays, CarFront, PauseCircle,
  Ban, History, Repeat2, Eye
} from "lucide-react";

import API from "../../services/api";
import "../Admin/Css/Assignments.css";

function Assignments() {
  const [userRole] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem("user") || "null")?.role || "";
    } catch {
      return "";
    }
  });
  const canDeleteAssignments = ["admin", "super_admin"].includes(userRole);
  const canVerifyInstallation = [
    "admin",
    "super_admin",
    "operations_admin",
  ].includes(userRole);
  const [assignments, setAssignments] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [vehicles, setVehicles] = useState([]);

  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);

  const [showReplaceModal, setShowReplaceModal] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState(null);

  const [replaceForm, setReplaceForm] = useState({
    vehicle: "",
    reason: "",
  });

  const [replaceError, setReplaceError] = useState("");
  const [replacing, setReplacing] = useState(false);

  const [form, setForm] = useState({
    campaign: "",
    vehicles: [],
    creativeFile: "",
    startDate: "",
    endDate: "",
    partnerDailyRate: "",
  });

  const [error, setError] = useState("");

  const fetchAssignments = async () => {
    try {
      const res = await API.get("/assignments");
      setAssignments(res.data.assignments || []);
    } catch (err) {
      alert(err.response?.data?.message || "Assignments load failed");
    } finally {
      setLoading(false);
    }
  };

  const fetchOptions = async () => {
    try {
      const [campaignRes, vehicleRes] = await Promise.all([
        API.get("/campaigns"),
        API.get("/vehicles"),
      ]);

      setCampaigns(
        (campaignRes.data.campaigns || []).filter(
          (item) => item.status === "Active"
        )
      );

      setVehicles(
        (vehicleRes.data.vehicles || []).filter(
          (item) => item.status === "Active"
        )
      );
    } catch (err) {
      alert(err.response?.data?.message || "Dropdown data load failed");
    }
  };

  useEffect(() => {
    fetchAssignments();
    fetchOptions();
  }, []);

  const openModal = () => {
    setForm({
      campaign: "",
      vehicles: [],
      creativeFile: "",
      startDate: "",
      endDate: "",
      partnerDailyRate: "",
    });
    setError("");
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setError("");
  };

  const saveAssignment = async (e) => {
    e.preventDefault();
    setError("");

    if (form.endDate < form.startDate) {
      setError("End date must be after start date.");
      return;
    }
    if (!form.vehicles.length) {
      setError("Select at least one vehicle.");
      return;
    }

    try {
      if (form.vehicles.length > 1) {
        await API.post("/assignments/bulk", form);
      } else {
        const { vehicles, ...assignmentForm } = form;
        await API.post("/assignments", {
          ...assignmentForm,
          vehicle: vehicles[0],
        });
      }

      alert("Assignment created successfully!");
      closeModal();
      await fetchAssignments();
    } catch (err) {
      setError(
        err.response?.data?.message || "Assignment creation failed"
      );
    }
  };

  const deleteAssignment = async (id) => {
    if (!window.confirm("Are you sure you want to delete this assignment?")) {
      return;
    }

    try {
      await API.delete(`/assignments/${id}`);
      alert("Assignment deleted successfully!");
      await fetchAssignments();
    } catch (err) {
      alert(err.response?.data?.message || "Delete failed");
    }
  };

  const updateStatus = async (assignment, status) => {
    let reason = "";

    if (status === "Paused" || status === "Stopped") {
      const action = status === "Paused" ? "pause" : "stop";

      reason = window.prompt(
        `Please enter reason for ${action} this assignment:`
      );

      if (reason === null) return;

      reason = reason.trim();

      if (!reason) {
        alert("Reason is required.");
        return;
      }
    }

    if (
      status === "Completed" &&
      !window.confirm("Are you sure you want to complete this assignment?")
    ) {
      return;
    }

    if (
      status === "Active" &&
      assignment.status === "Paused" &&
      !window.confirm("Do you want to resume this assignment?")
    ) {
      return;
    }

    try {
      const res = await API.put(`/assignments/${assignment._id}`, {
        status,
        reason,
      });

      alert(res.data.message || "Assignment status updated successfully!");
      await fetchAssignments();
    } catch (err) {
      alert(err.response?.data?.message || "Status update failed");
    }
  };

  // OPEN REPLACEMENT MODAL
  const openReplaceModal = (assignment) => {
    setSelectedAssignment(assignment);
    setReplaceForm({
      vehicle: "",
      reason: "",
    });
    setReplaceError("");
    setShowReplaceModal(true);
  };

  // CLOSE REPLACEMENT MODAL
  const closeReplaceModal = () => {
    setShowReplaceModal(false);
    setSelectedAssignment(null);
    setReplaceError("");
  };

  // REPLACE ASSIGNMENT
  const handleReplaceAssignment = async (e) => {
    e.preventDefault();
    setReplaceError("");

    if (!replaceForm.vehicle || !replaceForm.reason.trim()) {
      setReplaceError("Please select a vehicle and enter replacement reason.");
      return;
    }

    if (
      !window.confirm(
        "Are you sure? Old assignment will be stopped and a new assignment will be created."
      )
    ) {
      return;
    }

    try {
      setReplacing(true);

      const res = await API.post(
        `/assignments/${selectedAssignment._id}/replace`,
        {
          vehicle: replaceForm.vehicle,
          reason: replaceForm.reason.trim(),
        }
      );

      alert(res.data.message || "Assignment replaced successfully!");

      closeReplaceModal();
      await fetchAssignments();
    } catch (err) {
      setReplaceError(
        err.response?.data?.message || "Assignment replacement failed"
      );
    } finally {
      setReplacing(false);
    }
  };

  const showHistory = (assignment) => {
    const history = assignment.statusHistory || [];

    if (history.length === 0) {
      alert("No status history available for this assignment.");
      return;
    }

    const historyText = history
      .map((item) => {
        const date = item.changedAt
          ? new Date(item.changedAt).toLocaleString("en-IN")
          : "Date unavailable";

        return `${item.status} - ${date}${
          item.reason ? `\nReason: ${item.reason}` : ""
        }`;
      })
      .join("\n\n");

    let replacementInfo = "";

    if (assignment.replacementReason) {
      replacementInfo = `\n\nReplacement Reason: ${assignment.replacementReason}`;
    }

    alert(`Assignment Status History:\n\n${historyText}${replacementInfo}`);
  };

  const openInstallationPhoto = async (photoUrl) => {
    if (!photoUrl) return;
    if (!photoUrl.startsWith("/api/files/")) {
      window.open(photoUrl, "_blank", "noopener,noreferrer");
      return;
    }

    const photoWindow = window.open("about:blank", "_blank");
    if (!photoWindow) {
      alert("Allow pop-ups to view the installation photo.");
      return;
    }
    try {
      const storedName = photoUrl.split("/").pop();
      const response = await API.get(`/files/${storedName}`, {
        responseType: "blob",
      });
      const objectUrl = URL.createObjectURL(response.data);
      photoWindow.location = objectUrl;
    } catch (err) {
      photoWindow.close();
      alert(err.response?.data?.message || "Unable to open installation photo");
    }
  };

  const verifyInstallation = async (assignment, status) => {
    let reason = "";
    if (status === "Rejected") {
      const enteredReason = window.prompt("Enter the reason for rejection:");
      if (enteredReason === null) return;
      reason = enteredReason.trim();
      if (!reason) {
        alert("A rejection reason is required.");
        return;
      }
    }

    try {
      await API.put(`/assignments/${assignment._id}/verify-installation-photo`, {
        status,
        reason,
      });
      await fetchAssignments();
    } catch (err) {
      alert(err.response?.data?.message || "Installation verification failed");
    }
  };

  const filteredAssignments = assignments.filter((item) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      item.campaignName?.toLowerCase().includes(searchText) ||
      item.vehicleNumber?.toLowerCase().includes(searchText) ||
      item.partnerName?.toLowerCase().includes(searchText);

    const matchesFilter =
      filter === "All" || item.status === filter;

    return matchesSearch && matchesFilter;
  });

  const active = assignments.filter(
    (item) => item.status === "Active"
  ).length;

  const pending = assignments.filter(
    (item) => item.status === "Pending"
  ).length;

  const paused = assignments.filter(
    (item) => item.status === "Paused"
  ).length;

  const stopped = assignments.filter(
    (item) => item.status === "Stopped"
  ).length;

  const completed = assignments.filter(
    (item) => item.status === "Completed"
  ).length;

  const formatDate = (date) =>
    date ? new Date(date).toLocaleDateString("en-IN") : "";

  return (
    <div className="assignments-page">

      <div className="assignments-heading">
        <div>
          <span className="assignments-label">ADVERTISING NETWORK</span>
          <h1>Assignments Management</h1>
          <p>Assign campaigns to vehicles and manage schedules.</p>
        </div>

        <button className="add-assignment-btn" onClick={openModal}>
          <Plus size={19} /> Create Assignment
        </button>
      </div>

      <div className="assignment-stats">

        <div className="assignment-stat-card">
          <div className="assignment-stat-icon blue">
            <ClipboardList />
          </div>
          <div>
            <p>Total Assignments</p>
            <h2>{assignments.length}</h2>
          </div>
        </div>

        <div className="assignment-stat-card">
          <div className="assignment-stat-icon green">
            <CheckCircle />
          </div>
          <div>
            <p>Active</p>
            <h2>{active}</h2>
          </div>
        </div>

        <div className="assignment-stat-card">
          <div className="assignment-stat-icon orange">
            <Clock />
          </div>
          <div>
            <p>Pending</p>
            <h2>{pending}</h2>
          </div>
        </div>

        <div className="assignment-stat-card">
          <div className="assignment-stat-icon purple">
            <PauseCircle />
          </div>
          <div>
            <p>Paused</p>
            <h2>{paused}</h2>
          </div>
        </div>

        <div className="assignment-stat-card">
          <div className="assignment-stat-icon orange">
            <Ban />
          </div>
          <div>
            <p>Stopped</p>
            <h2>{stopped}</h2>
          </div>
        </div>

        <div className="assignment-stat-card">
          <div className="assignment-stat-icon purple">
            <CalendarDays />
          </div>
          <div>
            <p>Completed</p>
            <h2>{completed}</h2>
          </div>
        </div>

      </div>

      <div className="assignments-table-card">

        <div className="assignments-table-header">
          <div>
            <h3>All Assignments</h3>
            <p>View and manage vehicle assignments.</p>
          </div>

          <div className="assignment-controls">
            <div className="assignment-search">
              <Search size={18} />
              <input
                type="text"
                placeholder="Search assignments..."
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
              <option value="Paused">Paused</option>
              <option value="Stopped">Stopped</option>
              <option value="Completed">Completed</option>
            </select>
          </div>
        </div>

        <div className="assignment-table-wrapper">
          <table className="assignment-table">
            <thead>
              <tr>
                <th>CAMPAIGN</th>
                <th>VEHICLE</th>
                <th>PARTNER</th>
                <th>START DATE</th>
                <th>END DATE</th>
                <th>STATUS</th>
                <th>INSTALLATION PROOF</th>
                <th>HISTORY</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>
              {loading ? (
                <tr>
                  <td colSpan="9" className="no-assignments">
                    Loading assignments...
                  </td>
                </tr>
              ) : (
                filteredAssignments.map((item) => (
                  <tr key={item._id}>
                    <td className="assignment-campaign">
                      <ClipboardList size={17} />
                      {item.campaignName}
                    </td>

                    <td className="assignment-vehicle">
                      <CarFront size={17} />
                      {item.vehicleNumber}
                    </td>

                    <td>{item.partnerName}</td>

                    <td>
                      <CalendarDays size={15} />
                      {formatDate(item.startDate)}
                    </td>

                    <td>
                      <CalendarDays size={15} />
                      {formatDate(item.endDate)}
                    </td>

                    <td>
                      <select
                        className={`assignment-status status-control ${item.status?.toLowerCase()}`}
                        value={item.status}
                        onChange={(e) =>
                          updateStatus(item, e.target.value)
                        }
                      >
                        <option value="Active">Active / Resume</option>
                        <option value="Pending">Pending</option>
                        <option value="Paused">Pause</option>
                        <option value="Stopped">Stop</option>
                        <option value="Completed">Complete</option>
                      </select>

                      {item.statusReason && (
                        <small title={item.statusReason}>
                          Reason: {item.statusReason}
                        </small>
                      )}
                    </td>

                    <td>
                      {item.installationPhoto ? (
                        <>
                          <button
                            type="button"
                            className="view-assignment-btn"
                            onClick={() =>
                              openInstallationPhoto(item.installationPhoto)
                            }
                          >
                            <Eye size={15} /> View
                          </button>
                          <small>
                            {item.verificationStatus || "Pending"}
                            {item.installationInstaller
                              ? ` · ${item.installationInstaller}`
                              : ""}
                            {item.installationPhotoUploadedAt
                              ? ` · ${formatDate(item.installationPhotoUploadedAt)}`
                              : ""}
                          </small>
                          {canVerifyInstallation &&
                            item.verificationStatus === "Pending" && (
                              <div style={{ display: "flex", gap: "6px", marginTop: 4 }}>
                                <button
                                  type="button"
                                  className="approve-assignment-btn"
                                  onClick={() =>
                                    verifyInstallation(item, "Approved")
                                  }
                                >
                                  <CheckCircle size={15} /> Approve
                                </button>
                                <button
                                  type="button"
                                  className="delete-assignment-btn"
                                  onClick={() =>
                                    verifyInstallation(item, "Rejected")
                                  }
                                >
                                  <X size={15} /> Reject
                                </button>
                              </div>
                            )}
                          {item.verificationReason && (
                            <small title={item.verificationReason}>
                              {item.verificationReason}
                            </small>
                          )}
                        </>
                      ) : (
                        "Not submitted"
                      )}
                    </td>

                    <td>
                      <button
                        type="button"
                        className="history-assignment-btn"
                        onClick={() => showHistory(item)}
                        title="View Status History"
                      >
                        <History size={17} />
                      </button>
                    </td>

                    <td>
                      <div style={{ display: "flex", gap: "6px" }}>
                        {(item.status === "Active" ||
                          item.status === "Paused") && (
                          <button
                            type="button"
                            className="view-assignment-btn"
                            onClick={() => openReplaceModal(item)}
                            title="Replace Vehicle"
                          >
                            <Repeat2 size={16} />
                          </button>
                        )}

                        {canDeleteAssignments && (
                          <button
                            type="button"
                            className="delete-assignment-btn"
                            onClick={() => deleteAssignment(item._id)}
                            title="Delete Assignment"
                          >
                            <Trash2 size={17} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}

              {!loading && filteredAssignments.length === 0 && (
                <tr>
                  <td colSpan="9" className="no-assignments">
                    No assignments found
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* CREATE ASSIGNMENT MODAL */}
      {showModal && (
        <div className="assignment-modal-overlay">
          <div className="assignment-modal">

            <div className="assignment-modal-heading">
              <div>
                <h2>Create New Assignment</h2>
                <p>Assign an active campaign to an active vehicle.</p>
              </div>

              <button type="button" onClick={closeModal}>
                <X />
              </button>
            </div>

            <form onSubmit={saveAssignment}>

              <label>Select Campaign</label>
              <select
                value={form.campaign}
                onChange={(e) => setForm({
                  ...form,
                  campaign: e.target.value,
                  creativeFile: "",
                })}
                required
              >
                <option value="">Select Campaign</option>
                {campaigns.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.campaignName}
                  </option>
                ))}
              </select>

              {(() => {
                const selectedCampaign = campaigns.find(
                  (item) => item._id === form.campaign
                );
                const creatives = selectedCampaign?.creativeFiles || [];
                return creatives.length > 0 ? (
                  <>
                    <label>Select Campaign Creative</label>
                    <select
                      value={form.creativeFile}
                      onChange={(e) =>
                        setForm({ ...form, creativeFile: e.target.value })
                      }
                      required
                    >
                      <option value="">Select Creative</option>
                      {creatives.map((file) => (
                        <option key={file._id} value={file._id}>
                          {file.originalName}
                        </option>
                      ))}
                    </select>
                  </>
                ) : null;
              })()}

              <label>Select one or more vehicles (Ctrl/Command-click)</label>
              <select
                multiple
                size={5}
                value={form.vehicles}
                onChange={(e) =>
                  setForm({
                    ...form,
                    vehicles: Array.from(
                      e.target.selectedOptions,
                      (option) => option.value
                    ),
                  })
                }
                required
              >
                {vehicles.map((item) => (
                  <option key={item._id} value={item._id}>
                    {item.vehicleNumber} - {item.partnerName}
                  </option>
                ))}
              </select>

              <div className="assignment-date-fields">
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

              <label>Partner Daily Rate (₹)</label>
              <input
                type="number"
                min="0"
                step="1"
                placeholder="Enter daily earning rate"
                value={form.partnerDailyRate}
                onChange={(e) =>
                  setForm({ ...form, partnerDailyRate: e.target.value })
                }
                required
              />
              <button
                type="button"
                className="cancel-btn"
                style={{ marginTop: 6 }}
                disabled={!form.campaign}
                onClick={async () => {
                  try {
                    const res = await API.get(`/profit/suggest-rate/${form.campaign}`);
                    if (res.data.suggestedRate == null) {
                      setError(res.data.reason);
                      return;
                    }
                    setError("");
                    setForm((current) => ({ ...current, partnerDailyRate: String(res.data.suggestedRate) }));
                  } catch (err) {
                    setError(err.response?.data?.message || "Suggestion is available to admins only");
                  }
                }}
              >
                Suggest rate from campaign budget
              </button>

              {error && (
                <p className="assignment-error">{error}</p>
              )}

              <button type="submit" className="save-assignment-btn">
                Create Assignment
              </button>

            </form>
          </div>
        </div>
      )}

      {/* REPLACE ASSIGNMENT MODAL */}
      {showReplaceModal && selectedAssignment && (
        <div className="assignment-modal-overlay">
          <div className="assignment-modal">

            <div className="assignment-modal-heading">
              <div>
                <h2>Replace Vehicle</h2>
                <p>Replace the vehicle assigned to this campaign.</p>
              </div>

              <button type="button" onClick={closeReplaceModal}>
                <X />
              </button>
            </div>

            <form onSubmit={handleReplaceAssignment}>

              <label>Campaign</label>
              <input
                type="text"
                value={selectedAssignment.campaignName || ""}
                readOnly
              />

              <label>Old Vehicle</label>
              <input
                type="text"
                value={`${selectedAssignment.vehicleNumber || ""} - ${selectedAssignment.partnerName || ""}`}
                readOnly
              />

              <label>Select New Vehicle</label>
              <select
                value={replaceForm.vehicle}
                onChange={(e) =>
                  setReplaceForm({
                    ...replaceForm,
                    vehicle: e.target.value,
                  })
                }
                required
              >
                <option value="">Select New Vehicle</option>

                {vehicles
                  .filter(
                    (item) =>
                      item._id !==
                      (selectedAssignment.vehicle?._id ||
                        selectedAssignment.vehicle)
                  )
                  .map((item) => (
                    <option key={item._id} value={item._id}>
                      {item.vehicleNumber} - {item.partnerName}
                    </option>
                  ))}
              </select>

              <label>Replacement Reason</label>
              <textarea
                rows="4"
                placeholder="Enter reason for replacing this vehicle..."
                value={replaceForm.reason}
                onChange={(e) =>
                  setReplaceForm({
                    ...replaceForm,
                    reason: e.target.value,
                  })
                }
                required
              />

              {replaceError && (
                <p className="assignment-error">{replaceError}</p>
              )}

              <button
                type="submit"
                className="save-assignment-btn"
                disabled={replacing}
              >
                {replacing ? "Replacing..." : "Confirm Replacement"}
              </button>

            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default Assignments;
