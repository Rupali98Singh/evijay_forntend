
import { useCallback, useEffect, useState } from "react";
import {
  Search, Plus, Users, Mail, Phone,
  X, Building2, Trash2, Pencil, KeyRound, UserPlus
} from "lucide-react";

import API from "../../services/api";
import AuthenticatedImage from "../../Components/AuthenticatedImage";
import "../Admin/Css/Clients.css";

const initialForm = {
  name: "",
  companyName: "",
  email: "",
  phone: "",
  billingAddress: "",
  gstin: "",
  password: "",
};

function Clients() {
  const [clients, setClients] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [updatingStatusId, setUpdatingStatusId] = useState(null);
  const [form, setForm] = useState(initialForm);
  const [usersClient, setUsersClient] = useState(null);
  const [clientUsers, setClientUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSaving, setUserSaving] = useState(false);
  const [userForm, setUserForm] = useState({ name: "", email: "", phone: "", password: "", clientRole: "viewer" });
  const [temporaryPassword, setTemporaryPassword] = useState("");
  const [logoFile, setLogoFile] = useState(null);

  // GET ALL CLIENTS
  const fetchClients = useCallback(async () => {
    try {
      setLoading(true);
      setError("");

      const response = await API.get("/clients");
      setClients(response.data.clients || []);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to load clients");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(fetchClients);
  }, [fetchClients]);

  // OPEN ADD MODAL
  const openAddModal = () => {
    setEditingId(null);
    setForm(initialForm);
    setLogoFile(null);
    setShowModal(true);
  };

  // OPEN EDIT MODAL
  const openEditModal = (client) => {
    setEditingId(client._id);

    setForm({
      name: client.name || "",
      companyName: client.companyName || "",
      email: client.email || "",
      phone: client.phone || "",
      billingAddress: client.billingAddress || client.address || "",
      gstin: client.gstin || "",
      password: "",
    });

    setShowModal(true);
    setLogoFile(null);
  };

  // CLOSE MODAL
  const closeModal = () => {
    setShowModal(false);
    setEditingId(null);
    setForm(initialForm);
    setLogoFile(null);
  };

  // ADD OR UPDATE CLIENT
  const handleSaveClient = async (e) => {
    e.preventDefault();

    let savedClientId = editingId;
    try {
      setSaving(true);

      let response;
      if (editingId) {
        response = await API.put(`/clients/${editingId}`, form);
      } else {
        if (form.password.length < 8) {
          alert("Client login password must be at least 8 characters.");
          return;
        }
        response = await API.post("/clients", form);
      }
      savedClientId = response.data.client?._id || savedClientId;

      if (logoFile) {
        const fileData = new FormData();
        fileData.append("file", logoFile);
        fileData.append("category", "client_logo");
        fileData.append("clientId", savedClientId);
        await API.post("/files/upload", fileData, {
          headers: { "Content-Type": "multipart/form-data" },
        });
      }

      closeModal();
      await fetchClients();
      alert(editingId ? "Client updated successfully!" : "Client and client login created successfully.");
    } catch (err) {
      const message = err.response?.data?.message || "Unable to save client";
      if (savedClientId) {
        closeModal();
        await fetchClients();
        alert(`Client saved, but its logo could not be uploaded: ${message}`);
      } else {
        alert(message);
      }
    } finally {
      setSaving(false);
    }
  };

  const openClientUsers = async (client) => {
    setUsersClient(client);
    setClientUsers([]);
    setTemporaryPassword("");
    setUserForm({ name: "", email: "", phone: "", password: "", clientRole: "viewer" });
    setUsersLoading(true);
    try {
      const response = await API.get(`/clients/${client._id}/users`);
      setClientUsers(response.data.users || []);
    } catch (err) {
      setUsersClient(null);
      alert(err.response?.data?.message || "Unable to load client login users");
    } finally {
      setUsersLoading(false);
    }
  };

  const closeClientUsers = () => {
    setUsersClient(null);
    setTemporaryPassword("");
  };

  const handleAddClientUser = async (event) => {
    event.preventDefault();
    setUserSaving(true);
    setTemporaryPassword("");
    try {
      const response = await API.post(`/clients/${usersClient._id}/users`, userForm);
      setClientUsers((current) => [response.data.user, ...current]);
      setUserForm({ name: "", email: "", phone: "", password: "", clientRole: "viewer" });
    } catch (err) {
      alert(err.response?.data?.message || "Unable to create client login user");
    } finally {
      setUserSaving(false);
    }
  };

  const resetClientUserPassword = async (user) => {
    if (!window.confirm(`Create a temporary password for ${user.email}?`)) return;
    setTemporaryPassword("");
    try {
      const response = await API.post(`/clients/${usersClient._id}/users/${user._id}/reset-password`);
      setTemporaryPassword(`${response.data.user.email}: ${response.data.temporaryPassword}`);
    } catch (err) {
      alert(err.response?.data?.message || "Unable to reset client login password");
    }
  };

  // CHANGE CLIENT STATUS
  const handleStatusChange = async (client, newStatus) => {
    if ((client.status || "active") === newStatus) return;

    try {
      setUpdatingStatusId(client._id);

      const response = await API.put(`/clients/${client._id}`, {
        status: newStatus
      });

      setClients((prev) =>
        prev.map((item) =>
          item._id === client._id
            ? { ...item, ...response.data.client }
            : item
        )
      );

      alert(`Client status changed to ${newStatus.toUpperCase()}`);
    } catch (err) {
      alert(err.response?.data?.message || "Unable to update client status");
    } finally {
      setUpdatingStatusId(null);
    }
  };

  // DELETE CLIENT
  const deleteClient = async (id) => {
    if (!window.confirm("Are you sure you want to delete this client?")) {
      return;
    }

    try {
      await API.delete(`/clients/${id}`);

      setClients((prev) =>
        prev.filter((client) => client._id !== id)
      );

      alert("Client deleted successfully!");
    } catch (err) {
      alert(err.response?.data?.message || "Unable to delete client");
    }
  };

  // SEARCH AND FILTER
  const filteredClients = clients.filter((client) => {
    const matchesSearch =
      `${client.name} ${client.companyName} ${client.email}`
        .toLowerCase()
        .includes(search.toLowerCase());

    const matchesFilter =
      filter === "All" || (client.status || "active") === filter;

    return matchesSearch && matchesFilter;
  });

  const activeClients = clients.filter(
    (client) => (client.status || "active") === "active"
  ).length;

  const inactiveClients = clients.filter(
    (client) => client.status === "inactive"
  ).length;

  return (
    <div className="clients-page">

      <div className="clients-heading">
        <div>
          <span className="clients-eyebrow">MANAGEMENT</span>
          <h1>Clients Management</h1>
          <p>Manage your advertising clients and their accounts.</p>
        </div>

        <button className="add-client-btn" onClick={openAddModal}>
          <Plus size={19} /> Add New Client
        </button>
      </div>

      {/* CLIENT STATISTICS */}
      <div className="client-stats">

        <div className="client-stat-card">
          <div className="client-stat-icon blue">
            <Users size={22} />
          </div>
          <div>
            <span>Total Clients</span>
            <h2>{loading ? "..." : clients.length}</h2>
          </div>
        </div>

        <div className="client-stat-card">
          <div className="client-stat-icon green">
            <Users size={22} />
          </div>
          <div>
            <span>Active Clients</span>
            <h2>{loading ? "..." : activeClients}</h2>
          </div>
        </div>

        <div className="client-stat-card">
          <div className="client-stat-icon orange">
            <Building2 size={22} />
          </div>
          <div>
            <span>Inactive Clients</span>
            <h2>{loading ? "..." : inactiveClients}</h2>
          </div>
        </div>

      </div>

      {/* CLIENTS TABLE */}
      <div className="clients-table-panel">

        <div className="clients-toolbar">
          <div>
            <h3>All Clients</h3>
            <p>View and manage all registered clients.</p>
          </div>

          <div className="client-filters">

            <div className="client-search">
              <Search size={18} />
              <input
                type="text"
                placeholder="Search clients..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
            >
              <option value="All">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>

          </div>
        </div>

        <div className="clients-table-wrap">
          <table className="clients-table">

            <thead>
              <tr>
                <th>CLIENT</th>
                <th>CONTACT DETAILS</th>
                <th>CAMPAIGNS</th>
                <th>STATUS</th>
                <th>ACTION</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="5" className="no-clients">
                    Loading clients...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="5" className="no-clients">
                    {error}
                  </td>
                </tr>
              ) : filteredClients.map((client) => (
                <tr key={client._id}>

                  <td>
                    <div className="client-name-cell">
                      <div className="client-avatar">
                        {client.logo ? (
                          <AuthenticatedImage src={client.logo} alt={`${client.companyName} logo`} />
                        ) : (
                          client.name?.charAt(0).toUpperCase()
                        )}
                      </div>

                      <div>
                        <strong>{client.name}</strong>
                        <span>{client.companyName} {client.clientId ? `· ${client.clientId}` : ""}</span>
                      </div>
                    </div>
                  </td>

                  <td>
                    <div className="contact-cell">
                      <span>
                        <Mail size={14} /> {client.email}
                      </span>

                      <span>
                        <Phone size={14} /> {client.phone}
                      </span>
                    </div>
                  </td>

                  <td>
                    <strong>{client.campaignCount || 0}</strong> Campaigns
                  </td>

                  <td>
                    <select
                      className={`client-status-select status-control ${(client.status || "active")}`}
                      value={client.status || "active"}
                      disabled={updatingStatusId === client._id}
                      onChange={(e) =>
                        handleStatusChange(client, e.target.value)
                      }
                    >
                      <option value="active">Active</option>
                      <option value="inactive">Inactive</option>
                    </select>
                  </td>

                  <td>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <button
                        className="client-action-btn client-users-btn"
                        title="Manage client portal users"
                        onClick={() => openClientUsers(client)}
                      >
                        <Users size={17} />
                      </button>
                      <button
                        className="client-action-btn"
                        title="Edit client"
                        onClick={() => openEditModal(client)}
                        style={{ color: "#3478df" }}
                      >
                        <Pencil size={17} />
                      </button>

                      <button
                        className="client-action-btn"
                        title="Delete client"
                        onClick={() => deleteClient(client._id)}
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </td>

                </tr>
              ))}

              {!loading && !error && filteredClients.length === 0 && (
                <tr>
                  <td colSpan="5" className="no-clients">
                    No clients found.
                  </td>
                </tr>
              )}

            </tbody>
          </table>
        </div>

        <div className="clients-footer">
          Showing {filteredClients.length} of {clients.length} clients
        </div>

      </div>

      {/* ADD / EDIT MODAL */}
      {showModal && (
        <div
          className="client-modal-overlay"
          onClick={closeModal}
        >
          <div
            className="client-modal"
            onClick={(e) => e.stopPropagation()}
          >

            <div className="modal-heading">
              <div>
                <h2>{editingId ? "Edit Client" : "Add New Client"}</h2>
                <p>Enter the client's details below.</p>
              </div>

              <button type="button" onClick={closeModal}>
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSaveClient}>

              <label>Client Name</label>
              <input
                required
                placeholder="Enter client name"
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
              />

              <label>Company Name</label>
              <input
                required
                placeholder="Enter company name"
                value={form.companyName}
                onChange={(e) =>
                  setForm({ ...form, companyName: e.target.value })
                }
              />

              <label>Email Address</label>
              <input
                required
                type="email"
                placeholder="Enter email address"
                value={form.email}
                onChange={(e) =>
                  setForm({ ...form, email: e.target.value })
                }
              />

              <label>Phone Number</label>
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

              <label>Billing Address (Optional)</label>
              <input
                placeholder="Enter billing address"
                value={form.billingAddress}
                onChange={(e) =>
                  setForm({ ...form, billingAddress: e.target.value })
                }
              />

              <label>GSTIN (Optional)</label>
              <input
                placeholder="Enter GSTIN"
                value={form.gstin}
                onChange={(e) => setForm({ ...form, gstin: e.target.value.toUpperCase() })}
              />

              <label>Company Logo (Optional)</label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={(event) => setLogoFile(event.target.files?.[0] || null)}
              />

              {!editingId && (
                <>
                  <label>Client Login Password</label>
                  <input
                    required
                    type="password"
                    minLength="8"
                    autoComplete="new-password"
                    placeholder="At least 8 characters"
                    value={form.password}
                    onChange={(e) => setForm({ ...form, password: e.target.value })}
                  />
                  <small className="client-password-hint">The primary client login uses this email and password.</small>
                </>
              )}

              <div className="modal-actions">
                <button
                  type="button"
                  className="cancel-btn"
                  onClick={closeModal}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="save-client-btn"
                  disabled={saving}
                >
                  {saving
                    ? "Please wait..."
                    : editingId
                      ? "Update Client"
                      : "Save Client"}
                </button>
              </div>

            </form>
          </div>
        </div>
      )}

      {usersClient && (
        <div className="client-modal-overlay" onClick={closeClientUsers}>
          <div className="client-modal portal-users-modal" onClick={(event) => event.stopPropagation()}>
            <div className="modal-heading">
              <div>
                <h2>Client Portal Users</h2>
                <p>{usersClient.companyName} · {usersClient.clientId || usersClient.email}</p>
              </div>
              <button type="button" onClick={closeClientUsers}><X size={21} /></button>
            </div>

            {temporaryPassword && (
              <div className="temporary-client-password" role="status">
                <strong>Share this temporary password securely:</strong>
                <code>{temporaryPassword}</code>
              </div>
            )}

            <div className="client-user-list">
              {usersLoading ? <p className="client-user-empty">Loading users...</p> : clientUsers.length === 0 ? (
                <p className="client-user-empty">No client login users found.</p>
              ) : clientUsers.map((user) => (
                <div className="client-user-row" key={user._id}>
                  <div className="client-user-avatar">{(user.name || "C").charAt(0).toUpperCase()}</div>
                  <div className="client-user-details">
                    <strong>{user.name}</strong>
                    <span>{user.email} · {user.clientRole || "viewer"}</span>
                  </div>
                  <span className={`client-user-status ${user.status}`}>{user.status}</span>
                  <button type="button" className="client-reset-password-btn" title="Reset password" onClick={() => resetClientUserPassword(user)} disabled={user.status !== "active"}>
                    <KeyRound size={15} />
                  </button>
                </div>
              ))}
            </div>

            <form className="client-user-form" onSubmit={handleAddClientUser}>
              <h3><UserPlus size={17} /> Add Portal User</h3>
              <div className="client-user-form-grid">
                <input required placeholder="Full name" value={userForm.name} onChange={(event) => setUserForm({ ...userForm, name: event.target.value })} />
                <input required type="email" placeholder="Email address" value={userForm.email} onChange={(event) => setUserForm({ ...userForm, email: event.target.value })} />
                <input required type="tel" placeholder="Phone number" value={userForm.phone} onChange={(event) => setUserForm({ ...userForm, phone: event.target.value })} />
                <input required type="password" minLength="8" autoComplete="new-password" placeholder="Password (8+ characters)" value={userForm.password} onChange={(event) => setUserForm({ ...userForm, password: event.target.value })} />
                <select value={userForm.clientRole} onChange={(event) => setUserForm({ ...userForm, clientRole: event.target.value })}>
                  <option value="owner">Client Owner</option>
                  <option value="campaign_manager">Campaign Manager</option>
                  <option value="viewer">Reporting Viewer</option>
                </select>
                <button type="submit" className="save-client-btn" disabled={userSaving}>{userSaving ? "Creating..." : "Create Login"}</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}

export default Clients;
