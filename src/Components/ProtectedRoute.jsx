import { Navigate } from "react-router-dom";
import { getRoleHomePath } from "../Utils/roleAccess";

function ProtectedRoute({ children, allowedRoles, loginPath = "/" }) {
  const token = localStorage.getItem("token");
  let user = null;
  try {
    user = JSON.parse(localStorage.getItem("user") || "null");
  } catch {
    localStorage.removeItem("user");
    localStorage.removeItem("token");
  }

  if (!token || !user) {
    return <Navigate to={loginPath} replace />;
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={getRoleHomePath(user.role)} replace />;
  }
  return children;
}

export default ProtectedRoute;