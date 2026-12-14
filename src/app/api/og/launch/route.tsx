import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

export const runtime = "edge";

const THEMES = {
  obsidian: {
    bg: "linear-gradient(135deg, #050507 0%, #0A1814 55%, #070B12 100%)",
    accent: "#34D399",
    accentSoft: "rgba(52,211,153,0.14)",
    accentBorder: "rgba(52,211,153,0.42)",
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
    accentBorder: "rgba(56,189,248,0.42)",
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
  rose: {
    bg: "linear-gradient(135deg, #0D050A 0%, #260B1A 55%, #0B0712 100%)",
    accent: "#FB7185",
    accentSoft: "rgba(251,113,133,0.15)",
    accentBorder: "rgba(251,113,133,0.42)",
    text: "#FFFFFF",
    muted: "#D4D4D8",
    cardBg: "rgba(255,255,255,0.04)",
    cardBorder: "rgba(251,113,133,0.22)",
  },
  terminal: {
    bg: "linear-gradient(135deg, #030705 0%, #061A0F 60%, #040806 100%)",
    accent: "#4ADE80",
    accentSoft: "rgba(74,222,128,0.14)",
    accentBorder: "rgba(74,222,128,0.45)",
    text: "#ECFDF5",
    muted: "#86EFAC",
    cardBg: "rgba(74,222,128,0.05)",
    cardBorder: "rgba(74,222,128,0.22)",
  },
} as const;

const PRESETS = {
  ph: { width: 1270, height: 760 },
  x: { width: 1200, height: 630 },
  xhs: { width: 1080, height: 1350 },
  square: { width: 1080, height: 1080 },
} as const;

function CheckSvg({ color, size = 20 }: { color: string; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth="3"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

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
  const name = (sp.get("name") || "ShipKit Pro").slice(0, 48);
  const tagline = (
    sp.get("tagline") ||
    "Launch faster with verified proof-of-work and zero fluff."
  ).slice(0, 140);
  const url = (sp.get("url") || "indiehackers.cv")
    .replace(/^https?:\/\//, "")
    .slice(0, 48);
  const badge = (sp.get("badge") || "LIVE ON PRODUCT HUNT").slice(0, 36);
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
  const pad = isVertical ? "72px 68px" : isSquare ? "68px 68px" : "56px 68px";

  const cjkFontData = await loadCjkFont(
    [name, tagline, url, badge, metric, ...bullets].join("")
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
          background: t.bg,
          color: t.text,
          fontFamily,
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
              fontSize: isVertical ? "22px" : "19px",
              fontWeight: 800,
              letterSpacing: "1.4px",
            }}
          >
            <div
              style={{
                width: "10px",
                height: "10px",
                borderRadius: "999px",
                background: t.accent,
                display: "flex",
              }}
            />
            <span>{badge}</span>
          </div>

          {layout !== "milestone" && (
            <div
              style={{
                display: "flex",
                padding: "10px 22px",
                borderRadius: "14px",
                background: t.cardBg,
                border: `1px solid ${t.cardBorder}`,
                color: t.muted,
                fontSize: isVertical ? "22px" : "20px",
                fontWeight: 700,
              }}
            >
              {metric}
            </div>
          )}
        </div>

        {/* Center Content by Layout */}
        {layout === "milestone" ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: isVertical ? "32px" : "22px",
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                padding: isVertical ? "44px 44px" : "34px 40px",
                borderRadius: "28px",
                background: t.cardBg,
                border: `1.5px solid ${t.accentBorder}`,
                gap: "14px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  fontSize: isVertical ? "24px" : "20px",
                  fontWeight: 700,
                  color: t.muted,
                  letterSpacing: "1px",
                }}
              >
                {name}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: isVertical ? "104px" : "86px",
                  fontWeight: 900,
                  color: t.accent,
                  letterSpacing: "-3px",
                  lineHeight: 1.02,
                }}
              >
                {metric}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: isVertical ? "32px" : "26px",
                  fontWeight: 500,
                  color: t.text,
                  lineHeight: 1.35,
                  marginTop: "6px",
                }}
              >
                {tagline}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "14px",
              }}
            >
              {bullets.map((b) => (
                <div
                  key={b}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: "12px 20px",
                    borderRadius: "14px",
                    background: t.cardBg,
                    border: `1px solid ${t.cardBorder}`,
                    fontSize: "20px",
                    fontWeight: 700,
                    color: t.text,
                  }}
                >
                  <CheckSvg color={t.accent} size={18} />
                  <span>{b}</span>
                </div>
              ))}
            </div>
          </div>
        ) : layout === "cards" ? (
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: isVertical ? "34px" : "24px",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div
                style={{
                  display: "flex",
                  fontSize: isVertical ? "74px" : "64px",
                  fontWeight: 900,
                  letterSpacing: "-2px",
                  lineHeight: 1.06,
                }}
              >
                {name}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: isVertical ? "30px" : "26px",
                  color: t.muted,
                  lineHeight: 1.35,
                }}
              >
                {tagline}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                flexDirection: isVertical ? "column" : "row",
                gap: "18px",
              }}
            >
              {bullets.map((b, idx) => (
                <div
                  key={b}
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    gap: "12px",
                    padding: isVertical ? "28px 30px" : "26px 24px",
                    borderRadius: "22px",
                    background: t.cardBg,
                    border: `1px solid ${t.cardBorder}`,
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      fontSize: "20px",
                      fontWeight: 800,
                      color: t.accent,
                    }}
                  >
                    <span>0{idx + 1}</span>
                    <CheckSvg color={t.accent} size={18} />
                  </div>
                  <div
                    style={{
                      display: "flex",
                      fontSize: isVertical ? "30px" : "24px",
                      fontWeight: 800,
                      color: t.text,
                      lineHeight: 1.25,
                    }}
                  >
                    {b}
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Hero Layout */
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: isVertical ? "28px" : "20px",
            }}
          >
            <div
              style={{
                fontSize: isVertical ? "88px" : isSquare ? "80px" : "78px",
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
                fontSize: isVertical ? "38px" : "32px",
                fontWeight: 500,
                color: t.muted,
                lineHeight: 1.38,
                maxWidth: isVertical ? "940px" : "1040px",
                display: "flex",
              }}
            >
              {tagline}
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "14px",
                marginTop: "12px",
              }}
            >
              {bullets.map((b) => (
                <div
                  key={b}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                    padding: isVertical ? "16px 24px" : "13px 20px",
                    borderRadius: "16px",
                    background: t.cardBg,
                    border: `1px solid ${t.cardBorder}`,
                    fontSize: isVertical ? "24px" : "21px",
                    fontWeight: 700,
                    color: t.text,
                  }}
                >
                  <CheckSvg color={t.accent} size={20} />
                  <span>{b}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Bottom bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: `1px solid ${t.cardBorder}`,
            paddingTop: "24px",
          }}
        >
          <div
            style={{
              display: "flex",
              fontSize: isVertical ? "28px" : "25px",
              fontWeight: 800,
              color: t.accent,
            }}
          >
            {url}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: isVertical ? "20px" : "18px",
              color: t.muted,
            }}
          >
            indiehackers.cv/launch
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
