import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

const THEMES = {
  obsidian: {
    bg: "#040A08",
    bgGradient:
      "radial-gradient(circle at 85% 8%, rgba(16,185,129,0.42), transparent 46%), radial-gradient(circle at 10% 92%, rgba(6,182,212,0.28), transparent 48%), linear-gradient(155deg, #04110C 0%, #070B10 52%, #04070D 100%)",
    accent: "#34D399",
    accentStrong: "#10B981",
    accentSoft: "rgba(16,185,129,0.16)",
    accentBorder: "rgba(52,211,153,0.42)",
    text: "#FFFFFF",
    subtext: "#D4D4D8",
    muted: "#A1A1AA",
    windowBg: "#0B1014",
    windowHeader: "#11181E",
    windowBorder: "rgba(255,255,255,0.16)",
    tileHeroBg:
      "linear-gradient(135deg, rgba(16,185,129,0.22) 0%, rgba(6,182,212,0.10) 100%)",
    tileBg: "#121920",
    tileBorder: "rgba(255,255,255,0.10)",
    ctaBg: "#34D399",
    ctaText: "#03120B",
    urlPillBg: "rgba(255,255,255,0.06)",
  },
  amber: {
    bg: "#0C0704",
    bgGradient:
      "radial-gradient(circle at 85% 10%, rgba(245,158,11,0.42), transparent 46%), radial-gradient(circle at 12% 90%, rgba(239,68,68,0.24), transparent 48%), linear-gradient(155deg, #160B04 0%, #0D0906 55%, #090605 100%)",
    accent: "#FBBF24",
    accentStrong: "#F59E0B",
    accentSoft: "rgba(245,158,11,0.16)",
    accentBorder: "rgba(251,191,36,0.44)",
    text: "#FFFBEB",
    subtext: "#E7E5E4",
    muted: "#A8A29E",
    windowBg: "#140F0B",
    windowHeader: "#1C140E",
    windowBorder: "rgba(251,191,36,0.22)",
    tileHeroBg:
      "linear-gradient(135deg, rgba(245,158,11,0.24) 0%, rgba(234,88,12,0.12) 100%)",
    tileBg: "#1C1611",
    tileBorder: "rgba(251,191,36,0.14)",
    ctaBg: "#FBBF24",
    ctaText: "#140B03",
    urlPillBg: "rgba(255,255,255,0.06)",
  },
  cobalt: {
    bg: "#040712",
    bgGradient:
      "radial-gradient(circle at 85% 10%, rgba(56,189,248,0.42), transparent 46%), radial-gradient(circle at 12% 90%, rgba(99,102,241,0.30), transparent 48%), linear-gradient(155deg, #050C21 0%, #070B18 52%, #050611 100%)",
    accent: "#38BDF8",
    accentStrong: "#0EA5E9",
    accentSoft: "rgba(56,189,248,0.16)",
    accentBorder: "rgba(56,189,248,0.44)",
    text: "#F8FAFC",
    subtext: "#CBD5E1",
    muted: "#94A3B8",
    windowBg: "#0B1120",
    windowHeader: "#111A2E",
    windowBorder: "rgba(148,163,184,0.22)",
    tileHeroBg:
      "linear-gradient(135deg, rgba(56,189,248,0.24) 0%, rgba(99,102,241,0.14) 100%)",
    tileBg: "#11192C",
    tileBorder: "rgba(148,163,184,0.14)",
    ctaBg: "#38BDF8",
    ctaText: "#04111D",
    urlPillBg: "rgba(255,255,255,0.07)",
  },
  light: {
    bg: "#F5F3EE",
    bgGradient:
      "radial-gradient(circle at 88% 8%, rgba(16,185,129,0.20), transparent 44%), radial-gradient(circle at 10% 92%, rgba(251,191,36,0.18), transparent 46%), linear-gradient(160deg, #F9F7F2 0%, #F2EFE8 100%)",
    accent: "#059669",
    accentStrong: "#047857",
    accentSoft: "rgba(5,150,105,0.10)",
    accentBorder: "rgba(5,150,105,0.30)",
    text: "#0A0A0B",
    subtext: "#3F3F46",
    muted: "#71717A",
    windowBg: "#FFFFFF",
    windowHeader: "#F4F4F5",
    windowBorder: "rgba(9,9,11,0.12)",
    tileHeroBg:
      "linear-gradient(135deg, rgba(16,185,129,0.14) 0%, rgba(6,182,212,0.08) 100%)",
    tileBg: "#F8F8FA",
    tileBorder: "rgba(9,9,11,0.08)",
    ctaBg: "#0A0A0B",
    ctaText: "#FFFFFF",
    urlPillBg: "rgba(9,9,11,0.05)",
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
  const hasZh = /[\u4e00-\u9fff]/.test(
    `${name}${tagline}${badge}${bullets.join("")}`
  );
  const staticLabels = hasZh
    ? "核心亮点立即体验独立开发新品发布里程碑主力特性设计细节上线可用→↗"
    : "→↗";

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

  // Dynamic display sizing so short product names feel bold and editorial
  const titleSize = isVertical
    ? name.length <= 5
      ? 112
      : name.length <= 12
        ? 84
        : 64
    : isSquare
      ? name.length <= 8
        ? 86
        : 62
      : name.length <= 10
        ? 74
        : 54;

  const b0 = bullets[0] || (hasZh ? "极简开箱即用" : "Zero setup out of the box");
  const b1 = bullets[1] || (hasZh ? "独立开发者打磨" : "Crafted by solo maker");
  const b2 = bullets[2] || (hasZh ? "现已开放免费体验" : "Free tier available now");

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: isVertical ? "56px 56px 52px" : isSquare ? "48px 52px" : "40px 52px",
          backgroundColor: t.bg,
          backgroundImage: t.bgGradient,
          color: t.text,
          fontFamily,
        }}
      >
        {/* 1. Top Editorial Strip */}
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
              padding: isVertical ? "11px 24px" : "8px 18px",
              borderRadius: "999px",
              backgroundColor: t.accentSoft,
              border: `1.5px solid ${t.accentBorder}`,
              color: t.accent,
              fontSize: isVertical ? "22px" : "17px",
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
              gap: "10px",
              fontSize: isVertical ? "22px" : "17px",
              color: t.subtext,
              fontWeight: 700,
            }}
          >
            <span>{metric}</span>
          </div>
        </div>

        {/* 2. Oversized Editorial Headline (No Box Clutter) */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: isVertical ? "22px" : "12px",
            marginTop: isVertical ? "28px" : "14px",
            marginBottom: isVertical ? "32px" : "18px",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: `${titleSize}px`,
              fontWeight: 700,
              lineHeight: 1.04,
              letterSpacing: "-0.03em",
              color: t.text,
            }}
          >
            {name}
          </div>

          <div
            style={{
              display: "flex",
              fontSize: isVertical ? "38px" : isSquare ? "30px" : "25px",
              lineHeight: 1.38,
              color: t.subtext,
              fontWeight: 700,
              maxWidth: isVertical ? "940px" : "980px",
            }}
          >
            {tagline}
          </div>
        </div>

        {/* 3. Centerpiece Product Window Frame (Rich Bento Visual Density) */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            flex: 1,
            borderRadius: "32px",
            backgroundColor: t.windowBg,
            border: `1.5px solid ${t.windowBorder}`,
            overflow: "hidden",
            boxShadow: "0 28px 80px rgba(0,0,0,0.42)",
          }}
        >
          {/* macOS-style Window Chrome */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: isVertical ? "20px 28px" : "14px 24px",
              backgroundColor: t.windowHeader,
              borderBottom: `1px solid ${t.tileBorder}`,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  width: "14px",
                  height: "14px",
                  borderRadius: "999px",
                  backgroundColor: "#FF5F56",
                  display: "flex",
                }}
              />
              <div
                style={{
                  width: "14px",
                  height: "14px",
                  borderRadius: "999px",
                  backgroundColor: "#FFBD2E",
                  display: "flex",
                }}
              />
              <div
                style={{
                  width: "14px",
                  height: "14px",
                  borderRadius: "999px",
                  backgroundColor: "#27C93F",
                  display: "flex",
                }}
              />
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                padding: isVertical ? "8px 26px" : "5px 20px",
                borderRadius: "999px",
                backgroundColor: t.urlPillBg,
                fontSize: isVertical ? "20px" : "16px",
                color: t.subtext,
                fontWeight: 700,
              }}
            >
              https://{url}
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                fontSize: isVertical ? "17px" : "14px",
                color: t.accent,
                fontWeight: 700,
              }}
            >
              <div
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "999px",
                  backgroundColor: t.accent,
                  display: "flex",
                }}
              />
              <span>LIVE</span>
            </div>
          </div>

          {/* Inside the Window: Bento Grid */}
          {layout === "milestone" ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                flex: 1,
                padding: isVertical ? "40px 36px" : "24px 32px",
                backgroundImage: t.tileHeroBg,
              }}
            >
              <div
                style={{
                  display: "flex",
                  fontSize: isVertical ? "22px" : "17px",
                  color: t.accent,
                  fontWeight: 700,
                  letterSpacing: "0.08em",
                }}
              >
                {hasZh ? "阶段里程碑" : "MILESTONE REACHED"}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: isVertical ? "96px" : "68px",
                  fontWeight: 700,
                  lineHeight: 1.05,
                  color: t.text,
                }}
              >
                {metric}
              </div>
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: "14px",
                }}
              >
                {[b0, b1, b2].map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "12px 20px",
                      borderRadius: "16px",
                      backgroundColor: t.tileBg,
                      border: `1px solid ${t.tileBorder}`,
                      fontSize: isVertical ? "22px" : "17px",
                      color: t.text,
                      fontWeight: 700,
                    }}
                  >
                    <span style={{ color: t.accent }}>0{idx + 1}</span>
                    <span>{item}</span>
                  </div>
                ))}
              </div>
            </div>
          ) : isVertical ? (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                gap: "20px",
                padding: "28px",
              }}
            >
              {/* Hero Feature Tile (Full Width, Rich Tinted Gradient) */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  flex: 1.15,
                  padding: "32px 34px",
                  borderRadius: "24px",
                  backgroundImage: t.tileHeroBg,
                  border: `1.5px solid ${t.accentBorder}`,
                }}
              >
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
                      padding: "6px 16px",
                      borderRadius: "999px",
                      backgroundColor: t.accentSoft,
                      color: t.accent,
                      fontSize: "19px",
                      fontWeight: 700,
                    }}
                  >
                    {hasZh ? "01 · 核心亮点" : "01 · HIGHLIGHT"}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      fontSize: "24px",
                      color: t.accent,
                      fontWeight: 700,
                    }}
                  >
                    ↗
                  </div>
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: "42px",
                    lineHeight: 1.25,
                    fontWeight: 700,
                    color: t.text,
                  }}
                >
                  {b0}
                </div>
              </div>

              {/* Bottom 2-Column Asymmetric Bento Row */}
              <div
                style={{
                  display: "flex",
                  flexDirection: "row",
                  flex: 1,
                  gap: "20px",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    flex: 1,
                    padding: "28px 28px",
                    borderRadius: "24px",
                    backgroundColor: t.tileBg,
                    border: `1.5px solid ${t.tileBorder}`,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      fontSize: "20px",
                      color: t.accent,
                      fontWeight: 700,
                    }}
                  >
                    02
                  </div>
                  <div
                    style={{
                      display: "flex",
                      fontSize: "30px",
                      lineHeight: 1.32,
                      fontWeight: 700,
                      color: t.text,
                    }}
                  >
                    {b1}
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    flex: 1,
                    padding: "28px 28px",
                    borderRadius: "24px",
                    backgroundColor: t.tileBg,
                    border: `1.5px solid ${t.tileBorder}`,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      fontSize: "20px",
                      color: t.accent,
                      fontWeight: 700,
                    }}
                  >
                    03
                  </div>
                  <div
                    style={{
                      display: "flex",
                      fontSize: "30px",
                      lineHeight: 1.32,
                      fontWeight: 700,
                      color: t.text,
                    }}
                  >
                    {b2}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            /* Horizontal / Square 3-Column Bento Grid inside Window */
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                flex: 1,
                gap: "18px",
                padding: isSquare ? "26px" : "22px",
              }}
            >
              {[b0, b1, b2].map((item, idx) => (
                <div
                  key={idx}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    flex: idx === 0 ? 1.25 : 1,
                    padding: isSquare ? "26px" : "22px",
                    borderRadius: "20px",
                    ...(idx === 0
                      ? { backgroundImage: t.tileHeroBg }
                      : { backgroundColor: t.tileBg }),
                    border: `1.5px solid ${idx === 0 ? t.accentBorder : t.tileBorder}`,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      fontSize: isSquare ? "20px" : "17px",
                      color: t.accent,
                      fontWeight: 700,
                    }}
                  >
                    0{idx + 1}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      fontSize: isSquare ? "28px" : "23px",
                      lineHeight: 1.32,
                      fontWeight: 700,
                      color: t.text,
                    }}
                  >
                    {item}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* 4. Bottom Action & Signature */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            marginTop: isVertical ? "32px" : "20px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "12px",
              padding: isVertical ? "18px 34px" : "12px 26px",
              borderRadius: "18px",
              backgroundColor: t.ctaBg,
              color: t.ctaText,
              fontSize: isVertical ? "25px" : "20px",
              fontWeight: 700,
            }}
          >
            <span>{hasZh ? `立即体验 ${url} →` : `Try ${url} →`}</span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              fontSize: isVertical ? "21px" : "17px",
              color: t.muted,
              fontWeight: 700,
            }}
          >
            indiehackers.cv
          </div>
        </div>
      </div>
    ),
    {
      width: dims.width,
      height: dims.height,
      ...(fontOptions ? { fonts: fontOptions } : {}),
    }
  );
}
