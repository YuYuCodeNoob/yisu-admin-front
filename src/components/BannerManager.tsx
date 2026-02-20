import React, { useEffect, useMemo, useState } from "react";
import {
  Badge,
  Button,
  Card,
  Image,
  InputNumber,
  Modal,
  Popconfirm,
  Space,
  Typography,
  message,
} from "antd";
import { DeleteOutlined, EditOutlined, EyeOutlined, ReloadOutlined } from "@ant-design/icons";
import { deleteHotelImage, fetchHotelImages, type HotelImageItem } from "../api/merchantImages";

const { Title, Text } = Typography;

export default function BannerManager(props: { hotelId: string }) {
  const { hotelId } = props;
  const [msg, ctx] = message.useMessage();

  const [loading, setLoading] = useState(false);
  const [banners, setBanners] = useState<HotelImageItem[]>([]);

  // 预览/操作 Modal
  const [active, setActive] = useState<HotelImageItem | null>(null);
  const [previewOpen, setPreviewOpen] = useState(false);

  // “编辑 sortOrder”的弹窗
  const [editOpen, setEditOpen] = useState(false);
  const [editSort, setEditSort] = useState<number>(0);

  async function load() {
    if (!hotelId) return;
    setLoading(true);
    try {
      const resp = await fetchHotelImages(hotelId);
      if (!resp?.ok || !resp.data) {
        msg.error(resp?.error ?? "加载 Banner 失败");
        return;
      }
      // 只取 banner_images
      setBanners(resp.data.banner_images ?? []);
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "请求失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hotelId]);

  const sorted = useMemo(() => {
    // 防止后端没按 sort_order 排好
    return [...banners].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  }, [banners]);

  async function onDelete(item: HotelImageItem) {
    try {
      const resp = await deleteHotelImage({
        hotelId,
        imageId: item.id,
        imageUrl: item.url, // 你后端用于删除 OSS
      });
      if (!resp?.ok) {
        msg.error(resp?.error ?? "删除失败");
        return;
      }
      msg.success(resp.message ?? "删除成功");

      // 本地移除 + 也可 load() 重新拉取
      setBanners((prev) => prev.filter((x) => String(x.id) !== String(item.id)));
      if (active && String(active.id) === String(item.id)) {
        setPreviewOpen(false);
        setActive(null);
      }
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "请求失败");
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

  async function confirmEdit() {
    // ✅ 你后端还没写 “更新 sort_order” 的接口，这里先做 UI 级更新
    if (!active) return;

    setBanners((prev) =>
      prev.map((x) =>
        String(x.id) === String(active.id)
          ? { ...x, sort_order: editSort }
          : x
      )
    );

    msg.success("已更新排序（前端）— 后端 PATCH 接口补上后我帮你接通持久化");
    setEditOpen(false);
  }

  return (
    <>
      {ctx}
      <Card
        style={{
          borderRadius: 18,
          boxShadow: "0 10px 30px rgba(0,0,0,0.06)",
        }}
        bodyStyle={{ padding: 16 }}
        title={
          <Space style={{ width: "100%", justifyContent: "space-between" }}>
            <Space>
              <Title level={5} style={{ margin: 0 }}>
                Banner 图片管理
              </Title>
              <Text type="secondary">点击图片可预览 / 操作</Text>
            </Space>

            <Button icon={<ReloadOutlined />} loading={loading} onClick={load}>
              刷新
            </Button>
          </Space>
        }
      >
        {!sorted.length ? (
          <Text type="secondary">暂无 Banner 图片</Text>
        ) : (
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
              gap: 12,
            }}
          >
            {sorted.map((item) => (
              <BannerCard
                key={String(item.id)}
                item={item}
                loading={loading}
                onPreview={() => openPreview(item)}
                onEdit={() => openEdit(item)}
                onDelete={() => onDelete(item)}
              />
            ))}
          </div>
        )}
      </Card>

      {/* 预览 + 右侧操作栏 */}
      <Modal
        open={previewOpen}
        onCancel={() => setPreviewOpen(false)}
        footer={null}
        width={820}
        styles={{ body: { padding: 16 } }}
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
              <Image
                src={active.url}
                alt=""
                style={{ width: "100%", maxHeight: 420, objectFit: "cover" }}
              />
            </div>

            <Card
              size="small"
              style={{ borderRadius: 14, background: "#fbfbfb" }}
              bodyStyle={{ padding: 12 }}
            >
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

      {/* 编辑排序弹窗（后端补 PATCH 后我再帮你接通） */}
      <Modal
        open={editOpen}
        onCancel={() => setEditOpen(false)}
        onOk={confirmEdit}
        okText="保存"
        cancelText="取消"
        title="编辑 Banner 排序"
      >
        <Space direction="vertical" style={{ width: "100%" }}>
          <Text type="secondary">
            sort_order 越小越靠前（目前仅前端生效，后端补接口后可持久化）。
          </Text>
          <InputNumber
            min={0}
            value={editSort}
            onChange={(v) => setEditSort(Number(v ?? 0))}
            style={{ width: "100%" }}
          />
        </Space>
      </Modal>
    </>
  );
}

function BannerCard(props: {
  item: HotelImageItem;
  loading: boolean;
  onPreview: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const { item, onPreview, onEdit, onDelete } = props;

  return (
    <div
      style={{
        position: "relative",
        borderRadius: 14,
        overflow: "hidden",
        border: "1px solid rgba(0,0,0,0.06)",
        background: "#fafafa",
        cursor: "pointer",
      }}
      onClick={onPreview}
    >
      <img
        src={item.url}
        alt=""
        style={{ width: "100%", height: 140, objectFit: "cover", display: "block" }}
        loading="lazy"
      />

      {/* 左上角显示 sort_order */}
      <div style={{ position: "absolute", top: 10, left: 10 }}>
        <Badge
          count={`#${item.sort_order ?? 0}`}
          style={{ backgroundColor: "rgba(0,0,0,0.65)" }}
        />
      </div>

      {/* 右上角操作按钮：hover 可见 */}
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
          transition: "all 120ms ease",
        }}
        onClick={(e) => e.stopPropagation()}
      >
        <Button size="small" icon={<EyeOutlined />} onClick={onPreview} />
        <Button size="small" icon={<EditOutlined />} onClick={onEdit} />
        <Popconfirm
          title="真的要删除这张 Banner 吗？"
          okText="删除"
          okButtonProps={{ danger: true }}
          cancelText="取消"
          onConfirm={onDelete}
        >
          <Button size="small" danger icon={<DeleteOutlined />} />
        </Popconfirm>
      </div>

      {/* hover 时显示 actions */}
      <style>
        {`
          .banner-actions {
            pointer-events: auto;
          }
          div:hover > .banner-actions {
            opacity: 1 !important;
            transform: translateY(0) !important;
          }
        `}
      </style>
    </div>
  );
}