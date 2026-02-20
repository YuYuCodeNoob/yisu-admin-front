import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Card, Col, Input, Row, Space, Table, Tag, Typography, message, Modal, Form, Select } from "antd";
import type { ColumnsType } from "antd/es/table";
import { ReloadOutlined, LogoutOutlined, CheckOutlined, CloseOutlined, SearchOutlined } from "@ant-design/icons";
import { clearAuth, getDisplayName } from "../auth/token";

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

// Mock data for auditor
interface HotelItem {
  id: string;
  name: string;
  address: string;
  star: number;
  minPrice: number;
  auditStatus: 0 | 1 | 2;
  onlineStatus: 0 | 1;
  merchantName: string;
  createTime: string;
}

const mockHotels: HotelItem[] = [
  { id: "1", name: "北京王府半岛酒店", address: "北京市东城区王府井", star: 5, minPrice: 2888, auditStatus: 0, onlineStatus: 0, merchantName: "商户A", createTime: "2024-01-15" },
  { id: "2", name: "上海外滩华尔道夫酒店", address: "上海市黄浦区中山东一路", star: 5, minPrice: 3888, auditStatus: 1, onlineStatus: 1, merchantName: "商户B", createTime: "2024-01-10" },
  { id: "3", name: "杭州西子湖四季酒店", address: "杭州市西湖区灵隐路", star: 5, minPrice: 3588, auditStatus: 2, onlineStatus: 0, merchantName: "商户C", createTime: "2024-01-08" },
  { id: "4", name: "广州白天鹅宾馆", address: "广州市荔湾区沙面大街", star: 4, minPrice: 1288, auditStatus: 0, onlineStatus: 0, merchantName: "商户D", createTime: "2024-01-20" },
  { id: "5", name: "深圳华侨城洲际酒店", address: "深圳市南山区华侨城", star: 5, minPrice: 2588, auditStatus: 1, onlineStatus: 1, merchantName: "商户E", createTime: "2024-01-12" },
];

