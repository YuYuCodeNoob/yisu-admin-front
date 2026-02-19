import React from "react";
import { Navigate } from "react-router-dom";
import { getRole, getToken } from "./token";

export function RequireAuth(props: {
  children: React.ReactNode;
  requiredRole?: "merchant" | "auditor";
}) {
  const token = getToken();
  const role = getRole() as any;

  if (!token) return <Navigate to="/login" replace />;

  if (props.requiredRole && role !== props.requiredRole) {
    // 简单处理：没权限就回到登录页（你也可以做 /403 页面）
    return <Navigate to="/login" replace />;
  }

  return <>{props.children}</>;
}
    