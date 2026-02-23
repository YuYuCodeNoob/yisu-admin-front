import { useEffect, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Card, Col, Input, Row, Space, Table, Tag, Typography, message, Modal, Form, Select, Avatar, Upload, Image } from "antd";
import type { ColumnsType } from "antd/es/table";
import { ReloadOutlined, LogoutOutlined, CheckOutlined, CloseOutlined, SearchOutlined, UserOutlined, CameraOutlined, EyeOutlined } from "@ant-design/icons";
import type { UploadFile } from "antd/es/upload";
import ImgCrop from "antd-img-crop";
import { clearAuth, getDisplayName, getAvatarUrl, setAvatarUrl } from "../auth/token";
import {
  fetchAuditorHotels,
  auditHotel,
  onlineHotel,
  offlineHotel,
  fetchHotelDetail,
  type AuditorHotel,
  type HotelDetailInfo,
} from "../api/auditor";
import { updateProfile, uploadAvatar } from "../api/auth";

const { Title, Text } = Typography;

// Audit status: 0=pending, 1=approved, 2=rejected
function auditTag(status: number) {
  if (status === 1) return <Tag color="green">已通过</Tag>;
  if (status === 2) return <Tag color="red">已拒绝</Tag>;
  return <Tag color="gold">待审核</Tag>;
}

// Online status: 0=offline, 1=online
function onlineTag(status: number) {
  return status === 1 ? <Tag color="green">上线</Tag> : <Tag>下线</Tag>;
}

