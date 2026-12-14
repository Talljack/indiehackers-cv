import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

export const runtime = "edge";

const THEMES = {
  obsidian: {
    bg: "#07080B",
    glow: "radial-gradient(circle at 82% 10%, rgba(16,185,129,0.28), transparent 46%), radial-gradient(circle at 12% 88%, rgba(56,189,248,0.16), transparent 48%)",
    accent: "#34D399",
    accentDark: "#062016",
    accentSoft: "rgba(16,185,129,0.14)",
    accentBorder: "rgba(52,211,153,0.42)",
    text: "#FAFAFA",
    muted: "#A1A1AA",
    cardBg: "#111218",
    cardBgAlt: "#0D1614",
    cardBorder: "rgba(255,255,255,0.11)",
    ctaText: "#050507",
  },
  amber: {
    bg: "#0B0805",
    glow: "radial-gradient(circle at 84% 12%, rgba(245,158,11,0.28), transparent 46%), radial-gradient(circle at 12% 88%, rgba(251,146,60,0.14), transparent 48%)",
    accent: "#FBBF24",
    accentDark: "#241604",
    accentSoft: "rgba(251,191,36,0.14)",
    accentBorder: "rgba(251,191,36,0.45)",
    text: "#FFFBEB",
    muted: "#D6D3D1",
    cardBg: "#17120D",
    cardBgAlt: "#1D150A",
    cardBorder: "rgba(251,191,36,0.18)",
    ctaText: "#0B0805",
  },
  cobalt: {
    bg: "#060812",
    glow: "radial-gradient(circle at 84% 10%, rgba(56,189,248,0.28), transparent 46%), radial-gradient(circle at 14% 88%, rgba(99,102,241,0.18), transparent 48%)",
    accent: "#38BDF8",
    accentDark: "#061926",
    accentSoft: "rgba(56,189,248,0.14)",
    accentBorder: "rgba(56,189,248,0.42)",
    text: "#F8FAFC",
    muted: "#94A3B8",
    cardBg: "#0E1324",
    cardBgAlt: "#0B1929",
    cardBorder: "rgba(148,163,184,0.16)",
    ctaText: "#060812",
  },
  light: {
    bg: "#F8FAF9",
    glow: "radial-gradient(circle at 85% 10%, rgba(16,185,129,0.16), transparent 46%), radial-gradient(circle at 12% 90%, rgba(56,189,248,0.12), transparent 46%)",
    accent: "#059669",
    accentDark: "#ECFDF5",
    accentSoft: "rgba(5,150,105,0.10)",
    accentBorder: "rgba(5,150,105,0.32)",
    text: "#09090B",
    muted: "#52525B",
    cardBg: "#FFFFFF",
    cardBgAlt: "#F0FDF7",
    cardBorder: "rgba(9,9,11,0.10)",
    ctaText: "#FFFFFF",
  },
} as const;

const PRESETS = {
  ph: { width: 1270, height: 760 },
  x: { width: 1200, height: 630 },
  xhs: { width: 1080, height: 1350 },
  square: { width: 1080, height: 1080 },
} as const;

