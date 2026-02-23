import { Button, Space, Avatar, Typography } from "antd";
import { ReloadOutlined, LogoutOutlined, UserOutlined } from "@ant-design/icons";

const { Title, Text } = Typography;

interface PageHeaderProps {
  title: string;
  subtitle: string;
  userName: string;
  userAvatarUrl: string;
  themeColor: string;
  themeGradient: string;
  themeShadow: string;
  onRefresh: () => void;
  onLogout: () => void;
  onUserClick: () => void;
}

export default function PageHeader({
  title,
  subtitle,
  userName,
  userAvatarUrl,
  themeColor,
  themeGradient,
  themeShadow,
  onRefresh,
  onLogout,
  onUserClick,
}: PageHeaderProps) {
  return (
    <div
      style={{
        background: themeGradient,
        borderRadius: 16,
        padding: 24,
        marginBottom: 24,
        color: "#fff",
        boxShadow: themeShadow,
      }}
    >
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
        <div>
          <Title level={3} style={{ margin: 0, color: "#fff" }}>
            {title}
          </Title>
          <Text style={{ color: "rgba(255,255,255,0.85)", fontSize: 14 }}>
            {subtitle}
          </Text>
        </div>
        <Space>
          <div
            onClick={onUserClick}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              padding: "4px 12px",
              background: "rgba(255,255,255,0.2)",
              borderRadius: 20,
              cursor: "pointer",
              border: "1px solid rgba(255,255,255,0.3)",
            }}
          >
            <Avatar
              size={28}
              src={userAvatarUrl}
              icon={!userAvatarUrl && <UserOutlined />}
              style={{ background: "#fff", color: themeColor }}
            />
            <Text style={{ color: "#fff", fontSize: 13 }}>{userName}</Text>
          </div>
          <Button
            icon={<ReloadOutlined />}
            onClick={onRefresh}
            style={{ background: "rgba(255,255,255,0.2)", border: "1px solid rgba(255,255,255,0.3)", color: "#fff" }}
          >
            刷新
          </Button>
          <Button
            icon={<LogoutOutlined />}
            onClick={onLogout}
            danger
          >
            退出
          </Button>
        </Space>
      </div>
    </div>
  );
}