export default function AuditorHome() {
  const navigate = useNavigate();
  const storedName = getDisplayName();
  const storedAvatarUrl = getAvatarUrl();

  // 使用状态来管理用户信息，以便在修改后能实时更新
  const [userName, setUserName] = useState(storedName || "");
  const [userAvatarUrl, setUserAvatarUrl] = useState(storedAvatarUrl || "");

  const [msg, ctx] = message.useMessage();

  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<AuditorHotel[]>([]);
  const [total, setTotal] = useState(0);

  // 统计数据（独立于列表，避免筛选后数字变化）
  const [stats, setStats] = useState({ pending: 0, approved: 0, rejected: 0, total: 0 });

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [searchText, setSearchText] = useState("");
  const [auditFilter, setAuditFilter] = useState<number | "all">("all");

  // Audit modal
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [selectedHotel, setSelectedHotel] = useState<AuditorHotel | null>(null);
  const [auditAction, setAuditAction] = useState<1 | 2>(1);
  const [rejectReason, setRejectReason] = useState("");
  const [auditing, setAuditing] = useState(false);

  // 详情查看弹窗
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailData, setDetailData] = useState<HotelDetailInfo | null>(null);
  const [selectedHotelForDetail, setSelectedHotelForDetail] = useState<AuditorHotel | null>(null);

  // Online toggle
  const [togglingId, setTogglingId] = useState<string | null>(null);

  // 用户信息编辑相关
  const [profileModalOpen, setProfileModalOpen] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [editName, setEditName] = useState(userName);
  const [avatarFileList, setAvatarFileList] = useState<UploadFile[]>([]);
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState(userAvatarUrl);

  // 打开编辑弹窗时初始化数据
  function openProfileModal() {
    setEditName(userName);
    setCurrentAvatarUrl(userAvatarUrl);
    setAvatarFileList([]);
    setProfileModalOpen(true);
  }

  // 保存用户信息
  async function handleSaveProfile() {
    if (!editName.trim()) {
      msg.error("请输入昵称");
      return;
    }

    setProfileLoading(true);
    try {
      // 先更新昵称
      const profileResp = await updateProfile(editName.trim());
      if (!profileResp.ok) {
        msg.error(profileResp.message || "更新失败");
        return;
      }

      let newAvatarUrl = currentAvatarUrl;

      // 如果有新头像则上传
      if (avatarFileList.length > 0 && avatarFileList[0]?.originFileObj) {
        const avatarResp = await uploadAvatar(avatarFileList[0].originFileObj);
        if (avatarResp.ok) {
          newAvatarUrl = avatarResp.data.avatar_url;
          setAvatarUrl(avatarResp.data.avatar_url);
        }
      }

      // 更新本地状态
      setUserName(editName.trim());
      setUserAvatarUrl(newAvatarUrl);

      // 同时更新 localStorage 中的 display_name
      localStorage.setItem("displayName", editName.trim());

      msg.success("保存成功");
      setProfileModalOpen(false);
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "保存失败");
    } finally {
      setProfileLoading(false);
    }
  }

  // 上传前预览
  function handleAvatarChange(info: { fileList: UploadFile[] }) {
    setAvatarFileList(info.fileList.slice(-1));
  }

  async function loadData(p = page, ps = pageSize) {
    setLoading(true);
    try {
      const resp = await fetchAuditorHotels({
        page: p,
        pageSize: ps,
        audit_status: auditFilter,
        search: searchText || undefined,
      });
      if (!resp.ok) {
        msg.error("获取酒店列表失败");
        return;
      }
      setItems(resp.data.hotels);
      setTotal(resp.data.total);
      setPage(resp.data.page);
      setPageSize(resp.data.pageSize);

      // 如果是第一次加载（筛选条件为 all），则获取统计数据
      if (auditFilter === "all" && !searchText) {
        // 获取全部数据用于统计
        const allResp = await fetchAuditorHotels({
          page: 1,
          pageSize: 1000,
          audit_status: "all",
        });
        if (allResp.ok) {
          const hotels = allResp.data.hotels;
          setStats({
            pending: hotels.filter(h => h.audit_status === 0).length,
            approved: hotels.filter(h => h.audit_status === 1).length,
            rejected: hotels.filter(h => h.audit_status === 2).length,
            total: hotels.length,
          });
        }
      }
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? "请求失败");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData(1, pageSize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleSearch() {
    loadData(1, pageSize);
  }

  // 查看酒店详情
  async function openDetailModal(hotel: AuditorHotel) {
    setSelectedHotelForDetail(hotel);
    setDetailModalOpen(true);
    setDetailData(null);
    setDetailLoading(true);
    try {
      const resp = await fetchHotelDetail(hotel.id);
      if (resp.ok && resp.hotel) {
        setDetailData(resp.hotel);
      } else {
        msg.error("获取酒店详情失败");
        setDetailModalOpen(false);
      }
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? "请求失败");
      setDetailModalOpen(false);
    } finally {
      setDetailLoading(false);
    }
  }

  function openAuditModal(hotel: AuditorHotel, action: 1 | 2) {
    setSelectedHotel(hotel);
    setAuditAction(action);
    setRejectReason("");
    setAuditModalOpen(true);
  }

  async function handleAudit() {
    if (!selectedHotel) return;

    if (auditAction === 2 && !rejectReason.trim()) {
      msg.error("请输入拒绝原因");
      return;
    }

    setAuditing(true);
    try {
      const resp = await auditHotel(selectedHotel.id, {
        approved: auditAction === 1,
        reason: auditAction === 2 ? rejectReason : undefined,
      });

      if (!resp?.ok) {
        msg.error(resp?.error ?? "审核失败");
        return;
      }

      msg.success(auditAction === 1 ? "审核通过" : "已拒绝");
      setAuditModalOpen(false);

      // 刷新列表
      await loadData(page, pageSize);
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "请求失败");
    } finally {
      setAuditing(false);
    }
  }

  async function handleToggleOnline(hotel: AuditorHotel) {
    setTogglingId(hotel.id);
    try {
      const action = hotel.status === 1 ? offlineHotel : onlineHotel;
      const resp = await action(hotel.id);

      if (!resp?.ok) {
        msg.error(resp?.error ?? "操作失败");
        return;
      }

      msg.success(hotel.status === 1 ? "已下线" : "已上线");

      // 刷新列表
      await loadData(page, pageSize);

      // 刷新详情数据（如果详情弹窗已打开）
      if (detailModalOpen && selectedHotelForDetail) {
        const detailResp = await fetchHotelDetail(selectedHotelForDetail.id);
        if (detailResp.ok && detailResp.hotel) {
          setDetailData(detailResp.hotel);
        }
      }
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "请求失败");
    } finally {
      setTogglingId(null);
    }
  }

  function logout() {
    clearAuth();
    navigate("/login", { replace: true });
  }

  const columns: ColumnsType<AuditorHotel> = useMemo(() => [
    {
      title: "酒店",
      dataIndex: "name",
      key: "name",
      width: 220,
      render: (_, r) => (
        <div>
          <Text strong>{r.name}</Text>
          <br />
          <Text type="secondary" style={{ fontSize: 12 }}>{r.address}</Text>
        </div>
      ),
    },
    {
      title: "商户",
      dataIndex: "merchant_name",
      key: "merchant_name",
      width: 100,
      render: (v) => <Tag>{v}</Tag>,
    },
    {
      title: "星级",
      dataIndex: "star",
      key: "star",
      width: 80,
      render: (v) => <Text>{v} ★</Text>,
    },
    {
      title: "最低价",
      dataIndex: "min_price",
      key: "min_price",
      width: 100,
      render: (v) => <Text strong style={{ color: "#ff4d4f" }}>¥{v}</Text>,
    },
    {
      title: "审核状态",
      dataIndex: "audit_status",
      key: "audit_status",
      width: 120,
      render: (v) => auditTag(v),
    },
    {
      title: "上线状态",
      dataIndex: "status",
      key: "status",
      width: 100,
      render: (v) => onlineTag(v),
    },
    {
      title: "创建时间",
      dataIndex: "created_at",
      key: "created_at",
      width: 180,
      render: (v) => <Text type="secondary">{v ? new Date(v).toLocaleString() : '-'}</Text>,
    },
    {
      title: "操作",
      key: "action",
      width: 260,
      render: (_, r) => (
        <Space>
          <Button
            size="small"
            icon={<EyeOutlined />}
            onClick={() => openDetailModal(r)}
          >
            详情
          </Button>
          {r.audit_status === 0 && (
            <>
              <Button
                size="small"
                type="primary"
                icon={<CheckOutlined />}
                onClick={() => openAuditModal(r, 1)}
                style={{ background: "#52c41a", borderColor: "#52c41a" }}
              >
                通过
              </Button>
              <Button
                size="small"
                danger
                icon={<CloseOutlined />}
                onClick={() => openAuditModal(r, 2)}
              >
                拒绝
              </Button>
            </>
          )}
          {r.audit_status !== 0 && (
            <Button
              size="small"
              type={r.status === 1 ? "default" : "primary"}
              icon={r.status === 1 ? <CloseOutlined /> : <CheckOutlined />}
              onClick={() => handleToggleOnline(r)}
              loading={togglingId === r.id}
            >
              {r.status === 1 ? "下线" : "上线"}
            </Button>
          )}
        </Space>
      ),
    },
  ], [togglingId, page, pageSize]);

  return (
    <>
      {ctx}
      <div style={{ padding: 24, maxWidth: 1600, margin: "0 auto" }}>
        {/* Header */}
        <div style={{
          background: "linear-gradient(135deg, #52c41a 0%, #73d13d 100%)",
          borderRadius: 16,
          padding: 24,
          marginBottom: 24,
          color: "#fff",
          boxShadow: "0 8px 24px rgba(82, 196, 26, 0.3)"
        }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 16 }}>
            <div>
              <Title level={3} style={{ margin: 0, color: "#fff" }}>
                审核员后台
              </Title>
              <Text style={{ color: "rgba(255,255,255,0.85)", fontSize: 14 }}>
                欢迎，{userName ?? "审核员"}。审核酒店申请，管理上下线。
              </Text>
            </div>
            <Space>
              <div
                onClick={openProfileModal}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 8,
                  padding: "4px 12px",
                  background: "rgba(255,255,255,0.2)",
                  borderRadius: 20,
                  cursor: "pointer",
                  border: "1px solid rgba(255,255,255,0.3)",
                }}
              >
                <Avatar
                  size={28}
                  src={currentAvatarUrl}
                  icon={!currentAvatarUrl && <UserOutlined />}
                  style={{ background: "#fff", color: "#52c41a" }}
                />
                <Text style={{ color: "#fff", fontSize: 13 }}>{userName}</Text>
              </div>
              <Button
                icon={<ReloadOutlined />}
                onClick={() => loadData(page, pageSize)}
                style={{ background: "rgba(255,255,255,0.2)", border: "1px solid rgba(255,255,255,0.3)", color: "#fff" }}
              >
                刷新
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

        {/* Stats Cards */}
        <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
          <Col xs={24} sm={12} lg={6}>
            <Card
              style={{
                borderRadius: 12,
                border: "none",
                boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                cursor: "pointer",
              }}
              onClick={() => {
                setAuditFilter(0);
                loadData(1, pageSize);
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 12,
                  background: "linear-gradient(135deg, #faad14 0%, #ffc53d 100%)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  userSelect: "none",
                }}>
                  <Text style={{ fontSize: 20, color: "#fff", userSelect: "none" }}>⏳</Text>
                </div>
                <div>
                  <Text type="secondary" style={{ userSelect: "none" }}>待审核</Text>
                  <Title level={3} style={{ margin: 0, userSelect: "none" }}>{stats.pending}</Title>
                </div>
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card
              style={{
                borderRadius: 12,
                border: "none",
                boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                cursor: "pointer",
              }}
              onClick={() => {
                setAuditFilter(1);
                loadData(1, pageSize);
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 12,
                  background: "linear-gradient(135deg, #52c41a 0%, #73d13d 100%)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  userSelect: "none",
                }}>
                  <Text style={{ fontSize: 20, color: "#fff", userSelect: "none" }}>✓</Text>
                </div>
                <div>
                  <Text type="secondary" style={{ userSelect: "none" }}>已通过</Text>
                  <Title level={3} style={{ margin: 0, userSelect: "none" }}>{stats.approved}</Title>
                </div>
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card
              style={{
                borderRadius: 12,
                border: "none",
                boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                cursor: "pointer",
              }}
              onClick={() => {
                setAuditFilter(2);
                loadData(1, pageSize);
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 12,
                  background: "linear-gradient(135deg, #ff4d4f 0%, #ff7875 100%)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  userSelect: "none",
                }}>
                  <Text style={{ fontSize: 20, color: "#fff", userSelect: "none" }}>✕</Text>
                </div>
                <div>
                  <Text type="secondary" style={{ userSelect: "none" }}>已拒绝</Text>
                  <Title level={3} style={{ margin: 0, userSelect: "none" }}>{stats.rejected}</Title>
                </div>
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card
              style={{
                borderRadius: 12,
                border: "none",
                boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                cursor: "pointer",
              }}
              onClick={() => {
                setAuditFilter("all");
                loadData(1, pageSize);
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 12,
                  background: "linear-gradient(135deg, #1677ff 0%, #4096ff 100%)",
                  display: "flex", alignItems: "center", justifyContent: "center",
                  userSelect: "none",
                }}>
                  <Text style={{ fontSize: 20, color: "#fff", userSelect: "none" }}>🏨</Text>
                </div>
                <div>
                  <Text type="secondary" style={{ userSelect: "none" }}>总酒店数</Text>
                  <Title level={3} style={{ margin: 0, userSelect: "none" }}>{stats.total}</Title>
                </div>
              </div>
            </Card>
          </Col>
        </Row>

        {/* Filter Bar */}
        <Card style={{ borderRadius: 16, boxShadow: "0 10px 30px rgba(0,0,0,0.06)", border: "none", marginBottom: 24 }} bodyStyle={{ padding: 16 }}>
          <Row gutter={[16, 16]} align="middle">
            <Col xs={24}>
              <Input
                placeholder="搜索酒店名称/地址"
                prefix={<SearchOutlined />}
                value={searchText}
                onChange={e => setSearchText(e.target.value)}
                onPressEnter={handleSearch}
                allowClear
              />
            </Col>
            <Col>
              <Text type="secondary">共 {total} 条结果</Text>
            </Col>
          </Row>
        </Card>

        {/* Table */}
        <Card style={{ borderRadius: 16, boxShadow: "0 10px 30px rgba(0,0,0,0.06)", border: "none" }} bodyStyle={{ padding: 0 }}>
          <Table
            rowKey="id"
            loading={loading}
            columns={columns}
            dataSource={items}
            scroll={{ x: 1200 }}
            pagination={{
              current: page,
              pageSize,
              total,
              showTotal: (total) => `共 ${total} 条记录`,
              showSizeChanger: true,
              onChange: (p, ps) => {
                setPage(p);
                setPageSize(ps);
                loadData(p, ps);
              },
            }}
          />
        </Card>
      </div>

      {/* Audit Modal */}
      <Modal
        title={auditAction === 1 ? "审核通过" : "审核拒绝"}
        open={auditModalOpen}
        onCancel={() => setAuditModalOpen(false)}
        footer={null}
        centered
      >
        {selectedHotel && (
          <div>
            <Card size="small" style={{ marginBottom: 16, background: "#fafafa" }}>
              <Text strong>{selectedHotel.name}</Text>
              <br />
              <Text type="secondary">{selectedHotel.address}</Text>
            </Card>

            {auditAction === 2 ? (
              <Form layout="vertical">
                <Form.Item label="拒绝原因" required>
                  <Input.TextArea
                    rows={3}
                    placeholder="请输入拒绝原因，以便商户修改"
                    value={rejectReason}
                    onChange={e => setRejectReason(e.target.value)}
                  />
                </Form.Item>
              </Form>
            ) : (
              <div style={{ padding: "16px 0", textAlign: "center" }}>
                <Text>确认通过该酒店的审核申请？</Text>
              </div>
            )}

            <div style={{ textAlign: "right", marginTop: 24 }}>
              <Space>
                <Button onClick={() => setAuditModalOpen(false)}>取消</Button>
                <Button
                  type="primary"
                  danger={auditAction === 2}
                  onClick={handleAudit}
                  loading={auditing}
                  style={auditAction === 1 ? { background: "#52c41a", borderColor: "#52c41a" } : {}}
                >
                  {auditAction === 1 ? "确认通过" : "确认拒绝"}
                </Button>
              </Space>
            </div>
          </div>
        )}
      </Modal>

      {/* 酒店详情弹窗 */}
      <Modal
        title="酒店详情"
        open={detailModalOpen}
        onCancel={() => setDetailModalOpen(false)}
        footer={null}
        width={800}
        centered
      >
        {detailLoading ? (
          <div style={{ textAlign: "center", padding: 40 }}>加载中...</div>
        ) : detailData ? (
          <div>
            {/* Banner 图 */}
            {detailData.images?.bannerUrls && detailData.images.bannerUrls.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <Text strong style={{ display: "block", marginBottom: 8 }}>Banner 图</Text>
                <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 8 }}>
                  {detailData.images.bannerUrls.map((url, idx) => (
                    <img
                      key={idx}
                      src={url}
                      alt={`banner-${idx}`}
                      style={{ height: 120, borderRadius: 8, objectFit: "cover" }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* 基础信息 */}
            <div style={{
              display: "grid",
              gridTemplateColumns: "repeat(2, 1fr)",
              gap: 12,
              padding: 16,
              background: "#fafafa",
              borderRadius: 12,
              marginBottom: 16,
            }}>
              <div><Text type="secondary">酒店名称：</Text><Text strong>{detailData.name}</Text></div>
              <div><Text type="secondary">酒店星级：</Text><Text strong>{detailData.star} ★</Text></div>
              <div><Text type="secondary">最低价：</Text><Text strong>¥ {detailData.min_price}</Text></div>
              <div><Text type="secondary">地址：</Text><Text strong>{detailData.address}</Text></div>
              <div><Text type="secondary">行政区划：</Text><Text strong>{detailData.adcode || "-"}</Text></div>
              <div><Text type="secondary">商户名称：</Text><Text strong>{selectedHotelForDetail?.merchant_name || "-"}</Text></div>
              <div><Text type="secondary">英文名：</Text><Text strong>{detailData.hotel_info?.name_en || "-"}</Text></div>
              <div><Text type="secondary">电话：</Text><Text strong>{detailData.hotel_info?.phone || "-"}</Text></div>
              <div><Text type="secondary">开业时间：</Text><Text strong>{detailData.hotel_info?.open_date ? String(detailData.hotel_info.open_date).slice(0, 10) : "-"}</Text></div>
              <div><Text type="secondary">审核状态：</Text>{auditTag(selectedHotelForDetail?.audit_status ?? detailData?.audit_status)}</div>
              <div><Text type="secondary">上线状态：</Text>{detailData.status === 1 ? <Tag color="green">上线</Tag> : <Tag>下线</Tag>}</div>
            </div>

            {/* 简介 */}
            {detailData.hotel_info?.desc && (
              <div style={{ marginBottom: 16 }}>
                <Text strong style={{ display: "block", marginBottom: 8 }}>简介</Text>
                <div style={{
                  padding: 16,
                  background: "#fafafa",
                  borderRadius: 12,
                  border: "1px solid rgba(0,0,0,0.06)",
                }}>
                  <Text style={{ lineHeight: 1.8 }}>{detailData.hotel_info.desc}</Text>
                </div>
              </div>
            )}

            {/* 详情图 */}
            {detailData.images?.detailUrls && detailData.images.detailUrls.length > 0 && (
              <div style={{ marginBottom: 16 }}>
                <Text strong style={{ display: "block", marginBottom: 8 }}>详情图</Text>
                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                  {detailData.images.detailUrls.map((url, idx) => (
                    <img
                      key={idx}
                      src={url}
                      alt={`detail-${idx}`}
                      style={{ height: 100, borderRadius: 8, objectFit: "cover" }}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* 房型信息 */}
            {detailData.roomTypes && detailData.roomTypes.length > 0 && (
              <div>
                <Text strong style={{ display: "block", marginBottom: 8 }}>房型信息</Text>
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))", gap: 12 }}>
                  {detailData.roomTypes.map((rt) => (
                    <div key={rt.id} style={{ padding: 12, background: "#fafafa", borderRadius: 12 }}>
                      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                        <Text strong style={{ fontSize: 15 }}>{rt.name}</Text>
                        {(selectedHotelForDetail?.status ?? detailData.status) === 0 ? (
                          <Tag color="default">下架</Tag>
                        ) : (
                          <Tag color={rt.status === 1 ? "green" : "default"}>{rt.status === 1 ? "上架" : "下架"}</Tag>
                        )}
                      </div>
                      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4, fontSize: 13 }}>
                        <div><Text type="secondary">价格：</Text><Text strong style={{ color: "#ff4d4f" }}>¥{rt.price}</Text>{rt.room_space && <Text type="secondary"> | {rt.room_space}㎡</Text>}</div>
                        <div><Text type="secondary">库存：</Text><Text>{rt.stock} 间</Text></div>
                        <div><Text type="secondary">床型：</Text><Text>{["单床", "双床", "大床", "多床"][rt.bed_type] || "未知"}</Text></div>
                        <div><Text type="secondary">入住人数：</Text><Text>{rt.capacity} 人</Text></div>
                        <div><Text type="secondary">早餐：</Text><Text>{rt.breakfast_included === 1 ? "含早" : "不含早"}</Text></div>
                        <div><Text type="secondary">退款：</Text><Text>{rt.refundable === 1 ? "可退" : "不可退"}</Text></div>
                      </div>
                      {rt.images && rt.images.length > 0 && (
                        <div style={{ marginTop: 8 }}>
                          <Text type="secondary" style={{ fontSize: 12 }}>房型图片：</Text>
                          <div style={{ display: "flex", gap: 4, marginTop: 4, flexWrap: "wrap" }}>
                            {rt.images.map((img) => (
                              <div key={img.id} style={{ width: 60, height: 45, borderRadius: 4, overflow: "hidden" }}>
                                <Image
                                  src={img.url}
                                  alt=""
                                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                  preview={{ mask: <span>预览</span> }}
                                />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : null}
      </Modal>

      {/* 用户信息编辑弹窗 */}
      <Modal
        title="编辑个人信息"
        open={profileModalOpen}
        onCancel={() => setProfileModalOpen(false)}
        footer={null}
        centered
        width={400}
      >
        <div style={{ textAlign: "center", padding: "16px 0" }}>
          <div style={{ position: "relative", display: "inline-block" }}>
            <Avatar
              size={80}
              src={avatarFileList[0]?.url || currentAvatarUrl}
              icon={!currentAvatarUrl && !avatarFileList[0]?.url && <UserOutlined />}
              style={{ background: "#f0f0f0", color: "#999" }}
            />
            <ImgCrop
              modalTitle="裁剪头像"
              aspect={1}
              circularCrop
              modalOk="确定"
              modalCancel="取消"
            >
              <Upload
                accept="image/*"
                showUploadList={false}
                beforeUpload={(file) => {
                  // 创建预览 URL
                  const url = URL.createObjectURL(file);
                  setAvatarFileList([{
                    uid: '-1',
                    name: file.name,
                    url,
                    originFileObj: file,
                  } as UploadFile]);
                  return false;
                }}
                fileList={avatarFileList}
              >
                <div
                  style={{
                    position: "absolute",
                    bottom: 0,
                    right: 0,
                    width: 28,
                    height: 28,
                    borderRadius: "50%",
                    background: "#52c41a",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    border: "2px solid #fff",
                  }}
                >
                  <CameraOutlined style={{ color: "#fff", fontSize: 12 }} />
                </div>
              </Upload>
            </ImgCrop>
          </div>
          <div style={{ marginTop: 8 }}>
            <Text type="secondary" style={{ fontSize: 12 }}>点击头像更换</Text>
          </div>
        </div>

        <Form layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item label="昵称" required>
            <Input
              placeholder="请输入昵称"
              value={editName}
              onChange={e => setEditName(e.target.value)}
              maxLength={64}
            />
          </Form.Item>
        </Form>

        <div style={{ textAlign: "right", marginTop: 16 }}>
          <Space>
            <Button onClick={() => setProfileModalOpen(false)}>取消</Button>
            <Button type="primary" onClick={handleSaveProfile} loading={profileLoading}>
              保存
            </Button>
          </Space>
        </div>
      </Modal>
    </>
  );
}
