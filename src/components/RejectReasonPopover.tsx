import { useMemo } from "react";
import { Avatar, Card, Divider, Popover, Skeleton, Typography, Alert, Space } from "antd";
import { InfoCircleOutlined } from "@ant-design/icons";
import { fetchHotelReviewHistory, type ReviewHistoryData } from "../api/merchant";

const { Text } = Typography;

type CacheItem =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; error: string }
  | { status: "success"; data: ReviewHistoryData };

type Props = {
  hotelId: string;
  children: React.ReactElement;
  cache: Record<string, CacheItem>;
  setCache: React.Dispatch<React.SetStateAction<Record<string, CacheItem>>>;
};

// YYYY-MM-DD
function formatDateYYYYMMDD(iso: string) {
  try {
    const d = new Date(iso);
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  } catch {
    return iso;
  }
}
const fadeStyle = `
@keyframes yisuFadeIn {
  from { opacity: 0; transform: translateY(6px) scale(0.99); }
  to   { opacity: 1; transform: translateY(0)   scale(1); }
}
.yisu-fade-in {
  animation: yisuFadeIn 160ms ease-out;
  will-change: opacity, transform;
}
`;

export default function RejectReasonPopover({ hotelId, children, cache, setCache }: Props) {
  const state: CacheItem = cache[hotelId] ?? { status: "idle" };

  async function ensureLoaded() {
    const cur = cache[hotelId];
    if (cur && (cur.status === "loading" || cur.status === "success")) return;

    setCache((m) => ({ ...m, [hotelId]: { status: "loading" } }));

    try {
      const resp = await fetchHotelReviewHistory(hotelId);
      if (!resp.ok || !resp.data) {
        setCache((m) => ({
          ...m,
          [hotelId]: { status: "error", error: resp.error ?? "加载失败" },
        }));
        return;
      }
      const reviewData: ReviewHistoryData = resp.data;
      setCache((m) => ({ ...m, [hotelId]: { status: "success", data: reviewData } }));
    } catch (e: any) {
      setCache((m) => ({
        ...m,
        [hotelId]: {
          status: "error",
          error: e?.response?.data?.error ?? e?.message ?? "网络错误",
        },
      }));
    }
  }

  const content = useMemo(() => {
    // loading / idle
    if (state.status === "loading" || state.status === "idle") {
      return (
        <div className="yisu-fade-in">
          <Card size="small" bordered={false} style={{ width: 360, borderRadius: 16 }}>
            <Skeleton active paragraph={{ rows: 3 }} />
          </Card>
        </div>
      );
    }

    // error
    if (state.status === "error") {
      return (
        <div className="yisu-fade-in">
          <Card size="small" bordered={false} style={{ width: 360, borderRadius: 16 }}>
            <Alert type="error" showIcon message="加载拒绝原因失败" description={state.error} />
          </Card>
        </div>
      );
    }

    // success
    const { reason, auditor, created_at } = state.data;

    return (
      <div className="yisu-fade-in">
        {/* style 注入一次即可，但重复注入也不会影响运行 */}
        <style>{fadeStyle}</style>

        <Card
          size="small"
          bordered={false}
          style={{
            width: 390,
            borderRadius: 16,
            boxShadow: "0 14px 40px rgba(0,0,0,0.12)",
          }}
          bodyStyle={{ padding: 14 }}
        >
          <Space align="start" style={{ width: "100%", justifyContent: "space-between" }}>
            <Space align="start">
              <InfoCircleOutlined style={{ marginTop: 3 }} />
              <div>
                <Text strong>拒绝原因</Text>
              </div>
            </Space>
          </Space>

          <div style={{ marginTop: 10, lineHeight: 1.6 }}>
            <Text>{reason}</Text>
          </div>

          <Divider style={{ margin: "10px 0" }} />

          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <Avatar src={auditor.avatar_url ?? undefined}>
              {auditor.display_name?.slice(0, 1) ?? "A"}
            </Avatar>

            <div style={{ flex: 1, minWidth: 0 }}>
              <Text strong ellipsis style={{ maxWidth: 260, display: "inline-block" }}>
                {auditor.display_name}
              </Text>
              <div>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  审核员
                </Text>
              </div>
            </div>
          </div>

          <Divider style={{ margin: "10px 0" }} />

          <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>
              审核日期
            </Text>
            <Text strong style={{ fontSize: 12 }}>
              {formatDateYYYYMMDD(created_at)}
            </Text>
          </div>
        </Card>
      </div>
    );
  }, [state]);

  return (
    <Popover
      trigger="hover"
      placement="topLeft"
      mouseEnterDelay={0.15}
      overlayInnerStyle={{ padding: 0, borderRadius: 16 }}
      content={content}
      onOpenChange={(open) => {
        if (open) ensureLoaded();
      }}
    >
      {/* 重要：Popover child 必须是元素；建议外面包一层 span */}
      {children}
    </Popover>
  );
}