async function loadCjkFont(text: string): Promise<ArrayBuffer | null> {
  if (!/[^\x00-\x7F]/.test(text)) return null;
  const uniqueChars = Array.from(new Set(text)).join("").slice(0, 260);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@700&text=${encodeURIComponent(uniqueChars)}`;
    const cssRes = await fetch(cssUrl, {
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1",
      },
    });
    if (!cssRes.ok) return null;
    const css = await cssRes.text();
    const match = css.match(
      /src:\s*url\(([^)]+)\)\s*format\(['"](?:truetype|opentype)['"]\)/
    );
    if (!match?.[1]) return null;
    const fontRes = await fetch(match[1], { signal: controller.signal });
    return fontRes.ok ? await fontRes.arrayBuffer() : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const name = (sp.get("name") || "My Product").slice(0, 40);
  const tagline = (
    sp.get("tagline") ||
    "One-sentence value prop explaining what problem your product solves."
  ).slice(0, 120);
  const url = (sp.get("url") || "yourproduct.com")
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "")
    .slice(0, 44);
  const badge = (sp.get("badge") || "NEW LAUNCH").slice(0, 32);
  const metric = (sp.get("metric") || "v1.0 Built Solo").slice(0, 32);
  const bulletsRaw =
    sp.get("bullets") || "Zero setup|Built by solo maker|Free tier available";
  const bullets = bulletsRaw
    .split("|")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);

  const themeKey = (sp.get("theme") || "obsidian") as keyof typeof THEMES;
  const t = THEMES[themeKey] || THEMES.obsidian;

  const presetKey = (sp.get("preset") || "ph") as keyof typeof PRESETS;
  const dims = PRESETS[presetKey] || PRESETS.ph;
  const isVertical = dims.height > dims.width;
  const isSquare = dims.height === dims.width;

  const layout = (sp.get("layout") || "hero") as "hero" | "milestone" | "cards";
  const pad = isVertical ? "56px 56px 48px" : isSquare ? "52px 52px 46px" : "44px 52px 38px";

  const hasZh = /[\u4e00-\u9fff]/.test(`${name}${tagline}${badge}${bullets.join("")}`);
  const staticLabels = hasZh ? "核心亮点立即体验独立开发新品发布里程碑" : "";

  const cjkFontData = await loadCjkFont(
    [name, tagline, url, badge, metric, ...bullets, staticLabels].join("")
  );
  const fontFamily = cjkFontData ? '"Noto Sans SC", sans-serif' : "sans-serif";
  const fontOptions = cjkFontData
    ? [
        {
          name: "Noto Sans SC",
          data: cjkFontData,
          style: "normal" as const,
          weight: 700 as const,
        },
      ]
    : undefined;

  const monogram =
    name
      .replace(/[^\p{L}\p{N}]/gu, "")
      .slice(0, 2)
      .toUpperCase() || "APP";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: pad,
          backgroundColor: t.bg,
          backgroundImage: t.glow,
          color: t.text,
          fontFamily,
        }}
      >
        {/* 1. Top Status Strip */}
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
              backgroundColor: t.accentSoft,
              border: `1.5px solid ${t.accentBorder}`,
              color: t.accent,
              fontSize: isVertical ? "22px" : "18px",
              fontWeight: 700,
            }}
          >
            <div
              style={{
                width: "10px",
                height: "10px",
                borderRadius: "999px",
                backgroundColor: t.accent,
                display: "flex",
              }}
            />
            <span>{badge}</span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 20px",
              borderRadius: "14px",
              backgroundColor: t.cardBg,
              border: `1.5px solid ${t.cardBorder}`,
              color: t.muted,
              fontSize: isVertical ? "20px" : "17px",
              fontWeight: 700,
            }}
          >
            {metric}
          </div>
        </div>

        {/* 2. Hero Product Bento Card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: isVertical ? "24px" : "16px",
            padding: isVertical ? "40px 42px" : "30px 36px",
            borderRadius: "28px",
            backgroundColor: t.cardBg,
            border: `1.5px solid ${t.cardBorder}`,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "22px" }}>
            <div
              style={{
                width: isVertical ? "86px" : "70px",
                height: isVertical ? "86px" : "70px",
                borderRadius: "22px",
                backgroundColor: t.accentSoft,
                border: `2px solid ${t.accentBorder}`,
                color: t.accent,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: isVertical ? "34px" : "28px",
                fontWeight: 700,
              }}
            >
              {monogram}
            </div>
            <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
              <div
                style={{
                  display: "flex",
                  fontSize: isVertical ? "64px" : isSquare ? "58px" : "54px",
                  fontWeight: 700,
                  lineHeight: 1.1,
                  letterSpacing: "-0.02em",
                }}
              >
                {name}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: isVertical ? "22px" : "18px",
                  color: t.accent,
                  marginTop: "8px",
                  fontWeight: 700,
                }}
              >
                {url}
              </div>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              fontSize: isVertical ? "30px" : "24px",
              lineHeight: 1.45,
              color: t.muted,
              fontWeight: 700,
            }}
          >
            {tagline}
          </div>
        </div>

        {/* 3. Middle Bento Showcase (Milestone Metric OR 3 Feature Bento Cards) */}
        {layout === "milestone" ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "20px",
              padding: isVertical ? "40px 42px" : "28px 36px",
              borderRadius: "28px",
              backgroundColor: t.cardBgAlt,
              border: `1.5px solid ${t.accentBorder}`,
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: isVertical ? "20px" : "16px",
                color: t.accent,
                fontWeight: 700,
                letterSpacing: "0.08em",
              }}
            >
              {hasZh ? "阶段里程碑" : "MILESTONE"}
            </div>
            <div
              style={{
                display: "flex",
                fontSize: isVertical ? "84px" : "66px",
                fontWeight: 700,
                lineHeight: 1.05,
                color: t.text,
              }}
            >
              {metric}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
              {bullets.map((b, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "12px 20px",
                    borderRadius: "14px",
                    backgroundColor: t.cardBg,
                    border: `1.5px solid ${t.cardBorder}`,
                    fontSize: isVertical ? "22px" : "18px",
                    fontWeight: 700,
                    color: t.text,
                  }}
                >
                  <span style={{ color: t.accent }}>{`0${idx + 1}`}</span>
                  <span>{b}</span>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: isVertical ? "18px" : "14px",
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: isVertical ? "20px" : "16px",
                color: t.muted,
                fontWeight: 700,
                letterSpacing: "0.06em",
              }}
            >
              {hasZh ? "核心亮点" : "KEY HIGHLIGHTS"}
            </div>
            <div
              style={{
                display: "flex",
                flexDirection: isVertical ? "column" : "row",
                gap: isVertical ? "16px" : "16px",
              }}
            >
              {bullets.map((b, idx) => (
                <div
                  key={idx}
                  style={{
                    flex: isVertical ? undefined : 1,
                    display: "flex",
                    flexDirection: isVertical ? "row" : "column",
                    alignItems: isVertical ? "center" : "flex-start",
                    justifyContent: isVertical ? "flex-start" : "space-between",
                    gap: isVertical ? "22px" : "16px",
                    padding: isVertical ? "28px 32px" : "24px 24px",
                    borderRadius: "22px",
                    backgroundColor: idx === 0 ? t.cardBgAlt : t.cardBg,
                    border: `1.5px solid ${idx === 0 ? t.accentBorder : t.cardBorder}`,
                  }}
                >
                  <div
                    style={{
                      width: isVertical ? "52px" : "44px",
                      height: isVertical ? "52px" : "44px",
                      borderRadius: "14px",
                      backgroundColor: t.accentSoft,
                      border: `1.5px solid ${t.accentBorder}`,
                      color: t.accent,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: isVertical ? "22px" : "18px",
                      fontWeight: 700,
                    }}
                  >
                    {`0${idx + 1}`}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      flex: 1,
                      fontSize: isVertical ? "28px" : "20px",
                      fontWeight: 700,
                      lineHeight: 1.35,
                      color: t.text,
                    }}
                  >
                    {b}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. Bottom Launch CTA Bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: `1.5px solid ${t.cardBorder}`,
            paddingTop: "22px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: isVertical ? "14px 28px" : "12px 24px",
              borderRadius: "16px",
              backgroundColor: t.accent,
              color: t.ctaText,
              fontSize: isVertical ? "24px" : "20px",
              fontWeight: 700,
            }}
          >
            <span>{`${hasZh ? "立即体验" : "Try"} ${url} →`}</span>
          </div>

          <div
            style={{
              display: "flex",
              fontSize: isVertical ? "18px" : "16px",
              color: t.muted,
              fontWeight: 700,
            }}
          >
            via indiehackers.cv
          </div>
        </div>
      </div>
    ),
    {
      width: dims.width,
      height: dims.height,
      fonts: fontOptions,
    }
  );
}
