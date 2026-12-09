import { useEffect, useState } from "react";
import { ArrowRight, Camera, LockKeyhole, Mail, Pencil, Save, ShieldCheck, UserRound, X } from "lucide-react";
import { Link } from "react-router-dom";
import API from "../services/api";
import AuthenticatedImage from "./AuthenticatedImage";
import PushNotifications from "./PushNotifications";
import "./ProfileSettings.css";

const formatRole = (profile) => {
  const role = String(profile.role || "").replaceAll("_", " ");
  const accountRole = role.replace(/\b\w/g, (letter) => letter.toUpperCase());
  if (profile.role === "client" && profile.clientRole) {
    const clientRole = String(profile.clientRole).replaceAll("_", " ");
    return `${accountRole} · ${clientRole.replace(/\b\w/g, (letter) => letter.toUpperCase())}`;
  }
  return accountRole || "—";
};

function ProfileSettings({ settings = false }) {
  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    profileImage: "",
  });
  const [savedProfile, setSavedProfile] = useState(null);
  const [editingPersonalInfo, setEditingPersonalInfo] = useState(false);
  const [passwords, setPasswords] = useState({
    currentPassword: "",
    newPassword: "",
  });
  const [emailChange, setEmailChange] = useState({
    email: "",
    currentPassword: "",
  });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [profileLoading, setProfileLoading] = useState(true);
  const [staffUsers, setStaffUsers] = useState([]);
  const [staffLoading, setStaffLoading] = useState(false);
  const [staffSaving, setStaffSaving] = useState(false);
  const [staffForm, setStaffForm] = useState({
    name: "",
    email: "",
    phone: "",
    password: "",
    role: "operations_admin",
  });
  const isClient = profile.role === "client";
  const profilePath = isClient ? "/client/profile" : "/admin/profile";

  const syncStoredUser = (updatedProfile) => {
    const storedUser = JSON.parse(localStorage.getItem("user") || "{}");
    localStorage.setItem("user", JSON.stringify({
      ...storedUser,
      name: updatedProfile.name,
      email: updatedProfile.email,
      phone: updatedProfile.phone,
      profileImage: updatedProfile.profileImage,
    }));
  };

  useEffect(() => {
    let active = true;
    API.get("/auth/profile")
      .then((res) => {
        if (active) {
          const loadedProfile = {
            ...(res.data.profile || {}),
            adminTwoFactorAvailable: res.data.adminTwoFactorAvailable,
          };
          setProfile(loadedProfile);
          setSavedProfile(loadedProfile);
          if (["admin", "super_admin"].includes(loadedProfile.role)) {
            setStaffLoading(true);
            API.get("/auth/admin/users")
              .then((response) => {
                if (active) setStaffUsers(response.data.users || []);
              })
              .catch((err) => {
                if (active) setError(err.response?.data?.message || "Unable to load staff accounts");
              })
              .finally(() => {
                if (active) setStaffLoading(false);
              });
          }
        }
      })
      .catch((err) => {
        if (active) setError(err.response?.data?.message || "Unable to load profile");
      })
      .finally(() => {
        if (active) setProfileLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const uploadImage = async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const form = new FormData();
    form.append("file", file);
    form.append("category", "other");
    setError("");
    try {
      const res = await API.post("/files/upload", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const url = res.data.downloadUrl;
      const profileResponse = await API.put("/auth/profile", { profileImage: url });
      if (profileResponse.data.token) localStorage.setItem("token", profileResponse.data.token);
      if (profileResponse.data.refreshToken) localStorage.setItem("refreshToken", profileResponse.data.refreshToken);
      setProfile((current) => ({ ...current, profileImage: url }));
      setSavedProfile((current) => ({ ...current, profileImage: url }));
      setMessage("Profile image updated successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Image upload failed");
    }
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const res = await API.put("/auth/profile", {
        name: profile.name,
        phone: profile.phone,
        profileImage: profile.profileImage,
      });
      if (res.data.token) localStorage.setItem("token", res.data.token);
      if (res.data.refreshToken) localStorage.setItem("refreshToken", res.data.refreshToken);
      const updatedProfile = res.data.profile || profile;
      setProfile(updatedProfile);
      setSavedProfile(updatedProfile);
      setEditingPersonalInfo(false);
      syncStoredUser(updatedProfile);
      setMessage("Profile details saved successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to save profile");
    } finally {
      setSaving(false);
    }
  };

  const cancelPersonalInfoEdit = () => {
    if (savedProfile) setProfile(savedProfile);
    setEditingPersonalInfo(false);
    setMessage("");
    setError("");
  };

  const saveEmail = async (event) => {
    event.preventDefault();
    const email = emailChange.email.trim().toLowerCase();
    if (email === profile.email?.toLowerCase()) {
      setError("Enter a different email address.");
      return;
    }

    setSaving(true);
    setMessage("");
    setError("");
    try {
      const res = await API.put("/auth/profile", {
        email,
        currentPassword: emailChange.currentPassword,
      });
      if (res.data.token) localStorage.setItem("token", res.data.token);
      if (res.data.refreshToken) localStorage.setItem("refreshToken", res.data.refreshToken);
      const updatedProfile = res.data.profile || { ...profile, email };
      setProfile(updatedProfile);
      syncStoredUser(updatedProfile);
      setEmailChange({ email: "", currentPassword: "" });
      setMessage("Login email changed successfully. Use the new email next time you sign in.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to change email");
    } finally {
      setSaving(false);
    }
  };

  const savePassword = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const response = await API.put("/auth/profile", passwords);
      if (response.data.token) localStorage.setItem("token", response.data.token);
      if (response.data.refreshToken) localStorage.setItem("refreshToken", response.data.refreshToken);
      setPasswords({ currentPassword: "", newPassword: "" });
      setMessage("Password changed successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to change password");
    } finally {
      setSaving(false);
    }
  };

  const toggleAdminTwoFactor = async () => {
    const currentPassword = window.prompt("Enter your current password to confirm this security change:");
    if (!currentPassword) return;
    setSaving(true);
    setMessage("");
    setError("");
    try {
      const enabled = !profile.adminTwoFactorEnabled;
      const response = await API.put("/auth/admin/2fa", { enabled, currentPassword });
      if (response.data.token) localStorage.setItem("token", response.data.token);
      if (response.data.refreshToken) localStorage.setItem("refreshToken", response.data.refreshToken);
      setProfile((current) => ({ ...current, adminTwoFactorEnabled: response.data.enabled }));
      setMessage(response.data.message);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update two-factor login");
    } finally {
      setSaving(false);
    }
  };

  const createStaffUser = async (event) => {
    event.preventDefault();
    setStaffSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await API.post("/auth/admin/users", staffForm);
      setStaffUsers((current) => [response.data.user, ...current]);
      setStaffForm({
        name: "",
        email: "",
        phone: "",
        password: "",
        role: "operations_admin",
      });
      setMessage("Staff account created successfully.");
    } catch (err) {
      setError(err.response?.data?.message || "Unable to create staff account");
    } finally {
      setStaffSaving(false);
    }
  };

  const changeStaffStatus = async (staffUser) => {
    const status = staffUser.status === "active" ? "inactive" : "active";
    if (!window.confirm(`${status === "inactive" ? "Deactivate" : "Activate"} ${staffUser.email}?`)) return;
    try {
      const response = await API.put(`/auth/admin/users/${staffUser._id}/status`, { status });
      setStaffUsers((current) => current.map((item) =>
        item._id === staffUser._id ? { ...item, ...response.data.user } : item
      ));
    } catch (err) {
      setError(err.response?.data?.message || "Unable to update staff account");
    }
  };

  const revokeStaffSessions = async (staffUser) => {
    if (!window.confirm(`Sign out all active sessions for ${staffUser.email}?`)) return;
    try {
      await API.post(`/auth/users/${staffUser._id}/sessions/revoke`);
      setMessage(`Sessions revoked for ${staffUser.email}.`);
    } catch (err) {
      setError(err.response?.data?.message || "Unable to revoke staff sessions");
    }
  };

  if (settings) {
    return (
      <div className="account-settings-page">
        <header className="account-settings-hero">
          <div>
            <span>ACCOUNT CONTROL CENTER</span>
            <h1>Settings</h1>
            <p>Manage your account preferences, security and notifications.</p>
          </div>
          <div className="profile-settings-secure"><ShieldCheck size={17} /> Private & secure</div>
        </header>

        {error && <p className="profile-error" role="alert">{error}</p>}

        {profileLoading ? (
          <div className="account-settings-loading">Loading your settings…</div>
        ) : (
          <div className="account-settings-layout">
            <section className="account-settings-identity">
              <span className="account-settings-section-label">SIGNED-IN ACCOUNT</span>
              {profile.profileImage ? (
                <AuthenticatedImage className="account-settings-avatar" src={profile.profileImage} alt={profile.name || "Profile"} />
              ) : (
                <div className="account-settings-avatar">{(profile.name || "U").charAt(0).toUpperCase()}</div>
              )}
              <h2>{profile.name || "Account"}</h2>
              <p>{profile.email || "Email not available"}</p>
              {profile.phone && <p>{profile.phone}</p>}
              <span className={`account-settings-status ${profile.status === "active" ? "active" : ""}`}>
                {profile.status || "Account"}
              </span>
              <Link className="account-settings-link" to={profilePath}>
                Manage profile <ArrowRight size={16} />
              </Link>
            </section>

            <div className="account-settings-content">
              <section className="account-settings-security">
                <div className="account-settings-security-icon"><LockKeyhole size={20} /></div>
                <div className="account-settings-security-copy">
                  <span className="account-settings-section-label">LOGIN & SECURITY</span>
                  <h2>Keep your account protected</h2>
                  <p>
                    {isClient
                      ? "Change your login email or password from My Profile. Your current password is required to confirm these changes."
                      : "Review your profile and update your password whenever your sign-in details need changing."}
                  </p>
                  {isClient ? (
                    <Link to={`${profilePath}#security`} className="account-settings-text-link">
                      Go to profile security <ArrowRight size={15} />
                    </Link>
                  ) : (
                    <span className="account-settings-password-note">Password change is available below.</span>
                  )}
                </div>
              </section>

              {!isClient && (
                <form className="profile-security-card account-settings-password" onSubmit={savePassword}>
                  <div className="profile-card-heading">
                    <div className="profile-card-heading-icon"><LockKeyhole size={18} /></div>
                    <div><h3>Password & Security</h3><p>Confirm your current password before choosing a new one.</p></div>
                  </div>
                  <div className="profile-security-grid">
                    <div className="profile-field">
                      <label>Current Password</label>
                      <input type="password" autoComplete="current-password" value={passwords.currentPassword} onChange={(event) => setPasswords({ ...passwords, currentPassword: event.target.value })} required />
                    </div>
                    <div className="profile-field">
                      <label>New Password</label>
                      <input type="password" autoComplete="new-password" minLength="6" value={passwords.newPassword} onChange={(event) => setPasswords({ ...passwords, newPassword: event.target.value })} required />
                    </div>
                  </div>
                  <div className="profile-actions">
                    <button className="profile-save-btn" type="submit" disabled={saving}>{saving ? "Updating…" : "Change Password"}</button>
                  </div>
                </form>
              )}

              {profile.adminTwoFactorAvailable && ["admin", "super_admin", "operations_admin", "finance_admin", "support_staff"].includes(profile.role) && (
                <section className="profile-security-card">
                  <div className="profile-card-heading">
                    <div className="profile-card-heading-icon"><ShieldCheck size={18} /></div>
                    <div>
                      <h3>Admin two-factor login</h3>
                      <p>Require an email verification code after your password at sign-in.</p>
                    </div>
                  </div>
                  <div className="profile-actions">
                    <span>{profile.adminTwoFactorEnabled ? "Enabled" : "Disabled"}</span>
                    <button className="profile-save-btn" type="button" disabled={saving} onClick={toggleAdminTwoFactor}>
                      {profile.adminTwoFactorEnabled ? "Disable 2FA" : "Enable 2FA"}
                    </button>
                  </div>
                </section>
              )}

              {["admin", "super_admin"].includes(profile.role) && (
                <section className="profile-security-card">
                  <div className="profile-card-heading">
                    <div className="profile-card-heading-icon"><UserRound size={18} /></div>
                    <div><h3>Staff accounts</h3><p>Create operations, finance and support users.</p></div>
                  </div>
                  <form onSubmit={createStaffUser}>
                    <div className="profile-security-grid">
                      <div className="profile-field">
                        <label>Name</label>
                        <input required value={staffForm.name} onChange={(event) => setStaffForm({ ...staffForm, name: event.target.value })} />
                      </div>
                      <div className="profile-field">
                        <label>Email</label>
                        <input required type="email" value={staffForm.email} onChange={(event) => setStaffForm({ ...staffForm, email: event.target.value })} />
                      </div>
                      <div className="profile-field">
                        <label>Phone</label>
                        <input required value={staffForm.phone} onChange={(event) => setStaffForm({ ...staffForm, phone: event.target.value })} />
                      </div>
                      <div className="profile-field">
                        <label>Temporary password</label>
                        <input required type="password" minLength="8" autoComplete="new-password" value={staffForm.password} onChange={(event) => setStaffForm({ ...staffForm, password: event.target.value })} />
                      </div>
                      <div className="profile-field">
                        <label>Role</label>
                        <select value={staffForm.role} onChange={(event) => setStaffForm({ ...staffForm, role: event.target.value })}>
                          <option value="operations_admin">Operations Admin</option>
                          <option value="finance_admin">Finance Admin</option>
                          <option value="support_staff">Support Staff</option>
                        </select>
                      </div>
                    </div>
                    <div className="profile-actions">
                      <button className="profile-save-btn" type="submit" disabled={staffSaving}>
                        {staffSaving ? "Creating…" : "Create staff account"}
                      </button>
                    </div>
                  </form>
                  {staffLoading ? <p>Loading staff accounts…</p> : (
                    <div className="profile-staff-list">
                      {staffUsers.map((staffUser) => (
                        <div className="profile-staff-row" key={staffUser._id}>
                          <span><strong>{staffUser.name}</strong><small>{staffUser.email} · {staffUser.role.replaceAll("_", " ")}</small></span>
                          <div>
                            <button type="button" onClick={() => revokeStaffSessions(staffUser)}>Revoke sessions</button>
                            <button type="button" onClick={() => changeStaffStatus(staffUser)}>
                              {staffUser.status === "active" ? "Deactivate" : "Activate"}
                            </button>
                          </div>
                        </div>
                      ))}
                      {!staffUsers.length && <p>No staff accounts yet.</p>}
                    </div>
                  )}
                </section>
              )}

              <PushNotifications />

              <section className="account-settings-tip">
                <div><ShieldCheck size={17} /></div>
                <p><strong>Security tip</strong> Never share your password or one-time login codes with anyone.</p>
              </section>
            </div>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="profile-settings-page">
      <div className="profile-settings-heading">
        <div>
          <span className="profile-settings-eyebrow">YOUR ACCOUNT</span>
          <h1>My Profile</h1>
          <p>Update your personal details and keep your sign-in secure.</p>
        </div>
        <div className="profile-settings-secure"><ShieldCheck size={17} /> Secure account</div>
      </div>
      <div className="profile-settings-grid">
        <div className="profile-image-card">
          {profile.profileImage ? (
            <AuthenticatedImage className="profile-large-avatar" src={profile.profileImage} alt={profile.name || "Profile"} />
          ) : (
            <div className="profile-large-avatar">{(profile.name || "U").charAt(0).toUpperCase()}</div>
          )}
          <strong>{profile.name || "User"}</strong>
          <span>{profile.email || "Registered account"}</span>
          {profile.status === "active" && <span className="profile-active-status">Active account</span>}
          <label className="profile-upload-btn">
            <Camera size={15} />
            Change Photo
            <input type="file" accept="image/jpeg,image/png,image/webp" onChange={uploadImage} hidden />
          </label>
        </div>
        <form className="profile-form-card" onSubmit={saveProfile}>
          <div className="profile-personal-heading">
            <div className="profile-card-heading">
              <div className="profile-card-heading-icon"><UserRound size={18} /></div>
              <div><h3>Personal Information</h3><p>Review and update your contact details.</p></div>
            </div>
            {!editingPersonalInfo && (
              <button
                type="button"
                className="profile-edit-btn"
                onClick={() => setEditingPersonalInfo(true)}
              >
                <Pencil size={14} /> Edit Details
              </button>
            )}
          </div>
          <div className="profile-form-grid">
            <div className="profile-field">
              <label>Full Name</label>
              <input value={profile.name || ""} onChange={(event) => setProfile({ ...profile, name: event.target.value })} readOnly={!editingPersonalInfo} required />
            </div>
            <div className="profile-field">
              <label>Phone Number</label>
              <input value={profile.phone || ""} onChange={(event) => setProfile({ ...profile, phone: event.target.value })} readOnly={!editingPersonalInfo} required />
            </div>
            <div className="profile-field" style={{ gridColumn: "1 / -1" }}>
              <label>Email Address</label>
              <input value={profile.email || ""} disabled />
            </div>
            <div className="profile-field" style={{ gridColumn: "1 / -1" }}>
              <label>Account Role</label>
              <input value={formatRole(profile)} disabled />
            </div>
          </div>
          {editingPersonalInfo && (
            <div className="profile-actions">
              <button className="profile-cancel-btn" type="button" onClick={cancelPersonalInfoEdit} disabled={saving}><X size={15} />Cancel</button>
              <button className="profile-save-btn" type="submit" disabled={saving}><Save size={16} />{saving ? "Saving…" : "Save Changes"}</button>
            </div>
          )}
        </form>
        {isClient && (
          <form className="profile-security-card" id="security" onSubmit={saveEmail}>
            <div className="profile-card-heading">
              <div className="profile-card-heading-icon"><Mail size={18} /></div>
              <div><h3>Change Login Email</h3><p>Your new email will be used the next time you sign in.</p></div>
            </div>
            <p className="profile-current-email">Current email <strong>{profile.email}</strong></p>
            <div className="profile-security-grid">
              <div className="profile-field">
                <label>New Email Address</label>
                <input
                  type="email"
                  value={emailChange.email}
                  onChange={(event) => setEmailChange({ ...emailChange, email: event.target.value })}
                  placeholder={profile.email || "Enter new email"}
                  autoComplete="email"
                  required
                />
              </div>
              <div className="profile-field">
                <label>Current Password</label>
                <input
                  type="password"
                  value={emailChange.currentPassword}
                  onChange={(event) => setEmailChange({ ...emailChange, currentPassword: event.target.value })}
                  autoComplete="current-password"
                  required
                />
              </div>
            </div>
            <div className="profile-actions">
              <button className="profile-save-btn" type="submit" disabled={saving}>{saving ? "Updating…" : "Update Email"}</button>
            </div>
          </form>
        )}
        {isClient && (
          <form className="profile-security-card" onSubmit={savePassword}>
            <div className="profile-card-heading">
              <div className="profile-card-heading-icon"><LockKeyhole size={18} /></div>
              <div><h3>Password & Security</h3><p>Confirm your current password before choosing a new one.</p></div>
            </div>
            <div className="profile-security-grid">
              <div className="profile-field">
                <label>Current Password</label>
                <input type="password" autoComplete="current-password" value={passwords.currentPassword} onChange={(event) => setPasswords({ ...passwords, currentPassword: event.target.value })} required />
              </div>
              <div className="profile-field">
                <label>New Password</label>
                <input type="password" autoComplete="new-password" minLength="6" value={passwords.newPassword} onChange={(event) => setPasswords({ ...passwords, newPassword: event.target.value })} required />
              </div>
            </div>
            <div className="profile-actions">
              <button className="profile-save-btn" type="submit" disabled={saving}>{saving ? "Updating…" : "Change Password"}</button>
            </div>
          </form>
        )}
      </div>
      {message && <p className="profile-message">{message}</p>}
      {error && <p className="profile-error">{error}</p>}
    </div>
  );
}

export default ProfileSettings;
