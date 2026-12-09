import { useState } from "react";
import { Link } from "react-router-dom";
import { CarFront, CheckCircle2 } from "lucide-react";
import API from "../../services/api";

function PartnerRegister() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    vehicle: "",
    city: "",
    operatingZone: "",
    upiId: "",
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await API.post("/partners/register", form);
      setSuccess(res.data);
    } catch (err) {
      setError(err.response?.data?.message || "Registration failed");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{ minHeight: "100vh", background: "#f4f7fb", display: "grid", placeItems: "center", padding: 20 }}>
      <div style={{ background: "#fff", borderRadius: 16, padding: 28, width: "100%", maxWidth: 480, boxShadow: "0 12px 32px rgba(15,23,42,.08)" }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 8 }}>
          <CarFront size={26} color="#2563eb" />
          <div>
            <h2 style={{ margin: 0 }}>E-Rickshaw Partner Signup</h2>
            <p style={{ margin: 0, fontSize: 13, color: "#64748b" }}>
              Register your vehicle with eVijay Ads and earn daily on Stepney ads.
            </p>
          </div>
        </div>

        {success ? (
          <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 12, padding: 18, marginTop: 16 }}>
            <div style={{ display: "flex", alignItems: "center", gap: 8, color: "#15803d", fontWeight: 700, marginBottom: 6 }}>
              <CheckCircle2 size={20} /> Registration Submitted!
            </div>
            <p style={{ margin: "0 0 10px", fontSize: 14, color: "#166534" }}>{success.message}</p>
            <p style={{ margin: "0 0 14px", fontSize: 13, color: "#475569" }}>
              Partner ID: <strong>{success.partner?.partnerId}</strong> · Vehicle: <strong>{success.partner?.vehicle}</strong>
            </p>
            <Link to="/" style={{ color: "#2563eb", fontWeight: 700 }}>Back to Login →</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} style={{ display: "grid", gap: 10, marginTop: 16 }}>
            {error && <div style={{ color: "#b91c1c", background: "#fef2f2", padding: 10, borderRadius: 8, fontSize: 13 }}>{error}</div>}
            <input required placeholder="Full Name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} style={{ padding: 10, borderRadius: 8, border: "1px solid #cbd5e1" }} />
            <input required type="email" placeholder="Email Address" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} style={{ padding: 10, borderRadius: 8, border: "1px solid #cbd5e1" }} />
            <input required type="tel" pattern="[0-9]{10}" maxLength={10} placeholder="10-Digit Mobile Number" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} style={{ padding: 10, borderRadius: 8, border: "1px solid #cbd5e1" }} />
            <input required type="password" minLength={6} placeholder="Password (min 6 chars)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} style={{ padding: 10, borderRadius: 8, border: "1px solid #cbd5e1" }} />
            <input required placeholder="E-Rickshaw Vehicle No. (e.g. UP32AB1234)" value={form.vehicle} onChange={(e) => setForm({ ...form, vehicle: e.target.value.toUpperCase() })} style={{ padding: 10, borderRadius: 8, border: "1px solid #cbd5e1" }} />
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
              <input required placeholder="City (e.g. Lucknow)" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} style={{ padding: 10, borderRadius: 8, border: "1px solid #cbd5e1" }} />
              <input placeholder="Operating Area" value={form.operatingZone} onChange={(e) => setForm({ ...form, operatingZone: e.target.value })} style={{ padding: 10, borderRadius: 8, border: "1px solid #cbd5e1" }} />
            </div>
            <input placeholder="UPI ID for payouts (Optional)" value={form.upiId} onChange={(e) => setForm({ ...form, upiId: e.target.value })} style={{ padding: 10, borderRadius: 8, border: "1px solid #cbd5e1" }} />
            <button
              type="submit"
              disabled={saving}
              style={{ background: "#2563eb", color: "#fff", border: 0, borderRadius: 8, padding: 11, fontWeight: 700, cursor: "pointer", marginTop: 4 }}
            >
              {saving ? "Submitting…" : "Register Partner Account"}
            </button>
            <div style={{ textAlign: "center", fontSize: 13, marginTop: 6 }}>
              Already registered? <Link to="/" style={{ color: "#2563eb", fontWeight: 600 }}>Sign in</Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default PartnerRegister;
