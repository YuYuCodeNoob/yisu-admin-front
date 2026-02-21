import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Card, Space, Table, Tag, Typography, message, Popconfirm, Modal, Form, Input, Upload, Avatar } from "antd";
import type { ColumnsType } from "antd/es/table";
import { PlusOutlined, ReloadOutlined, LogoutOutlined, DeleteOutlined, UserOutlined, CameraOutlined } from "@ant-design/icons";
import type { UploadFile } from "antd/es/upload";
import ImgCrop from "antd-img-crop";

import { clearAuth, getDisplayName, getAvatarUrl, setAvatarUrl } from "../auth/token";
import { fetchMerchantHotels, deleteMerchantHotel, type MerchantHotel } from "../api/merchant";
import { updateProfile, uploadAvatar } from "../api/auth";
import RejectReasonPopover from "../components/RejectReasonPopover";

const { Title, Text } = Typography;

// 上线状态：0=下线 1=上线
function onlineTag(status: MerchantHotel["status"]) {
  return status === 1 ? <Tag color="green">上线</Tag> : <Tag>下线</Tag>;
}

export default function MerchantHome() {
  const nav = useNavigate();
  const storedName = getDisplayName();
  const storedAvatarUrl = getAvatarUrl();

  // 使用状态来管理用户信息，以便在修改后能实时更新
  const [userName, setUserName] = useState(storedName || "");
  const [userAvatarUrl, setUserAvatarUrl] = useState(storedAvatarUrl || "");

  const [msg, ctx] = message.useMessage();

  const [loading, setLoading] = useState(false);
  const [items, setItems] = useState<MerchantHotel[]>([]);
  const [total, setTotal] = useState(0);

  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  const [reviewCache, setReviewCache] = useState<Record<string, any>>({});
  const [deletingId, setDeletingId] = useState<string | null>(null);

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
                欢迎，{userName ?? "商户"}。这里展示你名下的酒店列表。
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
                  style={{ background: "#fff", color: "#1677ff" }}
                />
                <Text style={{ color: "#fff", fontSize: 13 }}>{userName}</Text>
              </div>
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
                    background: "#1677ff",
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
