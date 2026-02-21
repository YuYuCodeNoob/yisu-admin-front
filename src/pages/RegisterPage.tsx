import { useNavigate, Link } from "react-router-dom";
import {
  Button,
  Card,
  Form,
  Input,
  Typography,
  message,
  Select,
} from "antd";
import { UserOutlined, LockOutlined, SafetyOutlined } from "@ant-design/icons";
import { register } from "../api/auth";

const { Title, Text } = Typography;

const roleOptions = [
  { label: "商户", value: 2 },
  { label: "审核员", value: 3 },
];

export default function RegisterPage() {
  const nav = useNavigate();
  const [msg, ctx] = message.useMessage();

  async function onFinish(values: {
    username: string;
    password: string;
    confirm: string;
    role: number;
  }) {
    try {
      const resp = await register(values.username, values.password, values.role);
      if (!resp.ok) {
        msg.error("注册失败");
        return;
      }
      msg.success("注册成功，请登录");
      nav("/login", { replace: true });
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
            width: 460,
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
              <span style={{ fontSize: 28, color: "#fff", fontWeight: "bold" }}>注</span>
            </div>
            <Title level={3} style={{ margin: 0, color: "#1a1a1a", cursor: "default" }}>
              易宿 · 注册账号
            </Title>
            <Text type="secondary" style={{ fontSize: 14, cursor: "default" }}>
              请选择角色
            </Text>
          </div>

          <div style={{ height: 18 }} />

          <Form layout="vertical" onFinish={onFinish} autoComplete="off" initialValues={{ role: 2 }}>
            <Form.Item
              label="用户名"
              name="username"
              rules={[
                { required: true, message: "请输入用户名" },
                { min: 3, message: "至少 3 个字符" },
              ]}
            >
              <Input size="large" prefix={<UserOutlined />} placeholder="请输入用户名" />
            </Form.Item>

            <Form.Item
              label="密码"
              name="password"
              rules={[
                { required: true, message: "请输入密码" },
                { min: 6, message: "至少 6 位" },
              ]}
              hasFeedback
            >
              <Input.Password size="large" prefix={<LockOutlined />} placeholder="至少 6 位" />
            </Form.Item>

            <Form.Item
              label="确认密码"
              name="confirm"
              dependencies={["password"]}
              hasFeedback
              rules={[
                { required: true, message: "请确认密码" },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue("password") === value) return Promise.resolve();
                    return Promise.reject(new Error("两次密码不一致"));
                  },
                }),
              ]}
            >
              <Input.Password size="large" prefix={<SafetyOutlined />} placeholder="再次输入密码" />
            </Form.Item>

            <Form.Item
              label="角色"
              name="role"
              rules={[{ required: true, message: "请选择角色" }]}
            >
              <Select size="large" options={roleOptions} />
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
              注册
            </Button>

            <div style={{ marginTop: 14, display: "flex", justifyContent: "space-between" }}>
              <Text type="secondary">已有账号？</Text>
              <Link to="/login">去登录</Link>
            </div>
          </Form>
        </Card>
      </div>
    </>
  );
}
