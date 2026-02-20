// src/pages/MerchantHotelDetail.tsx
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, Card, Divider, Space, Tag, Typography, message } from "antd";
import { ArrowLeftOutlined, EditOutlined } from "@ant-design/icons";
import { fetchMerchantHotelDetail } from "../api/merchant";
import type { MerchantHotelDetail } from "../api/merchant";
import BannerCarousel from "../components/BannerCarousel";
import ImageWall from "../components/ImageWall";

const { Title, Text } = Typography;

function auditTag(a: 0 | 1 | 2) {
  if (a === 0) return <Tag color="gold">待审核</Tag>;
  if (a === 1) return <Tag color="green">已通过</Tag>;
  return <Tag color="red">已拒绝</Tag>;
}

function onlineTag(s: 0 | 1) {
  return s === 1 ? <Tag color="green">上线</Tag> : <Tag>下线</Tag>;
}

export default function MerchantHotelDetail() {
  const { hotelId } = useParams();
  const nav = useNavigate();
  const [msg, ctx] = message.useMessage();

  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<MerchantHotelDetail | null>(null);

  async function load() {
    if (!hotelId) return;
    setLoading(true);
    try {
      const resp = await fetchMerchantHotelDetail(hotelId);
      if (!resp.ok) {
        msg.error("加载酒店详情失败");
        return;
      }
      setData(resp.data);
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? "请求失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hotelId]);

  const roomTypeBlocks = useMemo(() => {
    const mp = data?.images?.roomTypeImages ?? {};
    return Object.entries(mp);
  }, [data]);

  return (
    <>
      {ctx}
      <div style={{ padding: 24, maxWidth: 1400, margin: "0 auto" }}>
        <div style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 24,
        }}>
          <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
            <Button
              icon={<ArrowLeftOutlined />}
              onClick={() => nav("/merchant")}
              size="large"
              style={{ borderRadius: 10 }}
            >
              返回列表
            </Button>
            <div>
              <Title level={3} style={{ margin: 0, color: "#1a1a1a" }}>
                {data?.name ?? "酒店详情"}
              </Title>
              <Text type="secondary" style={{ fontSize: 14 }}>{data?.address ?? ""}</Text>
            </div>
          </div>

          <Button
            type="primary"
            icon={<EditOutlined />}
            onClick={() => nav(`/merchant/hotels/${hotelId}/edit`)}
            disabled={!hotelId}
            size="large"
            style={{
              borderRadius: 10,
              background: "linear-gradient(135deg, #1677ff 0%, #4096ff 100%)",
              boxShadow: "0 4px 16px rgba(22, 119, 255, 0.35)",
            }}
          >
            编辑
          </Button>
        </div>

        <Card
          loading={loading}
          style={{ borderRadius: 20, boxShadow: "0 10px 30px rgba(0,0,0,0.06)", border: "none" }}
          bodyStyle={{ padding: 20 }}
        >
          <BannerCarousel urls={data?.images?.bannerUrls} height={380} />

          <div style={{ height: 16 }} />

          <div style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: 12,
            marginBottom: 20,
          }}>
            <Space wrap>
              {typeof data?.star === "number" && (
                <Tag style={{
                  borderRadius: 8,
                  padding: "4px 12px",
                  background: "linear-gradient(135deg, #faad14 0%, #ffc53d 100%)",
                  color: "#fff",
                  border: "none",
                  fontWeight: 500,
                }}>
                  {data.star} ★
                </Tag>
              )}
              {typeof data?.min_price !== "undefined" && (
                <Tag style={{
                  borderRadius: 8,
                  padding: "4px 12px",
                  background: "linear-gradient(135deg, #ff4d4f 0%, #ff7875 100%)",
                  color: "#fff",
                  border: "none",
                  fontWeight: 500,
                }}>
                  ¥ {data.min_price} 起
                </Tag>
              )}
              {typeof data?.audit_status === "number" && auditTag(data.audit_status)}
              {typeof data?.status === "number" && onlineTag(data.status)}
            </Space>
          </div>

          <Divider style={{ margin: "16px 0" }} />

          <Title level={5} style={{ marginTop: 0, marginBottom: 16 }}>
            <span style={{ paddingLeft: 12, borderLeft: "3px solid #1677ff" }}> 基础信息</span>
          </Title>
          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fill, minmax(280px, 1fr))",
            gap: 16,
            padding: 16,
            background: "#fafafa",
            borderRadius: 12,
          }}>
            <div>
              <Text type="secondary">英文名：</Text>
              <Text strong style={{ marginLeft: 8 }}>{data?.hotel_info?.name_en ?? "-"}</Text>
            </div>
            <div>
              <Text type="secondary">电话：</Text>
              <Text strong style={{ marginLeft: 8 }}>{data?.hotel_info?.phone ?? "-"}</Text>
            </div>
            <div>
              <Text type="secondary">开业时间：</Text>
              <Text strong style={{ marginLeft: 8 }}>{data?.hotel_info?.open_date ? String(data.hotel_info.open_date).slice(0, 10) : "-"}</Text>
            </div>
            <div>
              <Text type="secondary">行政区划：</Text>
              <Text strong style={{ marginLeft: 8 }}>{data?.adcode ?? "-"}</Text>
            </div>
          </div>

          <div style={{ marginTop: 16 }}>
            <Text type="secondary">简介：</Text>
            <div style={{
              marginTop: 8,
              padding: 16,
              background: "#fafafa",
              borderRadius: 12,
              border: "1px solid rgba(0,0,0,0.06)",
            }}>
              <Text style={{ lineHeight: 1.8 }}>{data?.hotel_info?.desc ?? "-"}</Text>
            </div>
          </div>

          <Divider style={{ margin: "24px 0" }} />

          <Title level={5} style={{ marginTop: 0 }}>
            详情图
          </Title>
          <ImageWall urls={data?.images?.detailsUrls} />

          <Divider />

          <Title level={5} style={{ marginTop: 0 }}>
            房型图
          </Title>

          {!roomTypeBlocks.length ? (
            <Text type="secondary">暂无房型图片</Text>
          ) : (
            <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
              {roomTypeBlocks.map(([roomTypeId, urls]) => (
                <Card
                  key={roomTypeId}
                  size="small"
                  style={{ borderRadius: 14, background: "#fafafa" }}
                  bodyStyle={{ padding: 12 }}
                >
                  <Space style={{ width: "100%", justifyContent: "space-between" }}>
                    <Text strong>房型 #{roomTypeId}</Text>
                    <Text type="secondary">{urls.length} 张</Text>
                  </Space>
                  <div style={{ height: 10 }} />
                  <ImageWall urls={urls} />
                </Card>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
