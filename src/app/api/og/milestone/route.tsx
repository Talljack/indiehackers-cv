import { ImageResponse } from "next/og";
import { loadCjkFont, toAsciiFallback } from "@/lib/og-fonts";

export const runtime = "edge";

function cleanLabel(
  input: string,
  fallback: string,
  allowCjk: boolean,
  maxLen = 80
): string {
  const raw = (allowCjk ? input : toAsciiFallback(input))
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
  return raw || fallback;
}

const TEMPLATES = {
  first_dollar: {
    badge: "FIRST DOLLAR MILESTONE",
    tag: "0 -> 1 BREAKTHROUGH",
    accent: "#34D399",
    accentSoft: "rgba(52,211,153,0.16)",
    glow: "rgba(52,211,153,0.22)",
    border: "rgba(52,211,153,0.40)",
    bars: [12, 16, 20, 26, 48, 100],
    defaultMetric: "$1 -> $100",
    defaultHeadline: "Just made my first internet dollar!",
  },
  mrr_milestone: {
    badge: "MRR MILESTONE REACHED",
    tag: "COMPOUNDING REVENUE",
    accent: "#10B981",
    accentSoft: "rgba(16,185,129,0.16)",
    glow: "rgba(16,185,129,0.24)",
    border: "rgba(16,185,129,0.42)",
    bars: [24, 38, 52, 68, 84, 100],
    defaultMetric: "$1,000/mo",
    defaultHeadline: "Crossed a new monthly recurring revenue milestone.",
  },
  new_launch: {
    badge: "NEW PRODUCT SHIPPED",
    tag: "SHIPPED IN PUBLIC",
    accent: "#22D3EE",
    accentSoft: "rgba(34,211,238,0.16)",
    glow: "rgba(34,211,238,0.20)",
    border: "rgba(34,211,238,0.40)",
    bars: [32, 44, 62, 54, 78, 100],
    defaultMetric: "SHIPPED v1.0",
    defaultHeadline: "Just shipped my latest indie product in public.",
  },
  graveyard_lesson: {
    badge: "SHIPPED & LEARNED",
    tag: "HONEST POST-MORTEM",
    accent: "#F59E0B",
    accentSoft: "rgba(245,158,11,0.16)",
    glow: "rgba(245,158,11,0.18)",
    border: "rgba(245,158,11,0.40)",
    bars: [72, 86, 60, 44, 30, 56],
    defaultMetric: "LESSON LOG",
    defaultHeadline: "Shutting down an experiment & shipping what I learned.",
  },
} as const;

