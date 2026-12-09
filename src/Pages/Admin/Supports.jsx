
import { useEffect, useState } from "react";
import {
  Headset,
  Clock,
  CheckCircle,
  AlertCircle,
  Search,
  Plus,
  X,
  Eye,
} from "lucide-react";

import API from "../../services/api";
import "../Admin/Css/Supports.css";

const getCurrentUser = () => {
  try {
    return JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    return null;
  }
};

function Supports() {
  const currentUser = getCurrentUser();
  const canCreateTickets = [
    "admin",
    "super_admin",
    "operations_admin",
  ].includes(currentUser?.role);
  const canAssignTickets = canCreateTickets;
  const canAddInternalNotes = [
    "admin",
    "super_admin",
    "operations_admin",
    "support_staff",
  ].includes(currentUser?.role);
  const [tickets, setTickets] = useState([]);
  const [assignees, setAssignees] = useState([]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("All");
  const [showModal, setShowModal] = useState(false);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [activityMessage, setActivityMessage] = useState("");
  const [activityVisibility, setActivityVisibility] = useState("public");
  const [loading, setLoading] = useState(false);

  const [form, setForm] = useState({
    name: "",
    subject: "",
    category: "Technical",
    priority: "Medium",
    description: "",
  });

  // FETCH TICKETS FROM DATABASE
  const fetchTickets = async () => {
    try {
      setLoading(true);

      const response = await API.get("/support");

      if (response.data.success) {
        setTickets(response.data.tickets);
      }
    } catch (error) {
      console.error("Fetch tickets error:", error);

      alert(
        error.response?.data?.message ||
        "Unable to load support tickets"
      );
    } finally {
      setLoading(false);
    }
  };

  const fetchAssignees = async () => {
    try {
      const response = await API.get("/support/assignees");
      if (response.data.success) setAssignees(response.data.assignees);
    } catch (error) {
      console.error("Fetch support assignees error:", error);
      alert(
        error.response?.data?.message ||
        "Unable to load support staff"
      );
    }
  };

  useEffect(() => {
    fetchTickets();
    if (canAssignTickets) fetchAssignees();
  }, [canAssignTickets]);

  // TICKET COUNTS
  const openCount = tickets.filter(
    (t) => t.status === "Open"
  ).length;

  const progressCount = tickets.filter(
    (t) => t.status === "In Progress"
  ).length;

  const resolvedCount = tickets.filter(
    (t) => t.status === "Resolved"
  ).length;

  // SEARCH AND FILTER
  const filteredTickets = tickets.filter((ticket) => {
    const searchText = search.toLowerCase();

    const matchesSearch =
      (ticket.ticketId || "").toLowerCase().includes(searchText) ||
      ticket.name.toLowerCase().includes(searchText) ||
      ticket.subject.toLowerCase().includes(searchText);

    const matchesFilter =
      filter === "All" || ticket.status === filter;

    return matchesSearch && matchesFilter;
  });

  // CREATE TICKET
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      const response = await API.post("/support", form);

      if (response.data.success) {
        alert("Support ticket created successfully!");

        setForm({
          name: "",
          subject: "",
          category: "Technical",
          priority: "Medium",
          description: "",
        });

        setShowModal(false);
        fetchTickets();
      }
    } catch (error) {
      console.error("Create ticket error:", error);

      alert(
        error.response?.data?.message ||
        "Unable to create ticket"
      );
    }
  };

  // UPDATE STATUS
  const updateTicket = async (id, updates) => {
    try {
      const response = await API.put(`/support/${id}`, updates);

      if (response.data.success) {
        setTickets((previous) =>
          previous.map((ticket) =>
            ticket._id === id
              ? response.data.ticket
              : ticket
          )
        );

        setSelectedTicket(response.data.ticket);
      }
    } catch (error) {
      console.error("Update status error:", error);

      alert(
        error.response?.data?.message ||
        "Unable to update ticket"
      );
    }
  };

  const addTicketActivity = async (e) => {
    e.preventDefault();
    if (!selectedTicket || !activityMessage.trim()) return;

    try {
      const response = await API.post(
        `/support/${selectedTicket._id}/activity`,
        { message: activityMessage, visibility: activityVisibility }
      );
      setSelectedTicket(response.data.ticket);
      setTickets((previous) =>
        previous.map((ticket) =>
          ticket._id === selectedTicket._id ? response.data.ticket : ticket
        )
      );
      setActivityMessage("");
      setActivityVisibility("public");
    } catch (error) {
      alert(
        error.response?.data?.message ||
        "Unable to add ticket reply"
      );
    }
  };

  // FORMAT DATE
  const formatDate = (date) => {
    if (!date) return "-";

    return new Date(date).toLocaleDateString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
  };

  return (
    <div className="support-page">

      <div className="support-heading">
        <div>
          <span className="support-tag">CUSTOMER SERVICE</span>
          <h1>Support Management</h1>
          <p>Manage customer queries and support requests.</p>
        </div>

        {canCreateTickets && (
          <button
            className="support-add-btn"
            onClick={() => setShowModal(true)}
          >
            <Plus size={18} /> Create Ticket
          </button>
        )}
      </div>

      {/* SUPPORT STATISTICS */}
      <div className="support-stats">

        <div className="support-stat-card">
          <div className="support-stat-icon purple">
            <Headset size={22} />
          </div>
          <p>Total Tickets</p>
          <h2>{tickets.length}</h2>
          <span>All support requests</span>
        </div>

        <div className="support-stat-card">
          <div className="support-stat-icon orange">
            <AlertCircle size={22} />
          </div>
          <p>Open Tickets</p>
          <h2>{openCount}</h2>
          <span>Waiting for response</span>
        </div>

        <div className="support-stat-card">
          <div className="support-stat-icon blue">
            <Clock size={22} />
          </div>
          <p>In Progress</p>
          <h2>{progressCount}</h2>
          <span>Currently working</span>
        </div>

        <div className="support-stat-card">
          <div className="support-stat-icon green">
            <CheckCircle size={22} />
          </div>
          <p>Resolved Tickets</p>
          <h2>{resolvedCount}</h2>
          <span>Successfully completed</span>
        </div>

      </div>

      {/* TICKET TABLE */}
      <div className="support-table-card">

        <div className="support-table-heading">
          <div>
            <h2>Support Tickets</h2>
            <p>View and manage all customer requests.</p>
          </div>
        </div>

        <div className="support-toolbar">

          <div className="support-search">
            <Search size={18} />

            <input
              placeholder="Search ticket, name or subject..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="All">All Tickets</option>
            <option value="Open">Open</option>
            <option value="In Progress">In Progress</option>
            <option value="Resolved">Resolved</option>
          </select>

        </div>

        <div className="support-table-wrapper">

          <table className="support-table">

            <thead>
              <tr>
                <th>Ticket ID</th>
                <th>Customer</th>
                <th>Subject</th>
                <th>Category</th>
                <th>Priority</th>
                <th>Status</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>

              {loading ? (
                <tr>
                  <td colSpan="8" className="support-empty">
                    Loading tickets...
                  </td>
                </tr>
              ) : filteredTickets.length > 0 ? (
                filteredTickets.map((ticket) => (
                  <tr key={ticket._id}>

                    <td className="ticket-id">
                      {ticket.ticketId}
                    </td>

                    <td>
                      <strong>{ticket.name}</strong>
                    </td>

                    <td>{ticket.subject}</td>

                    <td>{ticket.category}</td>

                    <td>
                      <span
                        className={`priority-badge ${ticket.priority.toLowerCase()}`}
                      >
                        {ticket.priority}
                      </span>
                    </td>

                    <td>
                      <span
                        className={`ticket-status ${
                          ticket.status === "Open"
                            ? "open"
                            : ticket.status === "Resolved"
                            ? "resolved"
                            : "progress"
                        }`}
                      >
                        {ticket.status}
                      </span>
                    </td>

                    <td>{formatDate(ticket.createdAt)}</td>

                    <td>
                      <div className="support-actions">

                        <button
                          className="view-ticket-btn"
                          title="View details"
                          onClick={() => {
                            setSelectedTicket(ticket);
                            setActivityMessage("");
                            setActivityVisibility("public");
                          }}
                        >
                          <Eye size={16} />
                        </button>


                      </div>
                    </td>

                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" className="support-empty">
                    No tickets found.
                  </td>
                </tr>
              )}

            </tbody>

          </table>

        </div>
      </div>

      {/* CREATE TICKET MODAL */}
      {showModal && (
        <div className="support-modal-overlay">

          <div className="support-modal">

            <div className="support-modal-heading">
              <div>
                <h2>Create Support Ticket</h2>
                <p>Add a new customer support request.</p>
              </div>

              <button onClick={() => setShowModal(false)}>
                <X size={21} />
              </button>
            </div>

            <form onSubmit={handleSubmit}>

              <label>Customer Name</label>
              <input
                required
                placeholder="Enter customer name"
                value={form.name}
                onChange={(e) =>
                  setForm({ ...form, name: e.target.value })
                }
              />

              <label>Subject</label>
              <input
                required
                placeholder="Enter ticket subject"
                value={form.subject}
                onChange={(e) =>
                  setForm({ ...form, subject: e.target.value })
                }
              />

              <label>Category</label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value })
                }
              >
                <option>Technical</option>
                <option>Payment</option>
                <option>Installation</option>
                <option>Campaign</option>
                <option>New Ad Request</option>
                <option>Damaged Cover</option>
                <option>Removed Cover</option>
                <option>GPS Issue</option>
                <option>Vehicle Maintenance</option>
                <option>Payment Query</option>
                <option>Other</option>
              </select>

              <label>Priority</label>
              <select
                value={form.priority}
                onChange={(e) =>
                  setForm({ ...form, priority: e.target.value })
                }
              >
                <option>Low</option>
                <option>Medium</option>
                <option>High</option>
              </select>

              <label>Description</label>
              <textarea
                required
                rows="4"
                placeholder="Describe the issue..."
                value={form.description}
                onChange={(e) =>
                  setForm({ ...form, description: e.target.value })
                }
              />

              <div className="support-modal-actions">

                <button
                  type="button"
                  className="support-cancel-btn"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="support-submit-btn"
                >
                  <Plus size={17} /> Create Ticket
                </button>

              </div>

            </form>
          </div>
        </div>
      )}

      {/* TICKET DETAILS MODAL */}
      {selectedTicket && (
        <div className="support-modal-overlay">

          <div className="support-modal ticket-detail-modal">

            <div className="support-modal-heading">
              <div>
                <span className="support-tag">TICKET DETAILS</span>
                <h2>{selectedTicket.ticketId}</h2>
              </div>

              <button onClick={() => setSelectedTicket(null)}>
                <X size={21} />
              </button>
            </div>

            <div className="ticket-detail-content">

              <p>
                <strong>Customer:</strong> {selectedTicket.name}
              </p>

              <p>
                <strong>Subject:</strong> {selectedTicket.subject}
              </p>

              <p>
                <strong>Category:</strong> {selectedTicket.category}
              </p>

              <p>
                <strong>Priority:</strong> {selectedTicket.priority}
              </p>

              <p>
                <strong>Date:</strong> {formatDate(selectedTicket.createdAt)}
              </p>

              {canAssignTickets ? (
                <label className="ticket-status-label">
                  Assign to
                  <select
                    className="ticket-status-select"
                    value={selectedTicket.assignedTo?._id || ""}
                    onChange={(e) =>
                      updateTicket(selectedTicket._id, {
                        assignedTo: e.target.value || null,
                      })
                    }
                  >
                    <option value="">Unassigned</option>
                    {assignees.map((assignee) => (
                      <option key={assignee._id} value={assignee._id}>
                        {assignee.name} ({assignee.email})
                      </option>
                    ))}
                  </select>
                </label>
              ) : (
                <p>
                  <strong>Assigned to:</strong>{" "}
                  {selectedTicket.assignedTo?.name || "You"}
                </p>
              )}

              <div className="ticket-description">
                <strong>Description</strong>
                <p>{selectedTicket.description}</p>
              </div>

              <div className="ticket-description">
                <strong>Replies and notes</strong>
                {(selectedTicket.activity || []).map((entry) => (
                  <p key={entry._id}>
                    <strong>{entry.authorName}</strong>
                    {entry.visibility === "internal" && " · Internal note"}
                    {" — "}{entry.message}
                  </p>
                ))}
                {!selectedTicket.activity?.length && <p>No replies yet.</p>}
              </div>

            </div>

            {selectedTicket.status !== "Resolved" && (
              <form onSubmit={addTicketActivity}>
                <label className="ticket-status-label">
                  {activityVisibility === "internal" ? "Internal note" : "Reply"}
                </label>
                <textarea
                  rows="3"
                  maxLength="4000"
                  value={activityMessage}
                  onChange={(e) => setActivityMessage(e.target.value)}
                  placeholder="Add an update to this ticket..."
                  required
                />
                {canAddInternalNotes && (
                  <label>
                    <input
                      type="checkbox"
                      checked={activityVisibility === "internal"}
                      onChange={(e) =>
                        setActivityVisibility(
                          e.target.checked ? "internal" : "public"
                        )
                      }
                    />
                    Internal note (not visible to partner/client)
                  </label>
                )}
                <button className="support-submit-btn" type="submit">
                  Add update
                </button>
              </form>
            )}

            <label className="ticket-status-label">
              Update Status
            </label>

            <select
              className={`ticket-status-select status-control ${selectedTicket.status?.toLowerCase().replaceAll(" ", "-")}`}
              value={selectedTicket.status}
              onChange={(e) =>
                updateTicket(selectedTicket._id, { status: e.target.value })
              }
            >
              <option>Open</option>
              <option>In Progress</option>
              <option>Resolved</option>
            </select>

            <button
              className="ticket-close-btn"
              onClick={() => setSelectedTicket(null)}
            >
              Close Details
            </button>

          </div>
        </div>
      )}

    </div>
  );
}

export default Supports;
