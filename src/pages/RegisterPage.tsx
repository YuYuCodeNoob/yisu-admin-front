import React from "react";
import { useNavigate, Link } from "react-router-dom";
import {
  Button,
  Card,
  Form,
  Input,
  Typography,
  message,
  Select,
  Space,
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
          background:
            "radial-gradient(1200px 600px at 20% 20%, rgba(22,119,255,0.18), transparent 60%)," +
            "radial-gradient(900px 500px at 80% 30%, rgba(250,173,20,0.14), transparent 60%)," +
            "linear-gradient(180deg, #f7f9ff 0%, #ffffff 60%)",
          padding: 24,
        }}
      >
        <Card
          style={{
            width: 460,
            borderRadius: 16,
            boxShadow: "0 18px 50px rgba(0,0,0,0.08)",
          }}
          bodyStyle={{ padding: 28 }}
        >
          <Space direction="vertical" size={6} style={{ width: "100%" }}>
            <Title level={3} style={{ margin: 0 }}>
              注册管理端账号
            </Title>
            <Text type="secondary">
              请选择角色
            </Text>
          </Space>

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

            <Button type="primary" htmlType="submit" size="large" block>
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
