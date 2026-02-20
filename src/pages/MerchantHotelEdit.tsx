import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Badge,
  Button,
  Card,
  Col,
  DatePicker,
  Divider,
  Form,
  Image,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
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
  DeleteOutlined,
  EditOutlined,
  EyeOutlined,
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
import { deleteHotelImage, fetchHotelImages, type HotelImageItem } from "../api/merchantImages";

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

  // ✅ 改：banner 改为带 id 的列表
  const [banners, setBanners] = useState<HotelImageItem[]>([]);
  const [auditStatus, setAuditStatus] = useState<0 | 1 | 2>(0);

  // 预览 & 编辑弹窗
  const [active, setActive] = useState<HotelImageItem | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  const [editOpen, setEditOpen] = useState(false);
  const [editSort, setEditSort] = useState<number>(0);

  const sortedBanners = useMemo(() => {
    return [...banners].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  }, [banners]);

  async function loadBanners() {
    if (!hotelId) return;
    try {
      const resp = await fetchHotelImages(hotelId);
      if (!resp?.ok || !resp.data) {
        msg.error(resp?.error ?? "加载 Banner 列表失败");
        return;
      }
      setBanners(resp.data.banner_images ?? []);
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "加载 Banner 失败");
    }
  }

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

      // ✅ Banner 改走新接口获取（带 id，支持删除）
      await loadBanners();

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
        openDate: d.hotel_info?.open_date ? (dayjs(d.hotel_info.open_date) as any) : undefined,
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
      await load(); // 重新加载刷新 audit_status / banners
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "请求失败");
    } finally {
      setSaving(false);
    }
  }

  /* ── 上传 Banner ── */
  async function handleBannerUpload(file: File) {
    if (!hotelId) return;
    setUploading(true);
    try {
      // sortOrder 用当前 banners 数量（取最大 sort_order 也行）
      const nextSort = sortedBanners.length ? sortedBanners[sortedBanners.length - 1].sort_order + 1 : 0;

      const resp = await uploadHotelBanner({ hotelId, file, sortOrder: nextSort });
      if (!resp?.ok) {
        msg.error(resp?.error ?? "上传失败");
        return;
      }
      msg.success("Banner 上传成功");

      // ✅ 上传后刷新 banner（带 id）
      await loadBanners();
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "上传失败");
    } finally {
      setUploading(false);
    }
  }

  function openPreview(item: HotelImageItem) {
    setActive(item);
    setPreviewOpen(true);
  }

  function openEdit(item: HotelImageItem) {
    setActive(item);
    setEditSort(item.sort_order ?? 0);
    setEditOpen(true);
  }

  async function onDelete(item: HotelImageItem) {
    if (!hotelId) return;
    try {
      const resp = await deleteHotelImage({
        hotelId,
        imageId: item.id,
        imageUrl: item.url, // 你后端要用它删 OSS
      });
      if (!resp?.ok) {
        msg.error(resp?.error ?? "删除失败");
        return;
      }
      msg.success(resp.message ?? "删除成功");

      // 本地移除 + 关闭弹窗（如果正在预览这张）
      setBanners((prev) => prev.filter((x) => String(x.id) !== String(item.id)));
      if (active && String(active.id) === String(item.id)) {
        setPreviewOpen(false);
        setActive(null);
      }
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "删除失败");
    }
  }

  async function confirmEditSort() {
    // ⚠️ 你后端还没写更新 sort_order 的接口，这里先做前端更新（不持久化）
    if (!active) return;
    setBanners((prev) =>
      prev.map((x) => (String(x.id) === String(active.id) ? { ...x, sort_order: editSort } : x))
    );
    msg.success("已更新排序（前端显示）— 后端补 PATCH 接口后可持久化");
    setEditOpen(false);
  }

  return (
    <>
      {ctx}
      <div style={{ padding: 24, maxWidth: 1200, margin: "0 auto" }}>
        {/* ── 顶部导航栏 ── */}
        <div style={{ width: "100%", display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 16 }}>
          <div style={{ display: "flex", gap: 16, alignItems: "flex-start" }}>
            <Button icon={<ArrowLeftOutlined />} onClick={() => nav(`/merchant/hotels/${hotelId}`)} size="large" style={{ borderRadius: 10 }}>
              返回详情
            </Button>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <Title level={3} style={{ margin: 0 }}>
                  编辑酒店
                </Title>
                {auditTag(auditStatus)}
              </div>
              <Text type="secondary" style={{ fontSize: 14, display: "block", marginTop: 4 }}>
                修改保存后，若酒店重新进入审核流程，审核状态将更新。
              </Text>
            </div>
          </div>

          <Button type="primary" icon={<SaveOutlined />} loading={saving} onClick={() => form.submit()} size="large" style={{ borderRadius: 10, background: "linear-gradient(135deg, #1677ff 0%, #4096ff 100%)", boxShadow: "0 4px 16px rgba(22, 119, 255, 0.35)" }}>
            保存修改
          </Button>
        </div>

        <div style={{ height: 24 }} />

        <Spin spinning={pageLoading}>
          {/* ── 基础信息表单 ── */}
          <Card
            title={<span style={{ fontSize: 16, fontWeight: 600 }}>基础信息</span>}
            style={{
              borderRadius: 20,
              boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
              marginBottom: 20,
            }}
          >
            <Form form={form} layout="vertical" onFinish={onSubmit}>
              <Row gutter={[20, 0]}>
                <Col span={12}>
                  <Form.Item label="酒店名称（中文）" name="name" rules={[{ required: true, message: "请输入酒店中文名" }]}>
                    <Input placeholder="例如：北京王府半岛酒店" allowClear />
                  </Form.Item>
                </Col>

                <Col span={12}>
                  <Form.Item label="酒店名称（英文）" name="nameEn">
                    <Input placeholder="The Peninsula Beijing" allowClear />
                  </Form.Item>
                </Col>

                <Col span={24}>
                  <Form.Item label="酒店地址" name="address" rules={[{ required: true, message: "请输入酒店详细地址" }]}>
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
                  <Form.Item label="行政区划 adcode（选填）" name="adcode" tooltip="选填：用于景点/地铁等周边信息匹配">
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
            title={<span style={{ fontSize: 16, fontWeight: 600 }}>Banner 图片管理</span>}
            style={{ borderRadius: 20, boxShadow: "0 10px 30px rgba(0,0,0,0.06)" }}
          >
            <Text type="secondary" style={{ display: "block", marginBottom: 16 }}>
              点击图片可预览；右上角可编辑/删除。上传后会自动追加到末尾（sortOrder = 最大 sort + 1）。
            </Text>

            {/* Banner 网格 */}
            {sortedBanners.length > 0 ? (
              <>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                    gap: 12,
                    marginBottom: 20,
                  }}
                >
                  {sortedBanners.map((item) => (
                    <BannerTile
                      key={String(item.id)}
                      item={item}
                      onPreview={() => openPreview(item)}
                      onEdit={() => openEdit(item)}
                      onDelete={() => onDelete(item)}
                    />
                  ))}
                </div>
                <Divider style={{ margin: "0 0 16px" }} />
              </>
            ) : (
              <Text type="secondary" style={{ display: "block", marginBottom: 16 }}>
                暂无 Banner 图片
              </Text>
            )}

            {/* 上传 */}
            <Space direction="vertical" style={{ width: "100%" }}>
              <Text strong>上传新 Banner</Text>
              <Upload
                accept="image/*"
                showUploadList={false}
                customRequest={({ file, onSuccess }) => {
                  handleBannerUpload(file as File).then(() => onSuccess?.("ok"));
                }}
                disabled={uploading}
              >
                <Button icon={<UploadOutlined />} loading={uploading}>
                  {uploading ? "上传中..." : "选择图片上传"}
                </Button>
              </Upload>
              <Text type="secondary" style={{ fontSize: 12 }}>
                上传成功后会从 /hotels/:hotelId/images 刷新列表（带 id，可删除）。
              </Text>
            </Space>
          </Card>
        </Spin>

        {/* 预览 Modal */}
        <Modal
          open={previewOpen}
          onCancel={() => setPreviewOpen(false)}
          footer={null}
          width={820}
          title="Banner 预览"
        >
          {!active ? null : (
            <div style={{ display: "grid", gridTemplateColumns: "1fr 240px", gap: 16 }}>
              <div
                style={{
                  borderRadius: 14,
                  overflow: "hidden",
                  border: "1px solid rgba(0,0,0,0.06)",
                  background: "#fafafa",
                }}
              >
                <Image src={active.url} alt="" style={{ width: "100%", maxHeight: 420, objectFit: "cover" }} />
              </div>

              <Card size="small" style={{ borderRadius: 14, background: "#fbfbfb" }}>
                <Space direction="vertical" style={{ width: "100%" }} size={10}>
                  <Text strong>操作</Text>

                  <Button icon={<EditOutlined />} onClick={() => openEdit(active)}>
                    编辑排序
                  </Button>

                  <Popconfirm
                    title="真的要删除这张 Banner 吗？"
                    description="删除后不可恢复。"
                    okText="删除"
                    okButtonProps={{ danger: true }}
                    cancelText="取消"
                    onConfirm={() => onDelete(active)}
                  >
                    <Button danger icon={<DeleteOutlined />}>
                      删除
                    </Button>
                  </Popconfirm>

                  <div style={{ height: 8 }} />

                  <Text type="secondary" style={{ fontSize: 12 }}>
                    id：{String(active.id)}
                  </Text>
                  <Text type="secondary" style={{ fontSize: 12 }}>
                    sort_order：{String(active.sort_order ?? 0)}
                  </Text>
                </Space>
              </Card>
            </div>
          )}
        </Modal>

        {/* 编辑 sort_order Modal（暂不持久化） */}
        <Modal
          open={editOpen}
          onCancel={() => setEditOpen(false)}
          onOk={confirmEditSort}
          okText="保存"
          cancelText="取消"
          title="编辑 Banner 排序"
        >
          <Space direction="vertical" style={{ width: "100%" }}>
            <Text type="secondary">sort_order 越小越靠前（目前仅前端显示，后端补接口后可持久化）。</Text>
            <InputNumber
              min={0}
              value={editSort}
              onChange={(v) => setEditSort(Number(v ?? 0))}
              style={{ width: "100%" }}
            />
          </Space>
        </Modal>
      </div>
    </>
  );
}

