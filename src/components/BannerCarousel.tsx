// src/components/BannerCarousel.tsx
import { Carousel } from "antd";
import { PictureOutlined } from "@ant-design/icons";

export default function BannerCarousel(props: { urls?: string[]; height?: number }) {
  const { urls = [], height = 360 } = props;

  if (!urls.length) {
    return (
      <div
        style={{
          height,
          borderRadius: 20,
          background: "linear-gradient(135deg, #f5f5f5 0%, #fafafa 100%)",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          color: "rgba(0,0,0,0.35)",
          border: "1px solid rgba(0,0,0,0.06)",
        }}
      >
        <PictureOutlined style={{ fontSize: 48, marginBottom: 12 }} />
        <span style={{ fontSize: 14 }}>暂无 Banner 图片</span>
      </div>
    );
  }

  return (
    <div
      style={{
        borderRadius: 20,
        overflow: "hidden",
        border: "1px solid rgba(0,0,0,0.08)",
        boxShadow: "0 8px 24px rgba(0,0,0,0.08)",
      }}
    >
      <Carousel
        autoplay
        dots={{ className: "banner-dots" }}
        effect="fade"
      >
        {urls.map((u, idx) => (
          <div key={u}>
            <div
              style={{
                height,
                background: "#000",
                position: "relative",
              }}
            >
              <img
                src={u}
                alt={`Banner ${idx + 1}`}
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                  opacity: 0.96,
                }}
                loading="lazy"
              />
              {/* Gradient overlay for better text visibility if needed */}
              <div
                style={{
                  position: "absolute",
                  bottom: 0,
                  left: 0,
                  right: 0,
                  height: 80,
                  background: "linear-gradient(transparent, rgba(0,0,0,0.3))",
                  pointerEvents: "none",
                }}
              />
            </div>
          </div>
        ))}
      </Carousel>
    </div>
  );
}
