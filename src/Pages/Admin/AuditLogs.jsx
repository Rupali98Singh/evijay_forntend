import { useEffect, useMemo, useState } from "react";
import { ShieldCheck, Search } from "lucide-react";
import API from "../../services/api";
import "./Css/AuditLogs.css";

function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");

  useEffect(() => {
    API.get("/audit")
      .then((res) => setLogs(res.data.logs || []))
      .catch((err) => setError(err.response?.data?.message || "Unable to load audit logs"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return logs.filter(
      (l) =>
        !q ||
        `${l.action} ${l.entityType} ${l.entityId} ${l.user?.name || ""} ${l.user?.email || ""} ${l.reason || ""}`
          .toLowerCase()
          .includes(q)
    );
  }, [logs, search]);

  return (
    <div className="audit-page">
      <div className="audit-head">
        <span className="audit-label">COMPLIANCE &amp; SECURITY</span>
        <h1>Audit Logs</h1>
        <p>
          Immutable trail of sensitive actions: client updates, assignments, billing edits, payouts, and status changes.
        </p>
      </div>

      {error && <p style={{ color: "#b91c1c" }}>{error}</p>}

      <div className="audit-card">
        <div className="audit-toolbar">
          <h3>
            <ShieldCheck size={18} color="#2563eb" />
            Activity Trail ({filtered.length})
          </h3>
          <div className="audit-search">
            <Search size={16} color="#64748b" />
            <input
              placeholder="Search action, user, entity..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="audit-table-wrap">
          <table className="audit-table">
            <thead>
              <tr>
                <th>Timestamp</th>
                <th>User</th>
                <th>Action</th>
                <th>Entity</th>
                <th>Reason / Details</th>
                <th>IP</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan="6">Loading audit logs…</td></tr>}
              {!loading && filtered.length === 0 && <tr><td colSpan="6">No audit records found.</td></tr>}
              {filtered.map((log) => (
                <tr key={log._id}>
                  <td>{new Date(log.createdAt).toLocaleString("en-IN")}</td>
                  <td>
                    <strong>{log.user?.name || "System"}</strong>
                    {log.user?.role && <small style={{ display: "block", color: "#64748b" }}>{log.user.role}</small>}
                  </td>
                  <td><span className="audit-action-badge">{log.action}</span></td>
                  <td>{log.entityType} · <small>{String(log.entityId || "").slice(-8)}</small></td>
                  <td>
                    {log.reason && <div style={{ marginBottom: 4 }}>{log.reason}</div>}
                    {(log.before || log.after) && (
                      <details className="audit-details">
                        <summary>Before / After</summary>
                        <pre>
                          {JSON.stringify({ before: log.before, after: log.after }, null, 2)}
                        </pre>
                      </details>
                    )}
                  </td>
                  <td>{log.ipAddress || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export default AuditLogs;
