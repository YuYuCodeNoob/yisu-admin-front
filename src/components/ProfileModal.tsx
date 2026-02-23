import { useState, useEffect } from "react";
import { Modal, Form, Input, Button, Space, Avatar, Upload, message } from "antd";
import { UserOutlined, CameraOutlined } from "@ant-design/icons";
import type { UploadFile } from "antd/es/upload";
import ImgCrop from "antd-img-crop";
import { updateProfile, uploadAvatar } from "../api/auth";
import { setAvatarUrl } from "../auth/token";
import { getDisplayName, getAvatarUrl } from "../auth/token";

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  themeColor: string;
  onSaveSuccess?: (newName: string, newAvatarUrl: string) => void;
}

export default function ProfileModal({ open, onClose, themeColor, onSaveSuccess }: ProfileModalProps) {
  const [msg, ctx] = message.useMessage();
  const [loading, setLoading] = useState(false);
  const [form] = Form.useForm();

  const storedName = getDisplayName();
  const storedAvatarUrl = getAvatarUrl();

  const [editName, setEditName] = useState(storedName || "");
  const [avatarFileList, setAvatarFileList] = useState<UploadFile[]>([]);
  const [currentAvatarUrl, setCurrentAvatarUrl] = useState(storedAvatarUrl || "");

  // 打开弹窗时初始化数据
  useEffect(() => {
    if (open) {
      setEditName(getDisplayName() || "");
      setCurrentAvatarUrl(getAvatarUrl() || "");
      setAvatarFileList([]);
    }
  }, [open]);

  // 保存用户信息
  async function handleSave() {
    if (!editName.trim()) {
      msg.error("请输入昵称");
      return;
    }

    setLoading(true);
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

      // 更新 localStorage 中的 display_name
      localStorage.setItem("displayName", editName.trim());

      msg.success("保存成功");
      onSaveSuccess?.(editName.trim(), newAvatarUrl);
      onClose();
    } catch (e: any) {
      msg.error(e?.response?.data?.error ?? e?.message ?? "保存失败");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      {ctx}
      <Modal
        title="编辑个人信息"
        open={open}
        onCancel={onClose}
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
              modalOk="确定"
              modalCancel="取消"
            >
              <Upload
                accept="image/*"
                showUploadList={false}
                beforeUpload={(file) => {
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
                    background: themeColor,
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
            <span style={{ color: "#8c8c8c", fontSize: 12 }}>点击头像更换</span>
          </div>
        </div>

        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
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
            <Button onClick={onClose}>取消</Button>
            <Button type="primary" onClick={handleSave} loading={loading}>
              保存
            </Button>
          </Space>
        </div>
      </Modal>
    </>
  );
}
