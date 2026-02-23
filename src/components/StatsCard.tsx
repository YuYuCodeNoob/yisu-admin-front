import { Card, Typography } from "antd";

const { Text } = Typography;

interface StatsCardProps {
  count: number;
  label: string;
  gradient: string;
  icon: string;
  onClick?: () => void;
}

export default function StatsCard({ count, label, gradient, icon, onClick }: StatsCardProps) {
  return (
    <Card
      style={{
        borderRadius: 12,
        border: "none",
        boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
        cursor: onClick ? "pointer" : "default",
      }}
      onClick={onClick}
      bodyStyle={{ padding: 16 }}
    >
      <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
        <div
          style={{
            width: 48,
            height: 48,
            borderRadius: 12,
            background: gradient,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            userSelect: "none",
          }}
        >
          <Text style={{ fontSize: 20, color: "#fff", userSelect: "none" }}>{icon}</Text>
        </div>
        <div>
          <Text type="secondary" style={{ userSelect: "none" }}>{label}</Text>
          <div style={{ margin: 0 }}>
            <span style={{ fontSize: 24, fontWeight: 600, color: "#1a1a1a", userSelect: "none" }}>{count}</span>
          </div>
        </div>
      </div>
    </Card>
  );
}
