
import { useState } from "react";
import { Mail, Lock, Eye, EyeOff, ArrowRight } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import API from "../../services/api";
import "../Auth/Css/Login.css";
import { getRoleHomePath } from "../../Utils/roleAccess";

function Login({ portalRole = "" }) {
  const navigate = useNavigate();
  const isClientLogin = portalRole === "client";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [loginMode, setLoginMode] = useState("password");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);

  const handleLogin = async (e) => {
    e.preventDefault();

    if (loginMode === "otp" && otpSent) {
      try {
        setLoading(true);
        setError("");
        const response = await API.post("/auth/otp/verify", {
          email: email.includes("@") ? email.trim() : undefined,
          phone: email.includes("@") ? undefined : email.trim(),
          otp,
        });
        const { token, refreshToken, user } = response.data;
        if (!token || !user) throw new Error("Invalid server response");
        if (portalRole && user.role !== portalRole) {
          setError("This login is only for client accounts.");
          return;
        }
        localStorage.setItem("token", token);
        if (refreshToken) localStorage.setItem("refreshToken", refreshToken);
        localStorage.setItem("user", JSON.stringify(user));
        navigate(getRoleHomePath(user.role), { replace: true });
      } catch (err) {
        setError(err.response?.data?.message || "OTP verification failed");
      } finally {
        setLoading(false);
      }
      return;
    }

    if (!email || !password) {
      setError("Please enter email and password");
      return;
    }

    try {
      setLoading(true);
      setError("");

      const response = await API.post("/auth/login", {
        email: email.trim(),
        password,
      });

      if (response.data.requiresTwoFactor) {
        setLoginMode("otp");
        setOtpSent(true);
        setOtp("");
        setError(response.data.message || "Enter the verification code sent to your email.");
        return;
      }

      const { token, refreshToken, user } = response.data;

      if (!token || !user) {
        setError("Invalid server response");
        return;
      }

      if (!["admin", "super_admin", "operations_admin", "finance_admin", "support_staff", "client", "partner"].includes(user.role)) {
        setError("You are not authorized to access this panel");
        return;
      }
      if (portalRole && user.role !== portalRole) {
        setError("This login is only for client accounts.");
        return;
      }

      localStorage.setItem("token", token);
      if (refreshToken) localStorage.setItem("refreshToken", refreshToken);
      localStorage.setItem("user", JSON.stringify(user));

      navigate(getRoleHomePath(user.role), { replace: true });

    } catch (err) {
      console.error("Login Error:", err);

      setError(
        err.response?.data?.message ||
        "Login failed. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="login-page">

      <div className="login-left">
        <div className="brand">
          <div className="brand-logo">V</div>
          <span>eVijay Ads</span>
        </div>

        <div className="welcome-content">
          <span className="tagline">
            SMART ADVERTISING NETWORK
          </span>

          <h1>
            Take Your Brand
            <br />
            Everywhere.
          </h1>

          <p>
            Connect your business with thousands of people
            through our smart E-Rickshaw advertising network.
          </p>

          <div className="stats">
            <div>
              <h2>500+</h2>
              <span>Vehicles</span>
            </div>

            <div>
              <h2>100+</h2>
              <span>Campaigns</span>
            </div>

            <div>
              <h2>24/7</h2>
              <span>Tracking</span>
            </div>
          </div>
        </div>

        <p className="left-footer">
          © 2026 eVijay Ads. All rights reserved.
        </p>
      </div>

      <div className="login-right">
        <div className="login-card">

          <div className="mobile-logo">V</div>

          <span className="welcome-small">
            {isClientLogin ? "CLIENT PORTAL" : "WELCOME BACK!"}
          </span>

          <h2>{isClientLogin ? "Client sign in" : "Sign in to your account"}</h2>

          <p className="subtitle">
            {isClientLogin ? "Sign in to view your campaigns and billing." : "Enter your details to continue."}
          </p>

          <form onSubmit={handleLogin}>
            <div className="login-options" style={{ marginBottom: 18 }}>
              <button type="button" onClick={() => { setLoginMode("password"); setOtpSent(false); }} style={{ border: 0, background: "none", color: loginMode === "password" ? "#3478df" : "#8390a5", cursor: "pointer", fontWeight: "bold" }}>Password</button>
              <button type="button" onClick={() => { setLoginMode("otp"); setOtpSent(false); }} style={{ border: 0, background: "none", color: loginMode === "otp" ? "#3478df" : "#8390a5", cursor: "pointer", fontWeight: "bold" }}>OTP</button>
            </div>

            <label>{loginMode === "otp" ? "Email or Mobile" : "Email Address"}</label>

            <div className="input-box">
              <Mail size={19} />

              <input
                type="text"
                placeholder={loginMode === "otp" ? "Email or mobile number" : "Enter your email"}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                autoComplete="username"
                required
              />
            </div>

            {loginMode === "password" ? (
              <>
                <label>Password</label>
                <div className="input-box">
                  <Lock size={19} />
                  <input
                    type={showPassword ? "text" : "password"}
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    autoComplete="current-password"
                    required
                  />
                  <span onClick={() => setShowPassword(!showPassword)} style={{ cursor: "pointer" }}>
                    {showPassword ? <EyeOff size={19} /> : <Eye size={19} />}
                  </span>
                </div>
              </>
            ) : (
              <>
                {otpSent && (
                  <>
                    <label>OTP</label>
                    <div className="input-box">
                      <Lock size={19} />
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={6}
                        placeholder="Enter 6-digit OTP"
                        value={otp}
                        onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))}
                        required
                      />
                    </div>
                  </>
                )}
                {!otpSent && (
                  <button
                    type="button"
                    className="login-btn"
                    style={{ marginTop: 8 }}
                    onClick={async () => {
                      if (!email.trim()) return setError("Enter email or mobile number");
                      try {
                        setLoading(true);
                        setError("");
                        await API.post("/auth/otp/request", email.includes("@") ? { email: email.trim() } : { phone: email.trim() });
                        setOtpSent(true);
                        setError("OTP sent. Check your email or mobile.");
                      } catch (err) {
                        setError(err.response?.data?.message || "Unable to send OTP");
                      } finally {
                        setLoading(false);
                      }
                    }}
                    disabled={loading}
                  >
                    {loading ? "Sending..." : "Send OTP"}
                  </button>
                )}
              </>
            )}

            {error && (
              <p style={{ color: "red", marginTop: "12px" }}>
                {error}
              </p>
            )}

            <div className="login-options">
              <label className="remember">
                <input type="checkbox" />
                Remember me
              </label>

              <button
                type="button"
                onClick={async () => {
                  const resetEmail = window.prompt("Enter your registered email");
                  if (!resetEmail) return;
                  try {
                    await API.post("/auth/password/reset-request", { email: resetEmail });
                    const otpValue = window.prompt("Enter the OTP sent to your email");
                    const newPassword = window.prompt("Enter new password (minimum 6 characters)");
                    if (!otpValue || !newPassword) return;
                    await API.post("/auth/password/reset", { email: resetEmail, otp: otpValue, password: newPassword });
                    setError("Password reset successfully. Please sign in.");
                  } catch (err) {
                    setError(err.response?.data?.message || "Password reset failed");
                  }
                }}
                style={{ border: 0, background: "none", color: "#3478df", cursor: "pointer" }}
              >
                Forgot password?
              </button>
            </div>

            <button
              type="submit"
              className="login-btn"
              disabled={loading}
            >
              {loading ? "Signing In..." : "Sign In"}
              <ArrowRight size={19} />
            </button>

          </form>

          <p className="login-note">
            {isClientLogin ? "Secure access to your advertiser workspace." : "Secure access to your eVijay Ads dashboard."}
          </p>
          <Link className="login-portal-link" to={isClientLogin ? "/" : "/client/login"}>
            {isClientLogin ? "Admin / Partner login" : "Client portal login"}
          </Link>
          {!isClientLogin && (
            <Link className="login-portal-link" to="/partner/register" style={{ marginTop: 8 }}>
              New driver? Register as E-Rickshaw Partner
            </Link>
          )}

        </div>
      </div>

    </div>
  );
}

export default Login;
