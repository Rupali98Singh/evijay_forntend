const FULL_ADMIN_ROLES = ["admin", "super_admin"];

export const ADMIN_ROLES = [
  ...FULL_ADMIN_ROLES,
  "operations_admin",
  "finance_admin",
  "support_staff",
];

export const ADMIN_ROUTE_ACCESS = {
  "/admin": FULL_ADMIN_ROLES,
  "/admin/clients": FULL_ADMIN_ROLES,
  "/admin/partners": [...FULL_ADMIN_ROLES, "operations_admin"],
  "/admin/vehicles": [...FULL_ADMIN_ROLES, "operations_admin"],
  "/admin/campaigns": FULL_ADMIN_ROLES,
  "/admin/assignments": [...FULL_ADMIN_ROLES, "operations_admin"],
  "/admin/ad-requests": [...FULL_ADMIN_ROLES, "operations_admin"],
  "/admin/earnings": [...FULL_ADMIN_ROLES, "finance_admin"],
  "/admin/payments": [...FULL_ADMIN_ROLES, "finance_admin"],
  "/admin/profit": [...FULL_ADMIN_ROLES, "finance_admin"],
  "/admin/qr-analytics": [...FULL_ADMIN_ROLES, "operations_admin", "finance_admin"],
  "/admin/audit": FULL_ADMIN_ROLES,
  "/admin/support": [
    ...FULL_ADMIN_ROLES,
    "operations_admin",
    "support_staff",
  ],
  "/admin/profile": ADMIN_ROLES,
  "/admin/settings": ADMIN_ROLES,
};

const ADMIN_HOME_BY_ROLE = {
  admin: "/admin",
  super_admin: "/admin",
  operations_admin: "/admin/assignments",
  finance_admin: "/admin/payments",
  support_staff: "/admin/support",
};

export const getRoleHomePath = (role) => ADMIN_HOME_BY_ROLE[role] || (
  role === "client" ? "/client" : role === "partner" ? "/partner" : "/"
);
