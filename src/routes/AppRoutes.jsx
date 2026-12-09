
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import Login from "../Pages/Auth/Login";
import AdminLayout from "../LayOuts/AdminLayOut";
import PartnerDashboard from "../LayOuts/PartnerDashboard";

// Admin Pages
import DashBoard from "../Pages/Admin/DashBoard";
import Clients from "../Pages/Admin/Clients";
import Partners from "../Pages/Admin/Partners";
import Vehicles from "../Pages/Admin/Vehicles";
import Campaigns from "../Pages/Admin/Campaigns";
import Assignments from "../Pages/Admin/Assignments";
import AdRequests from "../Pages/Admin/AdRequests";
import Earnings from "../Pages/Admin/Earnings";
import Payments from "../Pages/Admin/Payments";
import Supports from "../Pages/Admin/Supports";
import Profit from "../Pages/Admin/Profit";
import AuditLogs from "../Pages/Admin/AuditLogs";
import QrAnalytics from "../Pages/Shared/QrAnalytics";
import QrScanLanding from "../Pages/Public/QrScanLanding";
import PartnerRegister from "../Pages/Public/PartnerRegister";
import ClientLayout from "../LayOuts/ClientLayOut";
import ClientDashboard from "../Pages/Client/DashBoard";
import MyCampaigns from "../Pages/Client/MyCampaigns";
import MyVehicles from "../Pages/Client/MyVehicles";
import Billing from "../Pages/Client/Billing";
import Reports from "../Pages/Client/Reports";
import CampaignROI from "../Pages/Client/CampaignROI";
import ProtectedRoute from "../Components/ProtectedRoute";
import ProfileSettings from "../Components/ProfileSettings";
import { ADMIN_ROLES, ADMIN_ROUTE_ACCESS } from "../Utils/roleAccess";

const adminPage = (path, element) => (
  <ProtectedRoute allowedRoles={ADMIN_ROUTE_ACCESS[path]}>
    {element}
  </ProtectedRoute>
);

function AppRoutes() {
  return (
    <BrowserRouter>
      <Routes>

        {/* LOGIN & PUBLIC ROUTES */}
        <Route path="/" element={<Login />} />
        <Route path="/client/login" element={<Login portalRole="client" />} />
        <Route path="/partner/register" element={<PartnerRegister />} />
        <Route path="/q/:code" element={<QrScanLanding />} />

        {/* ADMIN ROUTES */}
        <Route path="/admin" element={<ProtectedRoute allowedRoles={ADMIN_ROLES}><AdminLayout /></ProtectedRoute>}>
          <Route index element={adminPage("/admin", <DashBoard />)} />
          <Route path="clients" element={adminPage("/admin/clients", <Clients />)} />
          <Route path="vehicles" element={adminPage("/admin/vehicles", <Vehicles />)} />
          <Route path="partners" element={adminPage("/admin/partners", <Partners />)} />
          <Route path="campaigns" element={adminPage("/admin/campaigns", <Campaigns />)} />
          <Route path="assignments" element={adminPage("/admin/assignments", <Assignments />)} />
          <Route path="ad-requests" element={adminPage("/admin/ad-requests", <AdRequests />)} />
          <Route path="earnings" element={adminPage("/admin/earnings", <Earnings />)} />
          <Route path="payments" element={adminPage("/admin/payments", <Payments />)} />
          <Route path="profit" element={adminPage("/admin/profit", <Profit />)} />
          <Route path="qr-analytics" element={adminPage("/admin/qr-analytics", <QrAnalytics />)} />
          <Route path="audit" element={adminPage("/admin/audit", <AuditLogs />)} />
          <Route path="support" element={adminPage("/admin/support", <Supports />)} />
          <Route path="profile" element={adminPage("/admin/profile", <ProfileSettings />)} />
          <Route path="settings" element={adminPage("/admin/settings", <ProfileSettings settings />)} />
        </Route>

        {/* PARTNER ROUTE */}
        <Route
          path="/partner"
          element={<ProtectedRoute allowedRoles={["partner"]}><PartnerDashboard /></ProtectedRoute>}
        />

        <Route path="/client" element={<ProtectedRoute allowedRoles={["client"]} loginPath="/client/login"><ClientLayout /></ProtectedRoute>}>
          <Route index element={<ClientDashboard />} />
          <Route path="campaigns" element={<MyCampaigns />} />
          <Route path="vehicles" element={<MyVehicles />} />
          <Route path="qr-reports" element={<QrAnalytics />} />
          <Route path="roi" element={<CampaignROI />} />
          <Route path="billing" element={<Billing />} />
          <Route path="reports" element={<Reports />} />
          <Route path="profile" element={<ProfileSettings />} />
          <Route path="settings" element={<ProfileSettings settings />} />
        </Route>

        {/* INVALID ROUTE */}
        <Route
          path="*"
          element={<Navigate to="/" replace />}
        />

      </Routes>
    </BrowserRouter>
  );
}

export default AppRoutes;
