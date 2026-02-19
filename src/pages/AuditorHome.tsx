import React from "react";
import { clearAuth, getDisplayName } from "../auth/token";

export default function AuditorHome() {
  const name = getDisplayName();
  return (
    <div style={{ padding: 24 }}>
      <h2>审核员后台</h2>
      <p>欢迎：{name ?? "审核员"}</p>
      <p>下一步我们会在这里做：待审核列表 / 审核通过或拒绝 / 上线下线（/admin/*）</p>
      <button onClick={() => { clearAuth(); window.location.href = "/login"; }}>
        退出登录
      </button>
    </div>
  );
}
