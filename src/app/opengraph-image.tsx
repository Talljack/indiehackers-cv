import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt =
  "indiehackers.cv — Profitable Indie Projects, Founder Stories & Verified CV";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background:
            "linear-gradient(135deg, #050507 0%, #091814 55%, #070B14 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top brand bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "12px",
                background: "rgba(16,185,129,0.18)",
                border: "2px solid rgba(52,211,153,0.6)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#34D399",
                fontSize: "24px",
                fontWeight: 900,
              }}
            >
              &gt;_
            </div>
            <div style={{ display: "flex", fontSize: "28px", fontWeight: 800 }}>
              <span>indiehackers</span>
              <span style={{ color: "#34D399" }}>.cv</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              padding: "10px 20px",
              borderRadius: "999px",
              background: "rgba(52,211,153,0.14)",
              border: "1.5px solid rgba(52,211,153,0.4)",
              color: "#6EE7B7",
              fontSize: "18px",
              fontWeight: 700,
            }}
          >
            VERIFIED PROOF-OF-WORK
          </div>
        </div>

        {/* Center headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
          <div
            style={{
              fontSize: "68px",
              fontWeight: 900,
              lineHeight: 1.08,
              letterSpacing: "-2px",
              display: "flex",
              flexDirection: "column",
            }}
          >
            <span>Profitable Indie Projects,</span>
            <span style={{ color: "#34D399" }}>
              Founder Stories &amp; Verified CV.
            </span>
          </div>
          <div
            style={{
              fontSize: "26px",
              color: "#A1A1AA",
              maxWidth: "960px",
              lineHeight: 1.38,
              display: "flex",
            }}
          >
            Real MRR breakdowns, founder growth playbooks, 5-second landing page
            audits, and 6-platform launch toolkits.
          </div>
        </div>

        {/* Bottom stats strip */}
        <div
          style={{
            display: "flex",
            gap: "24px",
            borderTop: "1px solid rgba(255,255,255,0.12)",
            paddingTop: "26px",
          }}
        >
          {[
            ["50+", "Profitable Projects"],
            ["24+", "Founder Playbooks"],
            ["6 Channels", "Stripe · Creem · Paddle"],
          ].map(([val, label]) => (
            <div
              key={label}
              style={{
                display: "flex",
                alignItems: "baseline",
                gap: "10px",
                padding: "10px 18px",
                borderRadius: "14px",
                background: "rgba(255,255,255,0.04)",
                border: "1px solid rgba(255,255,255,0.1)",
              }}
            >
              <span
                style={{ fontSize: "26px", fontWeight: 900, color: "#34D399" }}
              >
                {val}
              </span>
              <span style={{ fontSize: "18px", color: "#D4D4D8" }}>
                {label}
              </span>
            </div>
          ))}
        </div>
      </div>
    ),
    { ...size }
  );
}
