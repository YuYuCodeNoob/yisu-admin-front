import React, { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Card, Space, Table, Tag, Typography, message } from "antd";
import type { ColumnsType } from "antd/es/table";
import { PlusOutlined, ReloadOutlined, LogoutOutlined } from "@ant-design/icons";

import { clearAuth, getDisplayName } from "../auth/token";
import { fetchMerchantHotels, type MerchantHotel } from "../api/merchant";
import RejectReasonPopover from "../components/RejectReasonPopover";
import MerchantHotelCreate from "./MerchantHotelCreate";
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

  // ✅ 拒绝原因缓存
  const [reviewCache, setReviewCache] = useState<Record<string, any>>({});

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
          // 0=待审核 1=通过 2=拒绝
          if (v === 2) {
            return (
              <RejectReasonPopover
                hotelId={r.id}
                cache={reviewCache}
                setCache={setReviewCache}
              >
                {/* ✅ 关键：包一层 span，确保 hover 事件稳定 */}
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
        width: 260,
        render: (_, r) => {
          const isOnline = r.status === 1; // 上线就不显示“提交审核”
          return (
            <Space>
              <Button
                size="small"
                onClick={() => msg.info(`TODO: 进入详情/编辑：${r.id}`)}
              >
                详情/编辑
              </Button>
            </Space>
          );
        },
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
    // ✅ 关键：把用到的变量都加进依赖，避免闭包老数据
    [msg, reviewCache]
  );

  function logout() {
    clearAuth();
    nav("/login", { replace: true });
  }

  return (
    <>
      {ctx}
      <div style={{ padding: 24, maxWidth: 1200, margin: "0 auto" }}>
        <Space
          align="start"
          style={{ width: "100%", justifyContent: "space-between" }}
        >
          <div>
            <Title level={3} style={{ margin: 0 }}>
              商户后台 · 酒店管理
            </Title>
            <Text type="secondary">
              欢迎，{name ?? "商户"}。这里展示你名下的酒店列表（分页）。
            </Text>
          </div>

          <Space>
            <Button icon={<ReloadOutlined />} onClick={() => load(page, pageSize)}>
              刷新
            </Button>

            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={() => nav("/merchant/hotels/new")}
            >
              新增酒店
            </Button>

            <Button icon={<LogoutOutlined />} onClick={logout}>
              退出
            </Button>
          </Space>
        </Space>

        <div style={{ height: 16 }} />

        <Card
          style={{
            borderRadius: 16,
            boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
          }}
          bodyStyle={{ padding: 12 }}
        >
          <Table
            rowKey="id"
            loading={loading}
            columns={columns}
            dataSource={items}
            scroll={{ x: 900 }} // fixed right 需要
            pagination={{
              current: page,
              pageSize,
              total,
              showSizeChanger: true,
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
