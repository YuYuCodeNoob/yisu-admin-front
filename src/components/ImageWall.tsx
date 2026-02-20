// src/components/ImageWall.tsx
import { useMemo, useState } from "react";
import { Image } from "antd";
import { PictureOutlined } from "@ant-design/icons";

export default function ImageWall(props: { urls?: string[]; height?: number }) {
  const { urls = [], height = 100 } = props;
  const [visible, setVisible] = useState(false);
  const previewItems = useMemo(() => urls.filter(Boolean), [urls]);

  if (!previewItems.length) {
    return (
      <div
        style={{
          height,
          borderRadius: 12,
          background: "linear-gradient(135deg, #f5f5f5 0%, #fafafa 100%)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          border: "1px dashed rgba(0, 0, 0, 0.15)",
          minWidth: 120,
        }}
      >
        <span style={{ color: "rgba(0, 0, 0, 0.35)", fontSize: 13 }}>
          <PictureOutlined style={{ marginRight: 6 }} />
          暂无图片
        </span>
      </div>
    );
  }

  return (
    <>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {previewItems.slice(0, 8).map((u, idx) => (
          <div
            key={u + idx}
            onClick={() => setVisible(true)}
            style={{
              width: height * 1.6,
              height,
              borderRadius: 12,
              overflow: "hidden",
              cursor: "pointer",
              background: "#f5f5f5",
              border: "1px solid rgba(0, 0, 0, 0.08)",
              transition: "all 0.2s ease",
            }}
            onMouseEnter={e => {
              e.currentTarget.style.transform = "scale(1.03)";
              e.currentTarget.style.boxShadow = "0 4px 12px rgba(0,0,0,0.15)";
            }}
            onMouseLeave={e => {
              e.currentTarget.style.transform = "scale(1)";
              e.currentTarget.style.boxShadow = "none";
            }}
          >
            <img
              src={u}
              alt=""
              style={{ width: "100%", height: "100%", objectFit: "cover" }}
              loading="lazy"
            />
          </div>
        ))}
        {previewItems.length > 8 && (
          <div
            style={{
              height,
              width: height * 1.6,
              borderRadius: 12,
              background: "linear-gradient(135deg, #f0f5ff 0%, #e6f7ff 100%)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              cursor: "pointer",
              border: "1px solid rgba(22, 119, 255, 0.2)",
            }}
            onClick={() => setVisible(true)}
          >
            <span style={{ color: "#1677ff", fontWeight: 500 }}>
              +{previewItems.length - 8} 张
            </span>
          </div>
        )}
      </div>

      <Image.PreviewGroup
        preview={{
          visible,
          onVisibleChange: setVisible,
        }}
        items={previewItems}
      />
    </>
  );
}
