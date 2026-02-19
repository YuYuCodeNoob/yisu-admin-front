// src/components/ImageWall.tsx
import React, { useMemo, useState } from "react";
import { Image } from "antd";

export default function ImageWall(props: { urls?: string[]; height?: number }) {
  const { urls = [], height = 92 } = props;
  const [visible, setVisible] = useState(false);
  const previewItems = useMemo(() => urls.filter(Boolean), [urls]);

  if (!previewItems.length) return <span style={{ color: "rgba(0,0,0,0.45)" }}>暂无图片</span>;

  return (
    <>
      <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
        {previewItems.slice(0, 8).map((u) => (
          <div
            key={u}
            onClick={() => setVisible(true)}
            style={{
              width: height * 1.6,
              height,
              borderRadius: 12,
              overflow: "hidden",
              cursor: "pointer",
              background: "#f5f5f5",
              border: "1px solid rgba(0,0,0,0.06)",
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
          <div style={{ alignSelf: "center", color: "rgba(0,0,0,0.45)" }}>
            +{previewItems.length - 8} 张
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
