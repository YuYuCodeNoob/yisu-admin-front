// src/pages/MerchantHotelDetail.tsx
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, Card, Divider, Space, Tag, Typography, Image, message } from "antd";
import { ArrowLeftOutlined, EditOutlined } from "@ant-design/icons";
import { fetchMerchantHotelDetail } from "../api/merchant";
import type { MerchantHotelDetail, RoomType } from "../api/merchant";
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
          <ImageWall urls={data?.images?.detailUrls} />

          <Divider />

          <Title level={5} style={{ marginTop: 0 }}>
            房型信息
          </Title>

          {!data?.roomTypes || data.roomTypes.length === 0 ? (
            <Text type="secondary">暂无房型信息</Text>
          ) : (
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(340px, 1fr))", gap: 16 }}>
              {data.roomTypes.map((rt) => (
                <Card
                  key={rt.id}
                  size="small"
                  style={{ borderRadius: 14 }}
                  bodyStyle={{ padding: 16 }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 12 }}>
                    <Text strong style={{ fontSize: 16 }}>{rt.name}</Text>
                    {data.status === 0 ? (
                      <Tag color="default">下线</Tag>
                    ) : (
                      <Tag color={rt.status === 1 ? "green" : "default"}>{rt.status === 1 ? "上架" : "下架"}</Tag>
                    )}
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, marginBottom: 12 }}>
                    <div>
                      <Text type="secondary">价格：</Text>
                      <Text strong style={{ color: "#ff4d4f", fontSize: 18 }}>¥{rt.price}</Text>
                      <Text type="secondary"> / 晚</Text>
                      {rt.room_space && <Text type="secondary"> | {rt.room_space}㎡</Text>}
                    </div>
                    <div>
                      <Text type="secondary">库存：</Text>
                      <Text strong>{rt.stock} 间</Text>
                    </div>
                    <div>
                      <Text type="secondary">床型：</Text>
                      <Text>{["单床", "双床", "大床", "多床"][rt.bed_type] || "未知"}</Text>
                    </div>
                    <div>
                      <Text type="secondary">入住人数：</Text>
                      <Text>{rt.capacity} 人</Text>
                    </div>
                    <div>
                      <Text type="secondary">早餐：</Text>
                      <Text>{rt.breakfast_included === 1 ? "含早" : "不含早"}</Text>
                    </div>
                    <div>
                      <Text type="secondary">退款：</Text>
                      <Text>{rt.refundable === 1 ? "可退" : "不可退"}</Text>
                    </div>
                  </div>

                  <Divider style={{ margin: "12px 0" }} />

                  <Text strong style={{ display: "block", marginBottom: 8 }}>房型图片</Text>
                  {rt.images && rt.images.length > 0 ? (
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                      {rt.images.map((img) => (
                        <div
                          key={img.id}
                          style={{
                            width: 80,
                            height: 60,
                            borderRadius: 6,
                            overflow: "hidden",
                            border: "1px solid rgba(0,0,0,0.08)",
                          }}
                        >
                          <Image
                            src={img.url}
                            alt=""
                            style={{ width: "100%", height: "100%", objectFit: "cover" }}
                            preview={{ mask: <span>预览</span> }}
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <Text type="secondary">暂无图片</Text>
                  )}
                </Card>
              ))}
            </div>
          )}
        </Card>
      </div>
    </>
  );
}