function BannerTile(props: {
  item: HotelImageItem;
  onPreview: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { item, onPreview, onEdit, onDelete } = props;

  return (
    <div
      style={{
        position: "relative",
        borderRadius: 12,
        overflow: "hidden",
        border: "1px solid rgba(0,0,0,0.08)",
        cursor: "pointer",
        background: "#fafafa",
      }}
      onClick={onPreview}
    >
      <img
        src={item.url}
        alt=""
        style={{ width: "100%", height: 130, objectFit: "cover", display: "block" }}
        loading="lazy"
      />

      {/* 左上角 sort_order */}
      <div style={{ position: "absolute", top: 10, left: 10 }}>
        <Badge count={`#${item.sort_order ?? 0}`} style={{ backgroundColor: "rgba(0,0,0,0.65)" }} />
      </div>

      {/* 右上角操作按钮：hover 才显示 */}
      <div
        className="banner-actions"
        style={{
          position: "absolute",
          top: 8,
          right: 8,
          display: "flex",
          gap: 6,
          opacity: 0,
          transform: "translateY(-4px)",
          transition: "all 140ms ease",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <Button size="small" icon={<EyeOutlined />} onClick={onPreview} />
        <Button size="small" icon={<EditOutlined />} onClick={onEdit} />
        <Popconfirm
          title="删除这张 Banner？"
          okText="删除"
          okButtonProps={{ danger: true }}
          cancelText="取消"
          onConfirm={onDelete}
        >
          <Button size="small" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      </div>

      <style>
        {`
          div:hover > .banner-actions {
            opacity: 1 !important;
            transform: translateY(0) !important;
          }
        `}
      </style>
    </div>
  );
}