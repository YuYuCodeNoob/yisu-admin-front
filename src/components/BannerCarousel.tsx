// src/components/BannerCarousel.tsx
import React from "react";
import { Carousel } from "antd";

export default function BannerCarousel(props: { urls?: string[]; height?: number }) {
  const { urls = [], height = 320 } = props;
  if (!urls.length) {
    return (
      <div
        style={{
          height,
          borderRadius: 18,
          background: "linear-gradient(135deg, #f5f5f5, #fafafa)",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          color: "rgba(0,0,0,0.45)",
          border: "1px solid rgba(0,0,0,0.06)",
        }}
      >
        暂无 Banner 图片
      </div>
    );
  }

  return (
    <div style={{ borderRadius: 18, overflow: "hidden", border: "1px solid rgba(0,0,0,0.06)" }}>
      <Carousel autoplay dots>
        {urls.map((u) => (
          <div key={u}>
            <div style={{ height, background: "#000" }}>
              <img
                src={u}
                alt=""
                style={{ width: "100%", height: "100%", objectFit: "cover", opacity: 0.96 }}
              />
            </div>
          </div>
        ))}
      </Carousel>
    </div>
  );
}
