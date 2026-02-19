import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Button,
  Card,
  Col,
  DatePicker,
  Divider,
  Form,
  Input,
  InputNumber,
  Row,
  Space,
  Spin,
  Tag,
  Typography,
  Upload,
  message,
} from "antd";
import {
  ArrowLeftOutlined,
  SaveOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";

import {
  fetchMerchantHotelDetail,
  updateMerchantHotel,
  uploadHotelBanner,
  type UpdateHotelReq,
} from "../api/merchant";

const { Title, Text } = Typography;
const { TextArea } = Input;

function auditTag(a: 0 | 1 | 2) {
  if (a === 0) return <Tag color="gold">待审核</Tag>;
  if (a === 1) return <Tag color="green">已通过</Tag>;
  return <Tag color="red">已拒绝</Tag>;
}

export default function MerchantHotelEdit() {
  const { hotelId } = useParams<{ hotelId: string }>();
  const nav = useNavigate();
  const [msg, ctx] = message.useMessage();

  const [form] = Form.useForm<UpdateHotelReq>();
  const [pageLoading, setPageLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [bannerUrls, setBannerUrls] = useState<string[]>([]);
  const [auditStatus, setAuditStatus] = useState<0 | 1 | 2>(0);

  /* ── 加载详情并回填表单 ── */
  async function load() {
    if (!hotelId) return;
    setPageLoading(true);
    try {
      const resp = await fetchMerchantHotelDetail(hotelId);
      if (!resp.ok) {
        msg.error("加载酒店详情失败");
        return;
      }
      const d = resp.data;
      setAuditStatus(d.audit_status);
      setBannerUrls(d.images?.bannerUrls ?? []);

      form.setFieldsValue({
        name: d.name,
        nameEn: d.hotel_info?.name_en ?? undefined,
        address: d.address,
        star: d.star,
        minPrice: d.min_price ? Number(d.min_price) : undefined,
        phone: d.hotel_info?.phone ?? undefined,
        adcode: d.adcode ?? undefined,
        latitude: d.latitude ? Number(d.latitude) : undefined,
        longitude: d.longitude ? Number(d.longitude) : undefined,
        desc: d.hotel_info?.desc ?? undefined,
        openDate: d.hotel_info?.open_date
          ? (dayjs(d.hotel_info.open_date) as any)
          : undefined,
      });
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? "请求失败");
    } finally {
      setPageLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hotelId]);

  /* ── 保存基础信息 ── */
  async function onSubmit(values: any) {
    if (!hotelId) return;
    const payload: UpdateHotelReq = {
      ...values,
      openDate: values.openDate ? values.openDate.format("YYYY-MM-DD") : undefined,
    };
    setSaving(true);
    try {
      const resp = await updateMerchantHotel(hotelId, payload);
      if (!resp?.ok) {
        msg.error(resp?.error ?? "保存失败");
        return;
      }
      msg.success(resp.message ?? "保存成功");
      // 重新加载以刷新 audit_status
      await load();
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "请求失败");
    } finally {
      setSaving(false);
    }
  }

  /* ── 上传 Banner ── */
  async function handleBannerUpload(file: File, index: number) {
    if (!hotelId) return;
    setUploading(true);
    try {
      const resp = await uploadHotelBanner({ hotelId, file, sortOrder: index });
      if (!resp?.ok) {
        msg.error(resp?.error ?? "上传失败");
        return;
      }
      msg.success("Banner 上传成功");
      // 重新拉详情以刷新图片列表
      const detail = await fetchMerchantHotelDetail(hotelId);
      if (detail.ok) setBannerUrls(detail.data.images?.bannerUrls ?? []);
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "上传失败");
    } finally {
      setUploading(false);
    }
  }

  return (
    <>
      {ctx}
      <div style={{ padding: 24, maxWidth: 1100, margin: "0 auto" }}>
        {/* ── 顶部导航栏 ── */}
        <Space align="start" style={{ width: "100%", justifyContent: "space-between" }}>
          <div>
            <Space align="center">
              <Button icon={<ArrowLeftOutlined />} onClick={() => nav(`/merchant/hotels/${hotelId}`)}>
                返回详情
              </Button>
              <Title level={3} style={{ margin: 0 }}>
                编辑酒店
              </Title>
              {auditTag(auditStatus)}
            </Space>
            <div style={{ marginTop: 6 }}>
              <Text type="secondary">
                修改保存后，若酒店重新进入审核流程，审核状态将更新。
              </Text>
            </div>
          </div>

          <Button
            type="primary"
            icon={<SaveOutlined />}
            loading={saving}
            onClick={() => form.submit()}
          >
            保存修改
          </Button>
        </Space>

        <div style={{ height: 16 }} />

        <Spin spinning={pageLoading}>
          {/* ── 基础信息表单 ── */}
          <Card
            title="基础信息"
            style={{ borderRadius: 16, boxShadow: "0 10px 30px rgba(0,0,0,0.06)", marginBottom: 20 }}
            bodyStyle={{ padding: 20 }}
          >
            <Form form={form} layout="vertical" onFinish={onSubmit}>
              <Row gutter={16}>
                <Col span={12}>
                  <Form.Item
                    label="酒店名称（中文）"
                    name="name"
                    rules={[{ required: true, message: "请输入酒店中文名" }]}
                  >
                    <Input placeholder="例如：北京王府半岛酒店" allowClear />
                  </Form.Item>
                </Col>

                <Col span={12}>
                  <Form.Item label="酒店名称（英文）" name="nameEn">
                    <Input placeholder="The Peninsula Beijing" allowClear />
                  </Form.Item>
                </Col>

                <Col span={24}>
                  <Form.Item
                    label="酒店地址"
                    name="address"
                    rules={[{ required: true, message: "请输入酒店详细地址" }]}
                  >
                    <Input placeholder="例如：北京市东城区王府井金鱼胡同8号" allowClear />
                  </Form.Item>
                </Col>

                <Col span={8}>
                  <Form.Item label="星级" name="star">
                    <InputNumber min={0} max={5} style={{ width: "100%" }} />
                  </Form.Item>
                </Col>

                <Col span={8}>
                  <Form.Item label="最低价（元）" name="minPrice">
                    <InputNumber min={0} precision={2} style={{ width: "100%" }} />
                  </Form.Item>
                </Col>

                <Col span={8}>
                  <Form.Item label="开业时间" name="openDate">
                    <DatePicker style={{ width: "100%" }} />
                  </Form.Item>
                </Col>

                <Col span={8}>
                  <Form.Item label="联系电话" name="phone">
                    <Input placeholder="例如：010-85162888" allowClear />
                  </Form.Item>
                </Col>

                <Col span={8}>
                  <Form.Item
                    label="行政区划 adcode（选填）"
                    name="adcode"
                    tooltip="选填：用于景点/地铁等周边信息匹配"
                  >
                    <Input placeholder="例如：110101" allowClear />
                  </Form.Item>
                </Col>

                <Col span={4}>
                  <Form.Item label="纬度（选填）" name="latitude" tooltip="例如 39.917007">
                    <InputNumber style={{ width: "100%" }} />
                  </Form.Item>
                </Col>

                <Col span={4}>
                  <Form.Item label="经度（选填）" name="longitude" tooltip="例如 116.410496">
                    <InputNumber style={{ width: "100%" }} />
                  </Form.Item>
                </Col>

                <Col span={24}>
                  <Form.Item label="酒店简介" name="desc">
                    <TextArea
                      rows={4}
                      placeholder="例如：位于王府井核心商业区的奢华酒店，拥有餐厅、水疗中心和会议设施..."
                      showCount
                      maxLength={300}
                    />
                  </Form.Item>
                </Col>
              </Row>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                <Button onClick={() => nav(`/merchant/hotels/${hotelId}`)}>取消</Button>
                <Button type="primary" htmlType="submit" loading={saving} icon={<SaveOutlined />}>
                  保存修改
                </Button>
              </div>
            </Form>
          </Card>

          {/* ── Banner 图片管理 ── */}
          <Card
            title="Banner 图片管理"
            style={{ borderRadius: 16, boxShadow: "0 10px 30px rgba(0,0,0,0.06)" }}
            bodyStyle={{ padding: 20 }}
          >
            <Text type="secondary" style={{ display: "block", marginBottom: 16 }}>
              可上传多张 Banner，通过排序编号控制显示顺序。每张图片最大 10MB，仅支持图片格式。
            </Text>

            {/* 已有 Banner 预览 */}
            {bannerUrls.length > 0 && (
              <>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))",
                    gap: 12,
                    marginBottom: 20,
                  }}
                >
                  {bannerUrls.map((url, i) => (
                    <div
                      key={url}
                      style={{
                        position: "relative",
                        borderRadius: 10,
                        overflow: "hidden",
                        border: "1px solid rgba(0,0,0,0.08)",
                      }}
                    >
                      <img
                        src={url}
                        alt={`banner-${i + 1}`}
                        style={{ width: "100%", height: 120, objectFit: "cover", display: "block" }}
                      />
                      <div
                        style={{
                          position: "absolute",
                          bottom: 0,
                          left: 0,
                          right: 0,
                          background: "rgba(0,0,0,0.45)",
                          color: "#fff",
                          fontSize: 12,
                          padding: "3px 8px",
                        }}
                      >
                        Banner #{i + 1}
                      </div>
                    </div>
                  ))}
                </div>
                <Divider style={{ margin: "0 0 16px" }} />
              </>
            )}

            {/* 上传新 Banner */}
            <Space direction="vertical" style={{ width: "100%" }}>
              <Text strong>上传新 Banner</Text>
              <Upload
                accept="image/*"
                showUploadList={false}
                customRequest={({ file, onSuccess }) => {
                  handleBannerUpload(file as File, bannerUrls.length).then(() => {
                    onSuccess?.("ok");
                  });
                }}
                disabled={uploading}
              >
                <Button icon={<UploadOutlined />} loading={uploading}>
                  {uploading ? "上传中..." : "选择图片上传"}
                </Button>
              </Upload>
              <Text type="secondary" style={{ fontSize: 12 }}>
                上传后自动追加到 Banner 列表末尾（sortOrder = 当前图片数量）
              </Text>
            </Space>
          </Card>
        </Spin>
      </div>
    </>
  );
}
