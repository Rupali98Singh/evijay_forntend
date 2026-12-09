import API from "../services/api";

export const logoutCurrentSession = async () => {
  let revoked = false;
  try {
    await API.post("/auth/logout");
    revoked = true;
  } catch (error) {
    console.error("Unable to revoke server-side sessions during logout:", error.message);
  } finally {
    localStorage.removeItem("token");
    localStorage.removeItem("refreshToken");
    localStorage.removeItem("user");
  }
  return revoked;
};