type MilestoneType = keyof typeof TEMPLATES;

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const rawType = searchParams.get("type") || "mrr_milestone";
  const type: MilestoneType =
    rawType in TEMPLATES ? (rawType as MilestoneType) : "mrr_milestone";
  const tpl = TEMPLATES[type];

  const rawUsername = searchParams.get("username") || "maker";
  const rawName = searchParams.get("name") || rawUsername;
  const rawMetric = searchParams.get("metric") || tpl.defaultMetric;
  const rawHeadline = searchParams.get("headline") || tpl.defaultHeadline;
  const rawSubtext =
    searchParams.get("subtext") ||
    "Building in public, one shipped release at a time.";

  const cjkFontData = await loadCjkFont(
    `${rawName}${rawMetric}${rawHeadline}${rawSubtext}`
  );
  const hasCjk = Boolean(cjkFontData);

  const username = cleanLabel(rawUsername, "maker", false, 32);
  const name = cleanLabel(rawName, username, hasCjk, 40);
  const metric = cleanLabel(rawMetric, tpl.defaultMetric, hasCjk, 24);
  const headline = cleanLabel(rawHeadline, tpl.defaultHeadline, hasCjk, 92);
  const subtext = cleanLabel(
    rawSubtext,
    "Building in public, one shipped release at a time.",
    hasCjk,
    110
  );
  const now = new Date();
  const stamp = `${now.getUTCFullYear()}.${String(now.getUTCMonth() + 1).padStart(2, "0")}`;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "40px 48px 34px",
          backgroundColor: "#06070A",
          backgroundImage: `radial-gradient(circle at 82% 16%, ${tpl.glow} 0%, transparent 46%), radial-gradient(circle at 12% 88%, rgba(34,211,238,0.12) 0%, transparent 44%)`,
          color: "#FAFAFA",
          fontFamily: hasCjk ? '"Noto Sans SC", sans-serif' : "sans-serif",
        }}
      >
        {/* Top Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "10px",
                padding: "8px 18px",
                borderRadius: "9999px",
                border: `1px solid ${tpl.border}`,
                backgroundColor: tpl.accentSoft,
                fontSize: "15px",
                fontWeight: 800,
                letterSpacing: "0.08em",
                color: tpl.accent,
              }}
            >
              <div
                style={{
                  width: "9px",
                  height: "9px",
                  borderRadius: "9999px",
                  backgroundColor: tpl.accent,
                }}
              />
              <span>{tpl.badge}</span>
            </div>
            <div
              style={{
                display: "flex",
                padding: "8px 14px",
                borderRadius: "9999px",
                border: "1px solid rgba(255,255,255,0.1)",
                backgroundColor: "rgba(255,255,255,0.04)",
                fontSize: "14px",
                fontWeight: 700,
                color: "#A1A1AA",
              }}
            >
              {stamp}
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              fontSize: "20px",
              fontWeight: 800,
              color: "#E4E4E7",
            }}
          >
            <div
              style={{
                width: "30px",
                height: "30px",
                borderRadius: "8px",
                backgroundColor: "#10B981",
                color: "#06070A",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "14px",
                fontWeight: 900,
              }}
            >
              {">_"}
            </div>
            <div style={{ display: "flex" }}>
              <span>indiehackers</span>
              <span style={{ color: "#34D399" }}>.cv</span>
            </div>
          </div>
        </div>

        {/* Center Split Bento Card */}
        <div
          style={{
            display: "flex",
            gap: "24px",
            alignItems: "stretch",
            marginTop: "20px",
            marginBottom: "20px",
            flex: 1,
          }}
        >
          {/* Left Hero Metric Surface */}
          <div
            style={{
              flex: 1.45,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: "32px 34px",
              borderRadius: "26px",
              backgroundColor: "rgba(20, 20, 26, 0.92)",
              border: `1px solid ${tpl.border}`,
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div
                style={{
                  fontSize: metric.length > 11 ? "64px" : "80px",
                  fontWeight: 900,
                  lineHeight: 1.02,
                  letterSpacing: "-0.03em",
                  color: tpl.accent,
                  display: "flex",
                }}
              >
                {metric}
              </div>
              <div
                style={{
                  fontSize: "30px",
                  fontWeight: 800,
                  lineHeight: 1.28,
                  color: "#FFFFFF",
                  display: "flex",
                }}
              >
                {headline}
              </div>
            </div>
            <div
              style={{
                fontSize: "18px",
                lineHeight: 1.45,
                color: "#A1A1AA",
                display: "flex",
                marginTop: "12px",
              }}
            >
              {subtext}
            </div>
          </div>

          {/* Right Momentum & Trajectory Bento Card */}
          <div
            style={{
              flex: 0.72,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: "26px 26px",
              borderRadius: "26px",
              backgroundColor: "#0B1612",
              border: "1px solid rgba(255,255,255,0.1)",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 800,
                  letterSpacing: "0.08em",
                  color: tpl.accent,
                }}
              >
                {tpl.tag}
              </span>
              <span style={{ fontSize: "15px", color: "#A1A1AA" }}>
                @{username}
              </span>
            </div>

            {/* Momentum Histogram */}
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "space-between",
                gap: "12px",
                height: "156px",
                paddingTop: "14px",
              }}
            >
              {tpl.bars.map((pct, idx) => (
                <div
                  key={idx}
                  style={{
                    flex: 1,
                    height: `${Math.max(18, Math.round((pct / 100) * 142))}px`,
                    borderRadius: "8px",
                    backgroundColor:
                      idx === tpl.bars.length - 1
                        ? tpl.accent
                        : tpl.accentSoft,
                    border:
                      idx === tpl.bars.length - 1
                        ? `1px solid ${tpl.accent}`
                        : `1px solid ${tpl.border}`,
                  }}
                />
              ))}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                borderTop: "1px solid rgba(255,255,255,0.08)",
                paddingTop: "14px",
                fontSize: "13px",
                color: "#D4D4D8",
              }}
            >
              <span>BUILD IN PUBLIC</span>
              <span style={{ color: tpl.accent, fontWeight: 800 }}>LIVE</span>
            </div>
          </div>
        </div>

        {/* Bottom Footer */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.10)",
            paddingTop: "18px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px",
            }}
          >
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "12px",
                backgroundColor: tpl.accentSoft,
                border: `1px solid ${tpl.border}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "18px",
                fontWeight: 800,
                color: tpl.accent,
              }}
            >
              {(toAsciiFallback(name) || username).slice(0, 2).toUpperCase()}
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "20px", fontWeight: 800, color: "#FFFFFF" }}>
                {name}
              </span>
              <span style={{ fontSize: "15px", color: "#34D399" }}>
                indiehackers.cv/{username}
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "9px 16px",
              borderRadius: "12px",
              backgroundColor: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.10)",
              fontSize: "14px",
              fontWeight: 700,
              color: "#D4D4D8",
            }}
          >
            Build in Public · Self-Reported Milestone
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      ...(cjkFontData
        ? {
            fonts: [
              {
                name: "Noto Sans SC",
                data: cjkFontData,
                style: "normal" as const,
                weight: 700 as const,
              },
            ],
          }
        : {}),
    }
  );
}
