import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Card, Space, Table, Tag, Typography, message, Popconfirm } from "antd";
import type { ColumnsType } from "antd/es/table";
import { PlusOutlined, ReloadOutlined, LogoutOutlined, DeleteOutlined } from "@ant-design/icons";

import { clearAuth, getDisplayName } from "../auth/token";
import { fetchMerchantHotels, deleteMerchantHotel, type MerchantHotel } from "../api/merchant";
import RejectReasonPopover from "../components/RejectReasonPopover";

const { Title, Text } = Typography;

// 上线状态：0=下线 1=上线
function onlineTag(status: MerchantHotel["status"]) {
  return status === 1 ? <Tag color="green">上线</Tag> : <Tag>下线</Tag>;
}

export default function MerchantHome() {
  const nav = useNavigate();
  const name = getDisplayName();
  const [msg, ctx] = message.useMessage();

  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<MerchantHotel[]>([]);
  const [total, setTotal] = useState(0);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [reviewCache, setReviewCache] = useState<Record<string, any>>({});
  const [deletingId, setDeletingId] = useState<string | null>(null);

  async function load(p = page, ps = pageSize) {
    setLoading(true);
    try {
      const resp = await fetchMerchantHotels(p, ps);
      if (!resp.ok) {
        msg.error("获取酒店列表失败");
        return;
      }
      setItems(resp.data.hotels);
      setTotal(resp.data.total);
      setPage(resp.data.page);
      setPageSize(resp.data.pageSize);
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? "请求失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load(1, pageSize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handleDelete(hotelId: string) {
    setDeletingId(hotelId);
    try {
      const resp = await deleteMerchantHotel(hotelId);
      if (!resp?.ok) {
        msg.error(resp?.error ?? "删除失败");
        return;
      }
      msg.success(resp?.message ?? "删除成功");

      // ✅ 两种方式任选其一：
      // A) 重新拉取（最稳）
      await load(page, pageSize);

      // B) 本地移除（更快，但 total/page 你要自己处理）
      // setItems((prev) => prev.filter((x) => x.id !== hotelId));
      // setTotal((t) => Math.max(0, t - 1));
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "请求失败");
    } finally {
      setDeletingId(null);
    }
  }

  const columns: ColumnsType<MerchantHotel> = useMemo(
    () => [
      {
        title: "酒店",
        dataIndex: "name",
        key: "name",
        ellipsis: true,
        render: (_, r) => (
          <div style={{ display: "flex", flexDirection: "column" }}>
            <Text strong>{r.name}</Text>
            <Text type="secondary" style={{ fontSize: 12 }}>
              {r.address}
            </Text>
          </div>
        ),
      },
      {
        title: "星级",
        dataIndex: "star",
        key: "star",
        width: 90,
        render: (v) => <Text>{v} 星</Text>,
      },
      {
        title: "最低价",
        dataIndex: "min_price",
        key: "min_price",
        width: 110,
        render: (v) => <Text>¥ {v}</Text>,
      },
      {
        title: "审核状态",
        dataIndex: "audit_status",
        key: "audit_status",
        width: 160,
        render: (v, r) => {
          if (v === 2) {
            return (
              <RejectReasonPopover hotelId={r.id} cache={reviewCache} setCache={setReviewCache}>
                <span>
                  <Tag color="red" style={{ cursor: "pointer" }}>
                    已拒绝（查看原因）
                  </Tag>
                </span>
              </RejectReasonPopover>
            );
          }
          if (v === 1) return <Tag color="green">已通过</Tag>;
          return <Tag color="gold">待审核</Tag>;
        },
      },
      {
        title: "操作",
        key: "action",
        width: 320,
        render: (_, r) => (
          <Space>
            <Button size="small" onClick={() => nav(`/merchant/hotels/${r.id}`)}>
              详情/编辑
            </Button>

            {/* ✅ 删除按钮 + 二次确认 */}
            <Popconfirm
              title="真的要删除酒店吗？"
              description="删除后不可恢复，请谨慎操作。"
              okText="删除"
              okButtonProps={{ danger: true, loading: deletingId === r.id }}
              cancelText="取消"
              onConfirm={() => handleDelete(r.id)}
            >
              <Button
                size="small"
                danger
                icon={<DeleteOutlined />}
                loading={deletingId === r.id}
              >
                删除
              </Button>
            </Popconfirm>
          </Space>
        ),
      },
      {
        title: "上线状态",
        dataIndex: "status",
        key: "status",
        width: 110,
        fixed: "right",
        render: (s) => onlineTag(s),
      },
    ],
    [msg, reviewCache, deletingId, page, pageSize]
  );

  function logout() {
    clearAuth();
    nav("/login", { replace: true });
  }

  return (
    <>
      {ctx}
      <div style={{ padding: 24, maxWidth: 1400, margin: "0 auto" }}>
        <div style={{
          background: "linear-gradient(135deg, #1677ff 0%, #4096ff 100%)",
          borderRadius: 16,
          padding: 24,
          marginBottom: 24,
          color: "#fff",
          boxShadow: "0 8px 24px rgba(22, 119, 255, 0.3)"
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
            <div>
              <Title level={3} style={{ margin: 0, color: "#fff" }}>
                商户后台 · 酒店管理
              </Title>
              <Text style={{ color: "rgba(255,255,255,0.85)", fontSize: 14 }}>
                欢迎，{name ?? "商户"}。这里展示你名下的酒店列表。
              </Text>
            </div>
            <Space>
              <Button
                icon={<ReloadOutlined />}
                onClick={() => load(page, pageSize)}
                style={{ background: "rgba(255,255,255,0.2)", border: "1px solid rgba(255,255,255,0.3)", color: "#fff" }}
              >
                刷新
              </Button>
              <Button
                type="primary"
                icon={<PlusOutlined />}
                onClick={() => nav("/merchant/hotels/new")}
                style={{ background: "#fff", color: "#1677ff", border: "none", fontWeight: 500 }}
              >
                新增酒店
              </Button>
              <Button
                icon={<LogoutOutlined />}
                onClick={logout}
                danger
              >
                退出
              </Button>
            </Space>
          </div>
        </div>

        <Card
          style={{
            borderRadius: 16,
            boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
            border: "none"
          }}
          bodyStyle={{ padding: 0 }}
        >
          <Table
            rowKey="id"
            loading={loading}
            columns={columns}
            dataSource={items}
            scroll={{ x: 1000 }}
            pagination={{
              current: page,
              pageSize,
              total,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条记录`,
              onChange: (p, ps) => {
                setPage(p);
                setPageSize(ps);
                load(p, ps);
              },
            }}
          />
        </Card>
      </div>
    </>
  );
}
