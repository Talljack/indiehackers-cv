import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

export const runtime = "edge";

const THEMES = {
  obsidian: {
    bg: "linear-gradient(135deg, #050507 0%, #0A1814 55%, #070B12 100%)",
    accent: "#34D399",
    accentSoft: "rgba(52,211,153,0.14)",
    accentBorder: "rgba(52,211,153,0.4)",
    text: "#FFFFFF",
    muted: "#A1A1AA",
    cardBg: "rgba(255,255,255,0.04)",
    cardBorder: "rgba(255,255,255,0.12)",
  },
  amber: {
    bg: "linear-gradient(135deg, #0B0805 0%, #1C1308 55%, #09090D 100%)",
    accent: "#FBBF24",
    accentSoft: "rgba(251,191,36,0.15)",
    accentBorder: "rgba(251,191,36,0.45)",
    text: "#FFFFFF",
    muted: "#D4D4D8",
    cardBg: "rgba(255,255,255,0.04)",
    cardBorder: "rgba(251,191,36,0.22)",
  },
  cobalt: {
    bg: "linear-gradient(135deg, #050711 0%, #0D1633 55%, #070B14 100%)",
    accent: "#38BDF8",
    accentSoft: "rgba(56,189,248,0.14)",
    accentBorder: "rgba(56,189,248,0.4)",
    text: "#FFFFFF",
    muted: "#94A3B8",
    cardBg: "rgba(255,255,255,0.04)",
    cardBorder: "rgba(255,255,255,0.12)",
  },
  light: {
    bg: "linear-gradient(135deg, #FFFFFF 0%, #F4FBF8 60%, #EEF6FF 100%)",
    accent: "#059669",
    accentSoft: "rgba(5,150,105,0.10)",
    accentBorder: "rgba(5,150,105,0.35)",
    text: "#09090B",
    muted: "#52525B",
    cardBg: "rgba(9,9,11,0.03)",
    cardBorder: "rgba(9,9,11,0.10)",
  },
} as const;

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const name = (sp.get("name") || "ShipKit Pro").slice(0, 48);
  const tagline = (
    sp.get("tagline") ||
    "Launch faster with verified proof-of-work and zero fluff."
  ).slice(0, 120);
  const url = (sp.get("url") || "indiehackers.cv").replace(/^https?:\/\//, "").slice(0, 48);
  const badge = (sp.get("badge") || "LIVE ON PRODUCT HUNT").slice(0, 32);
  const metric = (sp.get("metric") || "v1.0 Launch").slice(0, 28);
  const bulletsRaw = sp.get("bullets") || "Zero setup|Built by solo maker|Free tier available";
  const bullets = bulletsRaw
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);
  const themeKey = (sp.get("theme") || "obsidian") as keyof typeof THEMES;
  const t = THEMES[themeKey] || THEMES.obsidian;

  // Product Hunt Gallery Standard Ratio: 1270 x 760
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
          background: t.bg,
          color: t.text,
          fontFamily: "sans-serif",
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "10px 22px",
              borderRadius: "999px",
              background: t.accentSoft,
              border: `1.5px solid ${t.accentBorder}`,
              color: t.accent,
              fontSize: "20px",
              fontWeight: 800,
              letterSpacing: "1.5px",
            }}
          >
            <span>●</span>
            <span>{badge}</span>
          </div>

          <div
            style={{
              display: "flex",
              padding: "10px 22px",
              borderRadius: "14px",
              background: t.cardBg,
              border: `1px solid ${t.cardBorder}`,
              color: t.muted,
              fontSize: "22px",
              fontWeight: 700,
            }}
          >
            {metric}
          </div>
        </div>

        {/* Center Hero */}
        <div style={{ display: "flex", flexDirection: "column", gap: "22px" }}>
          <div
            style={{
              fontSize: "84px",
              fontWeight: 900,
              letterSpacing: "-2.5px",
              lineHeight: 1.05,
              display: "flex",
            }}
          >
            {name}
          </div>
          <div
            style={{
              fontSize: "34px",
              fontWeight: 500,
              color: t.muted,
              lineHeight: 1.35,
              maxWidth: "1040px",
              display: "flex",
            }}
          >
            {tagline}
          </div>

          {/* Feature Pills */}
          <div style={{ display: "flex", gap: "16px", marginTop: "14px" }}>
            {bullets.map((b) => (
              <div
                key={b}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: "10px",
                  padding: "14px 22px",
                  borderRadius: "16px",
                  background: t.cardBg,
                  border: `1px solid ${t.cardBorder}`,
                  fontSize: "22px",
                  fontWeight: 700,
                  color: t.text,
                }}
              >
                <span style={{ color: t.accent }}>✓</span>
                <span>{b}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Bottom bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: `1px solid ${t.cardBorder}`,
            paddingTop: "28px",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: "26px",
              fontWeight: 800,
              color: t.accent,
            }}
          >
            {url}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: "20px",
              fontWeight: 600,
              color: t.muted,
            }}
          >
            Made with Launch Kit · indiehackers.cv/launch
          </div>
        </div>
      </div>
    ),
    {
      width: 1270,
      height: 760,
    }
  );
}
