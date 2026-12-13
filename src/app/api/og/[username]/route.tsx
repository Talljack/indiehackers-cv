import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { getMakerByUsername } from "@/lib/profiles";
import { formatMrr } from "@/lib/utils";

function toAsciiFallback(input: string): string {
  return input.replace(/[^\x20-\x7E]/g, "").trim();
}

async function loadCjkFont(text: string): Promise<ArrayBuffer | null> {
  if (!/[^\x00-\x7F]/.test(text)) return null;
  const uniqueChars = Array.from(new Set(text)).join("").slice(0, 220);
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3000);
  try {
    const cssUrl = `https://fonts.googleapis.com/css2?family=Noto+Sans+SC:wght@700&text=${encodeURIComponent(uniqueChars)}`;
    const cssRes = await fetch(cssUrl, {
      signal: controller.signal,
      headers: {
        // Older Safari UA ensures Google Fonts serves a .ttf URL compatible with Satori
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

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const ratio = req.nextUrl.searchParams.get("ratio") || "16x9";
  const lang = req.nextUrl.searchParams.get("lang") || "";
  const isVertical = ratio === "3x4";
  const preferZh = lang === "zh" || isVertical;

  const maker = await getMakerByUsername(username);

  const rawName = (maker?.name || username).trim();
  const rawTagline = preferZh
    ? maker?.tagline.zh ||
      maker?.tagline.en ||
      "独立开发者 · Build in Public"
    : maker?.tagline.en ||
      maker?.tagline.zh ||
      "Independent software maker building in public.";
  const rawProducts = (maker?.products ?? [])
    .filter((p) => !p.hidden)
    .slice(0, 4)
    .map((p) => p.name.trim())
    .filter(Boolean);

  const mrr = Number(maker?.totalMrr ?? 0);
  const showMrr = !maker?.shipModeEnabled && mrr > 0;
  const commits = Number(maker?.githubStats.contributionsLastYear ?? 0);
  const verified = maker ? maker.revenueSource !== "public_reported" : false;

  const platformBadges: string[] = [];
  const active = maker?.activePlatforms;
  if (maker?.xHandle && (!active || active.includes("x"))) {
    platformBadges.push(`X @${maker.xHandle}`);
  }
  if (maker?.githubHandle && (!active || active.includes("github"))) {
    platformBadges.push(`GH/${maker.githubHandle}`);
  }
  if (maker?.producthuntHandle && (!active || active.includes("producthunt"))) {
    platformBadges.push(`PH @${maker.producthuntHandle}`);
  }
  if (maker?.linkedinHandle && (!active || active.includes("linkedin"))) {
    platformBadges.push(`in/${maker.linkedinHandle}`);
  }
  if (maker?.appstoreUrl && (!active || active.includes("appstore"))) {
    platformBadges.push("App Store");
  }
  if (maker?.jikeUrl && (!active || active.includes("jike"))) {
    platformBadges.push(preferZh ? "即刻" : "Jike");
  }
  if (maker?.xiaohongshuUrl && (!active || active.includes("xiaohongshu"))) {
    platformBadges.push(preferZh ? "小红书" : "RedNote");
  }
  if (maker?.youtubeUrl && (!active || active.includes("youtube"))) {
    platformBadges.push(/bilibili\.com/i.test(maker.youtubeUrl) ? "B站" : "YouTube");
  }

  const staticZhLabels = preferZh
    ? "独立开发者名片已验真月营收近一年代码提交已上线作品持续发布中扫码或访问主页"
    : "";
  const allText = [
    rawName,
    rawTagline,
    ...rawProducts,
    ...platformBadges,
    staticZhLabels,
  ].join("");

  const cjkFontData = await loadCjkFont(allText);
  const hasCjkFont = Boolean(cjkFontData);

  const safeText = (s: string, fallback: string) =>
    hasCjkFont ? s : toAsciiFallback(s) || fallback;

  const name = safeText(rawName, username);
  const tagline = safeText(
    rawTagline,
    "Independent software maker building in public."
  );
  const truncatedTagline =
    tagline.length > (isVertical ? 84 : 108)
      ? `${tagline.slice(0, isVertical ? 81 : 105)}...`
      : tagline;
  const productNames = rawProducts
    .map((p) => (hasCjkFont ? p : toAsciiFallback(p)))
    .filter(Boolean);
  const safeBadges = platformBadges
    .map((b) => (hasCjkFont ? b : toAsciiFallback(b)))
    .filter(Boolean)
    .slice(0, 5);

  const initials =
    maker?.avatarInitials ||
    toAsciiFallback(rawName)
      .split(" ")
      .map((s) => s[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) ||
    "IH";

  const fontFamily = hasCjkFont ? '"Noto Sans SC", sans-serif' : "sans-serif";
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

  if (isVertical) {
    return new ImageResponse(
      (
        <div
          style={{
            height: "100%",
            width: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            backgroundColor: "#09090B",
            color: "#FAFAFA",
            padding: "56px 52px",
            fontFamily,
            backgroundImage:
              "radial-gradient(circle at 85% 12%, rgba(16, 185, 129, 0.24), transparent 46%), radial-gradient(circle at 12% 88%, rgba(6, 182, 212, 0.16), transparent 46%)",
          }}
        >
          {/* Header */}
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
                fontSize: "24px",
                fontWeight: 700,
              }}
            >
              <div
                style={{
                  width: "38px",
                  height: "38px",
                  borderRadius: "10px",
                  backgroundColor: "#10B981",
                  color: "#09090B",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 800,
                  fontSize: "18px",
                }}
              >
                {">_"}
              </div>
              <div style={{ display: "flex" }}>
                <span>indiehackers</span>
                <span style={{ color: "#10B981" }}>.cv</span>
              </div>
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "8px 18px",
                borderRadius: "999px",
                border: "1px solid rgba(16, 185, 129, 0.4)",
                backgroundColor: "rgba(16, 185, 129, 0.12)",
                color: "#34D399",
                fontSize: "18px",
                fontWeight: 700,
              }}
            >
              <span>
                {verified
                  ? "Verified Revenue"
                  : hasCjkFont
                    ? "独立开发者名片"
                    : "Proof-of-Work CV"}
              </span>
            </div>
          </div>

          {/* Identity Card */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "24px",
              padding: "36px",
              borderRadius: "28px",
              backgroundColor: "#141418",
              border: "1px solid rgba(255,255,255,0.1)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "22px" }}>
              <div
                style={{
                  width: "84px",
                  height: "84px",
                  borderRadius: "22px",
                  background: "linear-gradient(135deg, #10B981, #0EA5E9)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "32px",
                  fontWeight: 800,
                  color: "#FFFFFF",
                }}
              >
                {initials}
              </div>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div style={{ display: "flex", fontSize: "44px", fontWeight: 700 }}>
                  {name}
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: "22px",
                    color: "#34D399",
                    marginTop: "6px",
                  }}
                >
                  {`indiehackers.cv/${username}`}
                </div>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                fontSize: "26px",
                lineHeight: 1.5,
                color: "#E4E4E7",
              }}
            >
              {truncatedTagline}
            </div>

            {safeBadges.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "10px" }}>
                {safeBadges.map((b) => (
                  <div
                    key={b}
                    style={{
                      display: "flex",
                      padding: "8px 16px",
                      borderRadius: "12px",
                      border: "1px solid rgba(255,255,255,0.12)",
                      backgroundColor: "rgba(255,255,255,0.04)",
                      fontSize: "18px",
                      color: "#D4D4D8",
                    }}
                  >
                    {b}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Proof-of-Work Metric Card */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              padding: "32px 36px",
              borderRadius: "28px",
              backgroundColor: "#0E1C17",
              border: "1px solid rgba(16, 185, 129, 0.35)",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", fontSize: "18px", color: "#34D399" }}>
                {showMrr
                  ? hasCjkFont
                    ? "月营收 (MRR)"
                    : "MONTHLY REVENUE"
                  : hasCjkFont
                    ? "已上线作品"
                    : "SHIPPED PRODUCTS"}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: "64px",
                  fontWeight: 800,
                  color: "#FFFFFF",
                  marginTop: "6px",
                }}
              >
                {showMrr
                  ? `${formatMrr(mrr)}/mo`
                  : `${productNames.length || maker?.products.length || 0}`}
              </div>
            </div>
            {commits > 0 && (!active || active.includes("github")) && (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "flex-end",
                }}
              >
                <div style={{ display: "flex", fontSize: "18px", color: "#A1A1AA" }}>
                  {hasCjkFont ? "近一年代码提交" : "1Y COMMITS"}
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: "40px",
                    fontWeight: 700,
                    color: "#34D399",
                    marginTop: "6px",
                  }}
                >
                  {commits.toLocaleString("en-US")}
                </div>
              </div>
            )}
          </div>

          {/* Products List */}
          {productNames.length > 0 && (
            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div style={{ display: "flex", fontSize: "18px", color: "#71717A" }}>
                {hasCjkFont ? "代表作品" : "SHIPPED PORTFOLIO"}
              </div>
              <div style={{ display: "flex", flexWrap: "wrap", gap: "12px" }}>
                {productNames.map((prod) => (
                  <div
                    key={prod}
                    style={{
                      display: "flex",
                      padding: "12px 20px",
                      borderRadius: "16px",
                      backgroundColor: "rgba(255,255,255,0.06)",
                      border: "1px solid rgba(255,255,255,0.12)",
                      fontSize: "22px",
                      color: "#FAFAFA",
                    }}
                  >
                    {prod}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Footer */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "1px solid rgba(255,255,255,0.08)",
              paddingTop: "24px",
              fontSize: "20px",
              color: "#71717A",
            }}
          >
            <span>{`indiehackers.cv/${username}`}</span>
            <span style={{ color: "#34D399" }}>
              {hasCjkFont ? "持续发布中 · 独立开发者名片" : "Proof-of-Work Indie CV"}
            </span>
          </div>
        </div>
      ),
      {
        width: 900,
        height: 1200,
        fonts: fontOptions,
      }
    );
  }

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#09090B",
          color: "#FAFAFA",
          padding: "52px 56px",
          fontFamily,
          backgroundImage:
            "radial-gradient(circle at 85% 15%, rgba(16, 185, 129, 0.22), transparent 45%), radial-gradient(circle at 15% 85%, rgba(6, 182, 212, 0.14), transparent 45%)",
        }}
      >
        {/* Top bar */}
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
              fontSize: "24px",
              fontWeight: 700,
              color: "#E4E4E7",
            }}
          >
            <div
              style={{
                width: "36px",
                height: "36px",
                borderRadius: "10px",
                backgroundColor: "#10B981",
                color: "#09090B",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: "18px",
              }}
            >
              {">_"}
            </div>
            <div style={{ display: "flex", alignItems: "center" }}>
              <span>indiehackers</span>
              <span style={{ color: "#10B981" }}>.cv</span>
              <span>{`/${username}`}</span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "8px 18px",
              borderRadius: "999px",
              border: "1px solid rgba(16, 185, 129, 0.4)",
              backgroundColor: "rgba(16, 185, 129, 0.12)",
              color: "#34D399",
              fontSize: "18px",
              fontWeight: 600,
            }}
          >
            <div
              style={{
                width: "10px",
                height: "10px",
                borderRadius: "999px",
                backgroundColor: "#34D399",
                display: "flex",
              }}
            />
            <span>{verified ? "Stripe Verified" : "Proof-of-Work CV"}</span>
          </div>
        </div>

        {/* Center Bento Row */}
        <div
          style={{
            display: "flex",
            gap: "28px",
            alignItems: "stretch",
            marginTop: "24px",
            marginBottom: "24px",
          }}
        >
          {/* Identity */}
          <div
            style={{
              flex: 1.35,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: "32px",
              borderRadius: "24px",
              backgroundColor: "#141418",
              border: "1px solid rgba(255,255,255,0.1)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
              <div
                style={{
                  width: "72px",
                  height: "72px",
                  borderRadius: "20px",
                  background: "linear-gradient(135deg, #10B981, #0EA5E9)",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontSize: "28px",
                  fontWeight: 800,
                  color: "#FFFFFF",
                }}
              >
                {initials}
              </div>
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div
                  style={{
                    display: "flex",
                    fontSize: "40px",
                    fontWeight: 700,
                    lineHeight: 1.1,
                  }}
                >
                  {name}
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: "19px",
                    color: "#A1A1AA",
                    marginTop: "6px",
                  }}
                >
                  {`@${username}`}
                </div>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                fontSize: "22px",
                lineHeight: 1.45,
                color: "#D4D4D8",
                marginTop: "24px",
              }}
            >
              {truncatedTagline}
            </div>
          </div>

          {/* Revenue or Proof-of-Work Stat */}
          <div
            style={{
              flex: 0.9,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: "32px",
              borderRadius: "24px",
              backgroundColor: "#0E1C17",
              border: "1px solid rgba(16, 185, 129, 0.35)",
            }}
          >
            <div
              style={{
                display: "flex",
                fontSize: "16px",
                letterSpacing: "0.08em",
                color: "#34D399",
                fontWeight: 700,
              }}
            >
              {showMrr
                ? verified
                  ? "VERIFIED REVENUE"
                  : "MONTHLY REVENUE"
                : "PROOF OF WORK"}
            </div>
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                gap: "8px",
                marginTop: "12px",
              }}
            >
              <span
                style={{
                  fontSize: "64px",
                  fontWeight: 800,
                  color: "#FFFFFF",
                  lineHeight: 1,
                }}
              >
                {showMrr
                  ? formatMrr(mrr)
                  : `${productNames.length || maker?.products.length || 0}`}
              </span>
              <span style={{ fontSize: "24px", color: "#A1A1AA" }}>
                {showMrr ? "/mo" : "shipped"}
              </span>
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "18px",
                color: "#A1A1AA",
                marginTop: "18px",
              }}
            >
              {commits > 0 && (!active || active.includes("github"))
                ? `${commits.toLocaleString("en-US")} GitHub commits (1y)`
                : safeBadges.slice(0, 2).join(" · ") || "Shipping live"}
            </div>
          </div>
        </div>

        {/* Bottom products row */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {productNames.length > 0 ? (
              productNames.map((prod) => (
                <div
                  key={prod}
                  style={{
                    display: "flex",
                    padding: "8px 16px",
                    borderRadius: "12px",
                    backgroundColor: "rgba(255,255,255,0.06)",
                    border: "1px solid rgba(255,255,255,0.12)",
                    fontSize: "18px",
                    color: "#E4E4E7",
                  }}
                >
                  {prod}
                </div>
              ))
            ) : (
              <div style={{ display: "flex", fontSize: "18px", color: "#71717A" }}>
                Building & shipping in public
              </div>
            )}
          </div>
          <div style={{ display: "flex", fontSize: "18px", color: "#71717A" }}>
            indiehackers.cv
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: fontOptions,
    }
  );
}
