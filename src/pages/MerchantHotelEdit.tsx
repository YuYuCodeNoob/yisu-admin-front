import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  Button,
  Card,
  Col,
  DatePicker,
  Divider,
  Empty,
  Form,
  Image,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Spin,
  Switch,
  Tag,
  Typography,
  Upload,
  message,
} from "antd";
import {
  ArrowLeftOutlined,
  DeleteOutlined,
  EditOutlined,
  SaveOutlined,
  UploadOutlined,
} from "@ant-design/icons";
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  horizontalListSortingStrategy,
  useSortable,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import dayjs from "dayjs";

import {
  fetchMerchantHotelDetail,
  updateMerchantHotel,
  uploadHotelBanner,
  fetchRoomTypes,
  createRoomType,
  updateRoomType,
  deleteRoomType,
  uploadRoomTypeImage,
  deleteRoomTypeImage,
  type UpdateHotelReq,
  type RoomType,
  type CreateRoomTypeReq,
} from "../api/merchant";
import { deleteHotelImage, fetchHotelImages, updateBannerSorts, type HotelImageItem } from "../api/merchantImages";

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
  const [bannerOrderChanged, setBannerOrderChanged] = useState(false);
  const [savingSort, setSavingSort] = useState(false);
  const [originalBanners, setOriginalBanners] = useState<HotelImageItem[]>([]);
  const [detailImages, setDetailImages] = useState<HotelImageItem[]>([]);
  const [auditStatus, setAuditStatus] = useState<0 | 1 | 2>(0);

  // 房型管理
  const [roomTypes, setRoomTypes] = useState<RoomType[]>([]);
  const [roomTypesLoading, setRoomTypesLoading] = useState(false);
  const [roomTypeModalOpen, setRoomTypeModalOpen] = useState(false);
  const [roomTypeModalMode, setRoomTypeModalMode] = useState<"add" | "edit">("add");
  const [editingRoomType, setEditingRoomType] = useState<RoomType | null>(null);
  const [roomTypeForm] = Form.useForm<CreateRoomTypeReq>();
  const [roomTypeSaving, setRoomTypeSaving] = useState(false);
  const [roomTypeNewImages, setRoomTypeNewImages] = useState<File[]>([]); // 添加房型时上传的图片

  // 房型图片预览（用于删除后关闭弹窗）
  const [_, setRoomTypeImageModalOpen] = useState(false);
  const [uploadingRoomTypeImage, setUploadingRoomTypeImage] = useState<string | null>(null);

  // 预览 & 编辑弹窗
  const [active, setActive] = useState<HotelImageItem | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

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
      setDetailImages(resp.data.detail_images ?? []);
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "加载 Banner 失败");
    }
  }

  // 加载房型列表
  async function loadRoomTypes() {
    if (!hotelId) return;
    setRoomTypesLoading(true);
    try {
      const resp = await fetchRoomTypes(hotelId);
      if (!resp?.ok) {
        msg.error(resp?.error ?? "加载房型失败");
        return;
      }
      setRoomTypes(resp.data ?? []);
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "加载房型失败");
    } finally {
      setRoomTypesLoading(false);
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
    loadRoomTypes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hotelId]);

  // dnd-kit sensors
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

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

  function handleDragStart() {
    // 保存原始顺序，用于取消时恢复
    setOriginalBanners([...banners]);
  }

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!over || active.id === over.id) return;

    setBanners((items) => {
      const oldIndex = items.findIndex((item) => String(item.id) === String(active.id));
      const newIndex = items.findIndex((item) => String(item.id) === String(over.id));
      const newItems = arrayMove(items, oldIndex, newIndex);
      // 更新 sort_order
      const updated = newItems.map((item, idx) => ({ ...item, sort_order: idx }));
      setBannerOrderChanged(true);
      return updated;
    });
  }

  function cancelBannerSort() {
    setBanners(originalBanners);
    setBannerOrderChanged(false);
  }

  async function saveBannerSorts() {
    if (!hotelId) return;
    setSavingSort(true);
    try {
      const orders = banners.map((item, idx) => ({
        imageId: item.id,
        sortOrder: idx,
      }));
      const resp = await updateBannerSorts({ hotelId, orders });
      if (!resp?.ok) {
        msg.error(resp?.error ?? "保存排序失败");
        return;
      }
      msg.success("排序已保存");
      setBannerOrderChanged(false);
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "保存排序失败");
    } finally {
      setSavingSort(false);
    }
  }

  // ===== 房型管理函数 =====

  function openAddRoomType() {
    setRoomTypeModalMode("add");
    setEditingRoomType(null);
    setRoomTypeNewImages([]); // 清空待上传图片
    roomTypeForm.resetFields();
    roomTypeForm.setFieldsValue({
      bed_type: 0,
      capacity: 2,
      breakfast_included: 0,
      refundable: 1,
      price: 0,
      stock: 0,
      status: 1,
      room_space: undefined,
    });
    setRoomTypeModalOpen(true);
  }

  function openEditRoomType(rt: RoomType) {
    setRoomTypeModalMode("edit");
    setEditingRoomType(rt);
    roomTypeForm.setFieldsValue({
      name: rt.name,
      bed_type: rt.bed_type,
      capacity: rt.capacity,
      breakfast_included: rt.breakfast_included,
      refundable: rt.refundable,
      price: rt.price,
      stock: rt.stock,
      status: rt.status,
      room_space: rt.room_space ?? undefined,
    });
    setRoomTypeModalOpen(true);
  }

  async function onRoomTypeSubmit(values: CreateRoomTypeReq) {
    if (!hotelId) return;
    setRoomTypeSaving(true);
    try {
      if (roomTypeModalMode === "add") {
        const resp = await createRoomType(hotelId, values, roomTypeNewImages);
        if (!resp?.ok) {
          msg.error(resp?.error ?? "添加房型失败");
          return;
        }
        msg.success("房型添加成功");
        setRoomTypeNewImages([]); // 清空图片
      } else if (editingRoomType) {
        const resp = await updateRoomType(editingRoomType.id, values);
        if (!resp?.ok) {
          msg.error(resp?.error ?? "更新房型失败");
          return;
        }
        msg.success("房型更新成功");
      }
      setRoomTypeModalOpen(false);
      await loadRoomTypes();
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "操作失败");
    } finally {
      setRoomTypeSaving(false);
    }
  }

  async function onDeleteRoomType(rt: RoomType) {
    try {
      const resp = await deleteRoomType(rt.id);
      if (!resp?.ok) {
        msg.error(resp?.error ?? "删除房型失败");
        return;
      }
      msg.success("房型删除成功");
      await loadRoomTypes();
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "删除失败");
    }
  }

  async function handleRoomTypeImageUpload(roomTypeId: string, file: File) {
    setUploadingRoomTypeImage(roomTypeId);
    try {
      const nextSort = 0;
      const resp = await uploadRoomTypeImage(roomTypeId, file, nextSort);
      if (!resp?.ok) {
        msg.error(resp?.error ?? "上传房型图片失败");
        return;
      }
      msg.success("房型图片上传成功");
      await loadRoomTypes();
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "上传失败");
    } finally {
      setUploadingRoomTypeImage(null);
    }
  }

  async function handleDeleteRoomTypeImage(roomTypeId: string, imageId: string) {
    try {
      const resp = await deleteRoomTypeImage(roomTypeId, imageId);
      if (!resp?.ok) {
        msg.error(resp?.error ?? "删除图片失败");
        return;
      }
      msg.success("图片删除成功");
      await loadRoomTypes();
      setRoomTypeImageModalOpen(false);
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "删除失败");
    }
  }

  // ===== 详情图上传 =====
  async function handleDetailImageUpload(file: File) {
    if (!hotelId) return;
    setUploading(true);
    try {
      const nextSort = detailImages.length ? detailImages[detailImages.length - 1].sort_order + 1 : 0;
      const { uploadHotelImage } = await import("../api/merchant");
      const resp = await uploadHotelImage({ hotelId, file, sortOrder: nextSort, image_type: 2 });
      if (!resp?.ok) {
        msg.error(resp?.error ?? "上传详情图失败");
        return;
      }
      msg.success("详情图上传成功");
      await loadBanners();
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "上传失败");
    } finally {
      setUploading(false);
    }
  }

  async function onDeleteDetailImage(item: HotelImageItem) {
    if (!hotelId) return;
    try {
      const resp = await deleteHotelImage({
        hotelId,
        imageId: item.id,
        imageUrl: item.url,
      });
      if (!resp?.ok) {
        msg.error(resp?.error ?? "删除失败");
        return;
      }
      msg.success("删除成功");
      setDetailImages((prev) => prev.filter((x) => String(x.id) !== String(item.id)));
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "删除失败");
    }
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
              拖拽图片调整顺序
            </Text>

            {/* Banner 网格 */}
            {banners.length > 0 ? (
              <>
                <DndContext sensors={sensors} collisionDetection={closestCenter} onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
                  <SortableContext
                    items={banners.map((b) => String(b.id))}
                    strategy={horizontalListSortingStrategy}
                  >
                    <div
                      style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                        gap: 12,
                        marginBottom: 16,
                      }}
                    >
                      {banners.map((item) => (
                        <SortableBanner
                          key={String(item.id)}
                          item={item}
                          onPreview={() => openPreview(item)}
                          onDelete={() => onDelete(item)}
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>

                {/* 保存排序按钮 - 放在右下角 */}
                {bannerOrderChanged && (
                  <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 12, gap: 8, marginBottom: 16 }}>
                    <Button onClick={cancelBannerSort}>取消</Button>
                    <Button type="primary" onClick={saveBannerSorts} loading={savingSort} icon={<SaveOutlined />}>
                      保存排序
                    </Button>
                  </div>
                )}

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
              {/* <Text type="secondary" style={{ fontSize: 12 }}>
                上传成功后会从 /hotels/:hotelId/images 刷新列表（带 id，可删除）。
              </Text> */}
            </Space>
          </Card>

          {/* ── 详情图片管理 ── */}
          <Card
            title={<span style={{ fontSize: 16, fontWeight: 600 }}>详情图片管理</span>}
            style={{ borderRadius: 20, boxShadow: "0 10px 30px rgba(0,0,0,0.06)", marginTop: 20 }}
          >
            <Text type="secondary" style={{ display: "block", marginBottom: 16 }}>
              展示酒店特色设施、周边环境等详细信息图片。
            </Text>

            {detailImages.length > 0 ? (
              <>
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))",
                    gap: 12,
                    marginBottom: 20,
                  }}
                >
                  {detailImages.map((item) => (
                    <div
                      key={String(item.id)}
                      style={{
                        position: "relative",
                        borderRadius: 12,
                        overflow: "hidden",
                        border: "1px solid rgba(0,0,0,0.08)",
                        background: "#fafafa",
                      }}
                    >
                      <img
                        src={item.url}
                        alt=""
                        style={{ width: "100%", height: 130, objectFit: "cover", display: "block" }}
                        loading="lazy"
                      />
                      <div
                        style={{
                          position: "absolute",
                          top: 8,
                          right: 8,
                        }}
                      >
                        <Popconfirm
                          title="删除这张详情图？"
                          okText="删除"
                          okButtonProps={{ danger: true }}
                          cancelText="取消"
                          onConfirm={() => onDeleteDetailImage(item)}
                        >
                          <Button size="small" danger icon={<DeleteOutlined />} />
                        </Popconfirm>
                      </div>
                    </div>
                  ))}
                </div>
                <Divider style={{ margin: "0 0 16px" }} />
              </>
            ) : (
              <Text type="secondary" style={{ display: "block", marginBottom: 16 }}>
                暂无详情图片
              </Text>
            )}

            <Space direction="vertical" style={{ width: "100%" }}>
              <Text strong>上传新详情图</Text>
              <Upload
                accept="image/*"
                showUploadList={false}
                customRequest={({ file, onSuccess }) => {
                  handleDetailImageUpload(file as File).then(() => onSuccess?.("ok"));
                }}
                disabled={uploading}
              >
                <Button icon={<UploadOutlined />} loading={uploading}>
                  {uploading ? "上传中..." : "选择图片上传"}
                </Button>
              </Upload>
            </Space>
          </Card>

          {/* ── 房型管理 ── */}
          <Card
            title={
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                <span style={{ fontSize: 16, fontWeight: 600 }}>房型管理</span>
                <Button type="primary" onClick={openAddRoomType} >
                  添加房型
                </Button>
              </div>
            }
            style={{ borderRadius: 20, boxShadow: "0 10px 30px rgba(0,0,0,0.06)", marginTop: 20 }}
          >
            <Spin spinning={roomTypesLoading}>
              {roomTypes.length > 0 ? (
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fill, minmax(320px, 1fr))",
                    gap: 16,
                  }}
                >
                  {roomTypes.map((rt) => (
                    <Card
                      key={rt.id}
                      size="small"
                      style={{ borderRadius: 12 }}
                      actions={[
                        <Button type="text" icon={<EditOutlined />} onClick={() => openEditRoomType(rt)}>
                          编辑
                        </Button>,
                        <Popconfirm
                          title={`确定删除房型"${rt.name}"吗？`}
                          okText="删除"
                          okButtonProps={{ danger: true }}
                          cancelText="取消"
                          onConfirm={() => onDeleteRoomType(rt)}
                        >
                          <Button type="text" danger icon={<DeleteOutlined />}>
                            删除
                          </Button>
                        </Popconfirm>,
                      ]}
                    >
                      <Card.Meta
                        title={rt.name}
                        description={
                          <Space direction="vertical" style={{ width: "100%" }} size={4}>
                            <Text>
                              价格: <Text strong>¥{rt.price}</Text> / 晚
                              {rt.room_space && <Text type="secondary"> | 面积: {rt.room_space}㎡</Text>}
                            </Text>
                            <Text type="secondary">
                              床型: {["单床", "双床", "大床", "多床"][rt.bed_type] || "未知"} | 入住人数: {rt.capacity}人
                            </Text>
                            <Text type="secondary">
                              早餐: {rt.breakfast_included === 1 ? "含早" : "不含早"} | 退款: {rt.refundable === 1 ? "可退" : "不可退"}
                            </Text>
                            <Text type="secondary">库存: {rt.stock}间 | 状态: {rt.status === 1 ? "上架" : "下架"}</Text>

                            {/* 房型图片 */}
                            <Divider style={{ margin: "8px 0" }} />
                            <Text strong>房型图片</Text>
                            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                              {rt.images && rt.images.length > 0 ? (
                                rt.images.map((img) => (
                                  <div
                                    key={img.id}
                                    style={{
                                      position: "relative",
                                      width: 80,
                                      height: 60,
                                      borderRadius: 6,
                                      overflow: "hidden",
                                    }}
                                  >
                                    <img
                                      src={img.url}
                                      alt=""
                                      style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                    />
                                    <Popconfirm
                                      title="删除这张图片？"
                                      okText="删除"
                                      okButtonProps={{ danger: true }}
                                      cancelText="取消"
                                      onConfirm={() => handleDeleteRoomTypeImage(rt.id, img.id)}
                                    >
                                      <Button
                                        size="small"
                                        danger
                                        icon={<DeleteOutlined />}
                                        style={{
                                          position: "absolute",
                                          top: 2,
                                          right: 2,
                                          padding: "2px 6px",
                                          minWidth: 0,
                                        }}
                                      />
                                    </Popconfirm>
                                  </div>
                                ))
                              ) : (
                                <Text type="secondary">暂无图片</Text>
                              )}
                              <Upload
                                accept="image/*"
                                showUploadList={false}
                                customRequest={({ file, onSuccess }) => {
                                  handleRoomTypeImageUpload(rt.id, file as File).then(() => onSuccess?.("ok"));
                                }}
                                disabled={uploadingRoomTypeImage === rt.id}
                              >
                                <Button size="small" icon={<UploadOutlined />} loading={uploadingRoomTypeImage === rt.id}>
                                  上传
                                </Button>
                              </Upload>
                            </div>
                          </Space>
                        }
                      />
                    </Card>
                  ))}
                </div>
              ) : (
                <Empty description="暂无房型，请点击上方按钮添加" />
              )}
            </Spin>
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
                </Space>
              </Card>
            </div>
          )}
        </Modal>

        {/* 房型管理 Modal */}
        <Modal
          open={roomTypeModalOpen}
          onCancel={() => setRoomTypeModalOpen(false)}
          title={roomTypeModalMode === "add" ? "添加房型" : "编辑房型"}
          footer={null}
          destroyOnClose
        >
          <Form
            form={roomTypeForm}
            layout="vertical"
            onFinish={onRoomTypeSubmit}
            initialValues={{
              bed_type: 0,
              capacity: 2,
              breakfast_included: 0,
              refundable: 1,
              price: 0,
              stock: 0,
              status: 1,
            }}
          >
            <Form.Item
              label="房型名称"
              name="name"
              rules={[{ required: true, message: "请输入房型名称" }]}
            >
              <Input placeholder="例如：豪华大床房" />
            </Form.Item>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item label="床型" name="bed_type">
                  <Select>
                    <Select.Option value={0}>单床</Select.Option>
                    <Select.Option value={1}>双床</Select.Option>
                    <Select.Option value={2}>大床</Select.Option>
                    <Select.Option value={3}>多床</Select.Option>
                  </Select>
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="入住人数" name="capacity">
                  <InputNumber min={1} max={10} style={{ width: "100%" }} />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={8}>
                <Form.Item label="价格（元/晚）" name="price" rules={[{ required: true, message: "请输入价格" }]}>
                  <InputNumber min={0} precision={2} style={{ width: "100%" }} />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item label="面积（㎡）" name="room_space">
                  <InputNumber min={0} precision={2} style={{ width: "100%" }} placeholder="可选" />
                </Form.Item>
              </Col>
              <Col span={8}>
                <Form.Item label="库存（间）" name="stock">
                  <InputNumber min={0} style={{ width: "100%" }} />
                </Form.Item>
              </Col>
            </Row>

            <Row gutter={16}>
              <Col span={12}>
                <Form.Item label="早餐" name="breakfast_included" valuePropName="checked">
                  <Switch checkedChildren="含早" unCheckedChildren="不含早" />
                </Form.Item>
              </Col>
              <Col span={12}>
                <Form.Item label="退款政策" name="refundable" valuePropName="checked">
                  <Switch checkedChildren="可退" unCheckedChildren="不可退" />
                </Form.Item>
              </Col>
            </Row>

            <Form.Item label="状态" name="status" valuePropName="checked">
              <Switch checkedChildren="上架" unCheckedChildren="下架" />
            </Form.Item>

            {/* 添加房型时上传图片 */}
            {roomTypeModalMode === "add" && (
              <Form.Item label="房型图片（可选）">
                <Upload
                  accept="image/*"
                  listType="picture-card"
                  showUploadList={true}
                  beforeUpload={(file) => {
                    setRoomTypeNewImages((prev) => [...prev, file]);
                    return false; // 阻止自动上传
                  }}
                  fileList={roomTypeNewImages.map((file, index) => ({
                    uid: String(index),
                    name: file.name,
                    status: "done",
                    url: URL.createObjectURL(file),
                  }))}
                  onRemove={(file) => {
                    const uid = String(file.uid);
                    setRoomTypeNewImages((prev) => prev.filter((_, i) => String(i) !== uid));
                  }}
                >
                  <div>
                    <UploadOutlined />
                    <div style={{ marginTop: 8 }}>上传图片</div>
                  </div>
                </Upload>
                <Text type="secondary" style={{ fontSize: 12 }}>
                  最多可上传 10 张图片
                </Text>
              </Form.Item>
            )}

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
              <Button onClick={() => setRoomTypeModalOpen(false)}>取消</Button>
              <Button type="primary" htmlType="submit" loading={roomTypeSaving}>
                {roomTypeModalMode === "add" ? "添加" : "保存"}
              </Button>
            </div>
          </Form>
        </Modal>
      </div>
    </>
  );
}

