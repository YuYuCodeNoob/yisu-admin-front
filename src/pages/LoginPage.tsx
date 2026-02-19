import React from "react";
import { useNavigate, Link } from "react-router-dom";
import { Button, Card, Form, Input, Typography, message, Space } from "antd";
import { UserOutlined, LockOutlined } from "@ant-design/icons";
import { login } from "../api/auth";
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
          background:
            "radial-gradient(1200px 600px at 20% 20%, rgba(22,119,255,0.18), transparent 60%)," +
            "radial-gradient(900px 500px at 80% 30%, rgba(82,196,26,0.14), transparent 60%)," +
            "linear-gradient(180deg, #f7f9ff 0%, #ffffff 60%)",
          padding: 24,
        }}
      >
        <Card
          style={{
            width: 420,
            borderRadius: 16,
            boxShadow: "0 18px 50px rgba(0,0,0,0.08)",
          }}
          bodyStyle={{ padding: 28 }}
        >
          <Space direction="vertical" size={6} style={{ width: "100%" }}>
            <Title level={3} style={{ margin: 0 }}>
              易宿 · 酒店管理系统
            </Title>
            <Text type="secondary">
              商户录入酒店信息 / 审核员审核与上下线
            </Text>
          </Space>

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

            <Button type="primary" htmlType="submit" size="large" block>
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
