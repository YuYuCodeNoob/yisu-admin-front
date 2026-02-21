import { useNavigate, Link } from "react-router-dom";
import { Button, Card, Form, Input, Typography, message } from "antd";
import { UserOutlined, LockOutlined } from "@ant-design/icons";
import { login, getUserInfo } from "../api/auth";
import { setAuth } from "../auth/token";

const { Title, Text } = Typography;

export default function LoginPage() {
  const nav = useNavigate();
  const [msg, ctx] = message.useMessage();

  async function onFinish(values: { username: string; password: string }) {
    try {
      const resp = await login(values.username, values.password);
      if (!resp.ok) {
        msg.error("登录失败");
        return;
      }

      const role = resp.data.role;
      setAuth(resp.token, role, resp.data.display_name);

      // 获取完整用户信息（包括头像）
      try {
        const infoResp = await getUserInfo();
        if (infoResp.ok && infoResp.data.avatar_url) {
          setAuth(resp.token, role, resp.data.display_name, infoResp.data.avatar_url);
        }
      } catch {
        // 忽略获取用户信息错误
      }

      msg.success("登录成功");

      if (role === "merchant") nav("/merchant", { replace: true });
      else if (role === "auditor") nav("/auditor", { replace: true });
      else msg.warning(`当前角色 ${role} 不支持进入管理系统`);
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? "请求失败，请检查后端/跨域配置");
    }
  }

  return (
    <>
      {ctx}
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "linear-gradient(135deg, #e6f4ff 0%, #f0f5ff 50%, #fff7e6 100%)",
          padding: 24,
        }}
      >
        <Card
          style={{
            width: 420,
            borderRadius: 20,
            boxShadow: "0 20px 60px rgba(22, 119, 255, 0.15), 0 8px 24px rgba(0,0,0,0.08)",
            border: "1px solid rgba(22, 119, 255, 0.1)",
          }}
          bodyStyle={{ padding: 36 }}
        >
          <div style={{ textAlign: "center", marginBottom: 24 }}>
            <div style={{
              width: 64,
              height: 64,
              borderRadius: 16,
              background: "linear-gradient(135deg, #1677ff 0%, #4096ff 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              margin: "0 auto 16px",
              boxShadow: "0 8px 24px rgba(22, 119, 255, 0.35)",
              cursor: "default",
            }}>
              <span style={{ fontSize: 28, color: "#fff", fontWeight: "bold" }}>易</span>
            </div>
            <Title level={3} style={{ margin: 0, color: "#1a1a1a", cursor: "default" }}>
              易宿 · 酒店管理系统
            </Title>
            <Text type="secondary" style={{ fontSize: 14, cursor: "default" }}>
              商户录入酒店信息 / 审核员审核与上下线
            </Text>
          </div>

          <div style={{ height: 18 }} />

          <Form layout="vertical" onFinish={onFinish} autoComplete="off">
            <Form.Item
              label="用户名"
              name="username"
              rules={[{ required: true, message: "请输入用户名" }]}
            >
              <Input
                size="large"
                prefix={<UserOutlined />}
                placeholder="merchant001 / auditor001"
              />
            </Form.Item>

            <Form.Item
              label="密码"
              name="password"
              rules={[{ required: true, message: "请输入密码" }]}
            >
              <Input.Password
                size="large"
                prefix={<LockOutlined />}
                placeholder="password123"
              />
            </Form.Item>

            <Button
              type="primary"
              htmlType="submit"
              size="large"
              block
              style={{
                height: 48,
                borderRadius: 10,
                fontSize: 16,
                fontWeight: 500,
                background: "linear-gradient(135deg, #1677ff 0%, #4096ff 100%)",
                border: "none",
                boxShadow: "0 4px 16px rgba(22, 119, 255, 0.35)",
              }}
            >
              登录
            </Button>

            <div style={{ marginTop: 14, display: "flex", justifyContent: "space-between" }}>
              <Text type="secondary">还没有账号？</Text>
              <Link to="/register">去注册</Link>
            </div>
          </Form>
        </Card>
      </div>
    </>
  );
}