function SortableBanner(props: {
  item: HotelImageItem;
  onPreview: () => void;
  onDelete: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: String(props.item.id),
  });

  const style: React.CSSProperties = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.5 : 1,
    zIndex: isDragging ? 1000 : 1,
    cursor: "grab",
  };

  return (
    <div ref={setNodeRef} style={style} {...attributes} {...listeners}>
      <BannerTile {...props} />
    </div>
  );
}

function BannerTile(props: {
  item: HotelImageItem;
  onPreview: () => void;
  onDelete: () => void;
}) {
  const { item, onPreview, onDelete } = props;

  return (
    <div
      style={{
        position: "relative",
        borderRadius: 12,
        overflow: "hidden",
        border: "1px solid rgba(0,0,0,0.08)",
        background: "#fafafa",
        cursor: "pointer",
      }}
      onClick={onPreview}
    >
      <img
        src={item.url}
        alt=""
        style={{ width: "100%", height: 130, objectFit: "cover", display: "block" }}
        loading="lazy"
      />

      {/* 右上角删除按钮 */}
      <Popconfirm
        title="删除这张 Banner？"
        okText="删除"
        okButtonProps={{ danger: true }}
        cancelText="取消"
        onConfirm={onDelete}
      >
        <Button
          size="small"
          danger
          icon={<DeleteOutlined />}
          style={{
            position: "absolute",
            top: 8,
            right: 8,
            opacity: 0.6,
          }}
        />
      </Popconfirm>
    </div>
  );
}