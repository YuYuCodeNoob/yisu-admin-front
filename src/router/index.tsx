import React from "react";
import { createBrowserRouter } from "react-router-dom";
import LoginPage from "../pages/LoginPage";
import RegisterPage from "../pages/RegisterPage";
import MerchantHome from "../pages/MerchantHome";
import AuditorHome from "../pages/AuditorHome";
import { RequireAuth } from "../auth/RequireAuth";

export const router = createBrowserRouter([
  { path: "/", element: <LoginPage /> },
  { path: "/login", element: <LoginPage /> },
  { path: "/register", element: <RegisterPage /> },

  {
    path: "/merchant",
    element: (
      <RequireAuth requiredRole="merchant">
        <MerchantHome />
      </RequireAuth>
    ),
  },
  {
    path: "/auditor",
    element: (
      <RequireAuth requiredRole="auditor">
        <AuditorHome />
      </RequireAuth>
    ),
  },
]);