export default function AuditorHome() {
  const navigate = useNavigate();
  const name = getDisplayName();
  const [msg, ctx] = message.useMessage();

  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<HotelItem[]>([]);
  const [filteredItems, setFilteredItems] = useState<HotelItem[]>([]);
  const [searchText, setSearchText] = useState("");
  const [auditFilter, setAuditFilter] = useState<number | "all">("all");

  // Audit modal
  const [auditModalOpen, setAuditModalOpen] = useState(false);
  const [selectedHotel, setSelectedHotel] = useState<HotelItem | null>(null);
  const [auditAction, setAuditAction] = useState<1 | 2>(1);
  const [rejectReason, setRejectReason] = useState("");
  const [auditing, setAuditing] = useState(false);

  // Online toggle
  const [togglingId, setTogglingId] = useState<string | null>(null);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    filterData();
  }, [items, searchText, auditFilter]);

  function loadData() {
    setLoading(true);
    // Simulate API call
    setTimeout(() => {
      setItems(mockHotels);
      setLoading(false);
    }, 500);
  }

  function filterData() {
    let result = [...items];

    // Search filter
    if (searchText) {
      const lower = searchText.toLowerCase();
      result = result.filter(item =>
        item.name.toLowerCase().includes(lower) ||
        item.address.toLowerCase().includes(lower) ||
        item.merchantName.toLowerCase().includes(lower)
      );
    }

    // Audit status filter
    if (auditFilter !== "all") {
      result = result.filter(item => item.auditStatus === auditFilter);
    }

    setFilteredItems(result);
  }

  function openAuditModal(hotel: HotelItem, action: 1 | 2) {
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
    // Simulate API call
    await new Promise(resolve => setTimeout(resolve, 800));

    setItems(prev => prev.map(item =>
      item.id === selectedHotel.id
        ? { ...item, auditStatus: auditAction as 0 | 1 | 2 }
        : item
    ));

    msg.success(auditAction === 1 ? "审核通过" : "已拒绝");
    setAuditModalOpen(false);
    setAuditing(false);
  }

  async function handleToggleOnline(hotel: HotelItem) {
    setTogglingId(hotel.id);
    await new Promise(resolve => setTimeout(resolve, 500));

    setItems(prev => prev.map(item =>
      item.id === hotel.id
        ? { ...item, onlineStatus: item.onlineStatus === 1 ? 0 : 1 as 0 | 1 }
        : item
    ));

    msg.success(hotel.onlineStatus === 1 ? "已下线" : "已上线");
    setTogglingId(null);
  }

  function logout() {
    clearAuth();
    navigate("/login", { replace: true });
  }

  const columns: ColumnsType<HotelItem> = [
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
      dataIndex: "merchantName",
      key: "merchantName",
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
      dataIndex: "minPrice",
      key: "minPrice",
      width: 100,
      render: (v) => <Text strong style={{ color: "#ff4d4f" }}>¥{v}</Text>,
    },
    {
      title: "审核状态",
      dataIndex: "auditStatus",
      key: "auditStatus",
      width: 120,
      render: (v) => (
        <Space direction="vertical" size={4}>
          {auditTag(v)}
          {v === 2 && (
            <Text type="secondary" style={{ fontSize: 12 }}>
              原因: 信息不完整
            </Text>
          )}
        </Space>
      ),
    },
    {
      title: "上线状态",
      dataIndex: "onlineStatus",
      key: "onlineStatus",
      width: 100,
      render: (v) => onlineTag(v),
    },
    {
      title: "创建时间",
      dataIndex: "createTime",
      key: "createTime",
      width: 120,
      render: (v) => <Text type="secondary">{v}</Text>,
    },
    {
      title: "操作",
      key: "action",
      width: 200,
      render: (_, r) => (
        <Space>
          {r.auditStatus === 0 && (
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
          {r.auditStatus !== 0 && (
            <Button
              size="small"
              type={r.onlineStatus === 1 ? "default" : "primary"}
              icon={r.onlineStatus === 1 ? <CloseOutlined /> : <CheckOutlined />}
              onClick={() => handleToggleOnline(r)}
              loading={togglingId === r.id}
            >
              {r.onlineStatus === 1 ? "下线" : "上线"}
            </Button>
          )}
        </Space>
      ),
    },
  ];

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
                欢迎，{name ?? "审核员"}。审核酒店申请，管理上下线。
              </Text>
            </div>
            <Space>
              <Button
                icon={<ReloadOutlined />}
                onClick={loadData}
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
            <Card hoverable style={{ borderRadius: 12, border: "none", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 12,
                  background: "linear-gradient(135deg, #faad14 0%, #ffc53d 100%)",
                  display: "flex", alignItems: "center", justifyContent: "center"
                }}>
                  <Text style={{ fontSize: 20, color: "#fff" }}>⏳</Text>
                </div>
                <div>
                  <Text type="secondary">待审核</Text>
                  <Title level={3} style={{ margin: 0 }}>{items.filter(i => i.auditStatus === 0).length}</Title>
                </div>
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card hoverable style={{ borderRadius: 12, border: "none", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 12,
                  background: "linear-gradient(135deg, #52c41a 0%, #73d13d 100%)",
                  display: "flex", alignItems: "center", justifyContent: "center"
                }}>
                  <Text style={{ fontSize: 20, color: "#fff" }}>✓</Text>
                </div>
                <div>
                  <Text type="secondary">已通过</Text>
                  <Title level={3} style={{ margin: 0 }}>{items.filter(i => i.auditStatus === 1).length}</Title>
                </div>
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card hoverable style={{ borderRadius: 12, border: "none", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 12,
                  background: "linear-gradient(135deg, #ff4d4f 0%, #ff7875 100%)",
                  display: "flex", alignItems: "center", justifyContent: "center"
                }}>
                  <Text style={{ fontSize: 20, color: "#fff" }}>✕</Text>
                </div>
                <div>
                  <Text type="secondary">已拒绝</Text>
                  <Title level={3} style={{ margin: 0 }}>{items.filter(i => i.auditStatus === 2).length}</Title>
                </div>
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card hoverable style={{ borderRadius: 12, border: "none", boxShadow: "0 4px 12px rgba(0,0,0,0.08)" }}>
              <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
                <div style={{
                  width: 48, height: 48, borderRadius: 12,
                  background: "linear-gradient(135deg, #1677ff 0%, #4096ff 100%)",
                  display: "flex", alignItems: "center", justifyContent: "center"
                }}>
                  <Text style={{ fontSize: 20, color: "#fff" }}>🏨</Text>
                </div>
                <div>
                  <Text type="secondary">总酒店数</Text>
                  <Title level={3} style={{ margin: 0 }}>{items.length}</Title>
                </div>
              </div>
            </Card>
          </Col>
        </Row>

        {/* Filter Bar */}
        <Card style={{ borderRadius: 16, boxShadow: "0 10px 30px rgba(0,0,0,0.06)", border: "none", marginBottom: 24 }} bodyStyle={{ padding: 16 }}>
          <Row gutter={[16, 16]} align="middle">
            <Col xs={24} sm={12} md={8}>
              <Input
                placeholder="搜索酒店名称/地址/商户"
                prefix={<SearchOutlined />}
                value={searchText}
                onChange={e => setSearchText(e.target.value)}
                allowClear
              />
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Select
                style={{ width: "100%" }}
                value={auditFilter}
                onChange={setAuditFilter}
                options={[
                  { label: "全部状态", value: "all" },
                  { label: "待审核", value: 0 },
                  { label: "已通过", value: 1 },
                  { label: "已拒绝", value: 2 },
                ]}
              />
            </Col>
            <Col>
              <Text type="secondary">共 {filteredItems.length} 条结果</Text>
            </Col>
          </Row>
        </Card>

        {/* Table */}
        <Card style={{ borderRadius: 16, boxShadow: "0 10px 30px rgba(0,0,0,0.06)", border: "none" }} bodyStyle={{ padding: 0 }}>
          <Table
            rowKey="id"
            loading={loading}
            columns={columns}
            dataSource={filteredItems}
            scroll={{ x: 1200 }}
            pagination={{
              pageSize: 10,
              showTotal: (total) => `共 ${total} 条记录`,
              showSizeChanger: true,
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
    </>
  );
}
