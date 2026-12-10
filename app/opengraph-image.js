import { ImageResponse } from "next/og";
import { TOTAL_TOOLS } from "@/lib/tools";

export const alt = "Mediabytez — every creative tool, right in your browser";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#f7f6f2",
          padding: "76px",
          fontFamily: "sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "22px" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              width: "92px",
              height: "92px",
              borderRadius: "26px",
              background: "linear-gradient(135deg,#ff4d97,#b45cff 55%,#42b4ff)",
              color: "#fff",
              fontSize: "54px",
              fontWeight: 700,
            }}
          >
            m
          </div>
          <div style={{ fontSize: "38px", fontWeight: 600, color: "#141414" }}>
            mediabytez
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column" }}>
          <div
            style={{
              fontSize: "82px",
              fontWeight: 700,
              color: "#141414",
              lineHeight: 1.04,
              letterSpacing: "-3px",
            }}
          >
            Every creative tool,
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "82px",
              fontWeight: 700,
              lineHeight: 1.04,
              letterSpacing: "-3px",
            }}
          >
            <span style={{ color: "#141414" }}>right in your</span>
            <span style={{ color: "#ff4d97", marginLeft: "20px" }}>browser.</span>
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            fontSize: "27px",
            color: "#4a4846",
          }}
        >
          <div>{`${TOTAL_TOOLS}+ free tools · no account, ever`}</div>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "12px",
                height: "12px",
                borderRadius: "999px",
                background: "#22c55e",
              }}
            />
            100% in your browser
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
