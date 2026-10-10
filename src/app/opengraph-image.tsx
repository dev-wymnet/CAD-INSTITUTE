import { ImageResponse } from "next/og";
import { site } from "@/content/site";

// Default share image for social media (brief §15) until brand artwork exists.
export const alt = `${site.name}: ${site.tagline}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#080d0d",
          padding: 72,
          color: "#ffffff",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 40, fontWeight: 700 }}>
          <div style={{ display: "flex", width: 30, height: 30, background: "#3ddcff" }} />
          CAD Institute
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 72, fontWeight: 700, lineHeight: 1.05, letterSpacing: -2 }}>{site.headline}</div>
          <div style={{ fontSize: 30, color: "#899698" }}>Telecommunications · Smart Infrastructure · IoT · Robotics</div>
        </div>
        <div style={{ fontSize: 32, fontWeight: 600, color: "#3ddcff" }}>{site.tagline}</div>
      </div>
    ),
    size,
  );
}
