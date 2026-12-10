import { ImageResponse } from "next/og";

export const runtime = "edge";

function toAsciiLabel(input: string, fallback: string, maxLen = 80): string {
  const cleaned = input
    .replace(/[^\x20-\x7E]/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLen);
  return cleaned || fallback;
}

const TEMPLATES = {
  first_dollar: {
    badge: "FIRST DOLLAR MILESTONE",
    accent: "#34D399",
    glow: "rgba(52,211,153,0.18)",
    border: "rgba(52,211,153,0.35)",
    defaultMetric: "$1 -> $100",
    defaultHeadline: "Just made my first internet dollar!",
  },
  mrr_milestone: {
    badge: "MRR MILESTONE REACHED",
    accent: "#10B981",
    glow: "rgba(16,185,129,0.22)",
    border: "rgba(16,185,129,0.40)",
    defaultMetric: "$1,000/mo",
    defaultHeadline: "Crossed a new monthly recurring revenue milestone.",
  },
  new_launch: {
    badge: "NEW PRODUCT SHIPPED",
    accent: "#22D3EE",
    glow: "rgba(34,211,238,0.18)",
    border: "rgba(34,211,238,0.38)",
    defaultMetric: "SHIPPED v1.0",
    defaultHeadline: "Just shipped my latest indie product in public.",
  },
  graveyard_lesson: {
    badge: "SHIPPED & LEARNED",
    accent: "#F59E0B",
    glow: "rgba(245,158,11,0.16)",
    border: "rgba(245,158,11,0.38)",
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

  const username = toAsciiLabel(searchParams.get("username") || "maker", "maker", 32);
  const name = toAsciiLabel(searchParams.get("name") || username, username, 40);
  const metric = toAsciiLabel(
    searchParams.get("metric") || tpl.defaultMetric,
    tpl.defaultMetric,
    24
  );
  const headline = toAsciiLabel(
    searchParams.get("headline") || tpl.defaultHeadline,
    tpl.defaultHeadline,
    92
  );
  const subtext = toAsciiLabel(
    searchParams.get("subtext") || "Building in public, one shipped release at a time.",
    "Building in public, one shipped release at a time.",
    110
  );

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          backgroundColor: "#060609",
          backgroundImage: `radial-gradient(circle at 82% 18%, ${tpl.glow} 0%, transparent 48%), radial-gradient(circle at 12% 88%, rgba(34,211,238,0.10) 0%, transparent 44%)`,
          color: "#FAFAFA",
          fontFamily: "sans-serif",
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
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: "10px 18px",
              borderRadius: "9999px",
              border: `1px solid ${tpl.border}`,
              backgroundColor: "rgba(255,255,255,0.03)",
              fontSize: "16px",
              fontWeight: 700,
              letterSpacing: "0.08em",
              color: tpl.accent,
            }}
          >
            <div
              style={{
                width: "10px",
                height: "10px",
                borderRadius: "9999px",
                backgroundColor: tpl.accent,
              }}
            />
            <span>{tpl.badge}</span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "8px",
              fontSize: "20px",
              fontWeight: 700,
              color: "#A1A1AA",
            }}
          >
            <span>indiehackers</span>
            <span style={{ color: "#34D399" }}>.cv</span>
          </div>
        </div>

        {/* Center Hero Metric */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "18px",
            marginTop: "12px",
          }}
        >
          <div
            style={{
              fontSize: "88px",
              fontWeight: 900,
              lineHeight: 1.02,
              letterSpacing: "-0.03em",
              color: tpl.accent,
            }}
          >
            {metric}
          </div>
          <div
            style={{
              fontSize: "34px",
              fontWeight: 700,
              lineHeight: 1.25,
              color: "#FFFFFF",
              maxWidth: "980px",
            }}
          >
            {headline}
          </div>
          <div
            style={{
              fontSize: "21px",
              color: "#A1A1AA",
              maxWidth: "900px",
            }}
          >
            {subtext}
          </div>
        </div>

        {/* Bottom Footer */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.10)",
            paddingTop: "24px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
            }}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "14px",
                backgroundColor: "rgba(16,185,129,0.18)",
                border: `1px solid ${tpl.border}`,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "20px",
                fontWeight: 800,
                color: tpl.accent,
              }}
            >
              {name.slice(0, 2).toUpperCase()}
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "22px", fontWeight: 700, color: "#FFFFFF" }}>
                {name}
              </span>
              <span style={{ fontSize: "16px", color: "#71717A" }}>
                indiehackers.cv/{username}
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 18px",
              borderRadius: "12px",
              backgroundColor: "rgba(255,255,255,0.05)",
              border: "1px solid rgba(255,255,255,0.10)",
              fontSize: "16px",
              fontWeight: 600,
              color: "#D4D4D8",
            }}
          >
            Proof-of-Work Indie Hacker CV
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
