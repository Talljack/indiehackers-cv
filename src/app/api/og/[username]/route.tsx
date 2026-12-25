import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { getMakerByUsername } from "@/lib/profiles";
import { formatMrr } from "@/lib/utils";

function toAsciiFallback(input: string): string {
  return input.replace(/[^\x20-\x7E]/g, "").trim();
}

const cjkFontCache = new Map<string, ArrayBuffer>();

async function fetchCjkFontFromHost(
  host: string,
  uniqueChars: string,
  signal: AbortSignal
): Promise<ArrayBuffer> {
  const cssUrl = `${host}/css2?family=Noto+Sans+SC:wght@700&text=${encodeURIComponent(uniqueChars)}`;
  const cssRes = await fetch(cssUrl, {
    signal,
    headers: {
      // Older Safari UA ensures Google Fonts / mirrors serve a .ttf URL compatible with Satori
      "User-Agent":
        "Mozilla/5.0 (Macintosh; U; Intel Mac OS X 10_6_8; de-at) AppleWebKit/533.21.1 (KHTML, like Gecko) Version/5.0.5 Safari/533.21.1",
    },
  });
  if (!cssRes.ok) throw new Error(`CSS ${cssRes.status}`);
  const css = await cssRes.text();
  const match = css.match(
    /src:\s*url\(([^)]+)\)\s*format\(['"](?:truetype|opentype)['"]\)/
  );
  if (!match?.[1]) throw new Error("No TTF URL");
  const fontUrl =
    host.includes("loli.net")
      ? match[1].replace("fonts.gstatic.com", "gstatic.loli.net")
      : match[1];
  const fontRes = await fetch(fontUrl, { signal });
  if (!fontRes.ok) throw new Error(`Font ${fontRes.status}`);
  return fontRes.arrayBuffer();
}

async function loadCjkFont(text: string): Promise<ArrayBuffer | null> {
  if (!/[^\x00-\x7F]/.test(text)) return null;
  const uniqueChars = Array.from(new Set(text)).sort().join("").slice(0, 320);
  const cached = cjkFontCache.get(uniqueChars);
  if (cached) return cached;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2000);
  try {
    const buf = await Promise.any([
      fetchCjkFontFromHost("https://fonts.googleapis.com", uniqueChars, controller.signal),
      fetchCjkFontFromHost("https://fonts.loli.net", uniqueChars, controller.signal),
    ]);
    if (cjkFontCache.size > 40) {
      const oldest = cjkFontCache.keys().next().value;
      if (oldest) cjkFontCache.delete(oldest);
    }
    cjkFontCache.set(uniqueChars, buf);
    return buf;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

async function fetchImageDataUrl(url?: string): Promise<string | null> {
  if (!url || !/^https:\/\//i.test(url)) return null;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 2200);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "indiehackers-cv-og" },
    });
    if (!res.ok) return null;
    const ct = (res.headers.get("content-type") || "").split(";")[0].trim();
    if (!/^image\/(png|jpeg|jpg|gif)$/i.test(ct)) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength > 1_200_000) return null;
    return `data:${ct};base64,${Buffer.from(buf).toString("base64")}`;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

const HEATMAP_COLORS = [
  "#18181F",
  "#064E3B",
  "#059669",
  "#10B981",
  "#34D399",
];

function buildHeatmapWeeks(
  days?: { date: string; count: number; level: number }[],
  fallbackHeatmap?: number[],
  weeksCount = 20
): number[][] {
  const totalCells = weeksCount * 7;
  let levels: number[] = [];
  if (Array.isArray(days) && days.length > 0) {
    levels = days.slice(-totalCells).map((d) => Math.max(0, Math.min(4, d.level)));
  } else if (Array.isArray(fallbackHeatmap) && fallbackHeatmap.length > 0) {
    levels = fallbackHeatmap.slice(-totalCells).map((v) => Math.max(0, Math.min(4, v)));
  }
  while (levels.length < totalCells) {
    levels.unshift(0);
  }
  const weeks: number[][] = [];
  for (let w = 0; w < weeksCount; w++) {
    weeks.push(levels.slice(w * 7, w * 7 + 7));
  }
  return weeks;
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
  const rawLocation = (maker?.location || "").trim();
  const rawTagline = preferZh
    ? maker?.tagline.zh ||
      maker?.tagline.en ||
      "独立开发者 · Build in Public"
    : maker?.tagline.en ||
      maker?.tagline.zh ||
      "Independent software maker building in public.";

  const allVisibleProducts = (maker?.products ?? []).filter(
    (p) => !p.hidden && p.status !== "graveyard"
  );
  const totalShippedCount = allVisibleProducts.length;
  const visibleProducts = allVisibleProducts.slice(0, 4);

  const mrr = Number(maker?.totalMrr ?? 0);
  const showMrr = !maker?.shipModeEnabled && mrr > 0;
  const commits = Number(maker?.githubStats.contributionsLastYear ?? 0);
  const publicRepos = Number(maker?.githubStats.publicRepos ?? 0);
  const totalStars = Number(maker?.githubStats.totalStars ?? 0);
  const currentStreak = Number(maker?.githubStats.currentStreak ?? 0);
  const verified = maker ? maker.revenueSource !== "public_reported" : false;
  const active = maker?.activePlatforms;
  const showGithub =
    maker?.showGithubHeatmap !== false &&
    (!active || active.includes("github"));

  const platformBadges: { label: string; color: string }[] = [];
  if (maker?.xHandle && (!active || active.includes("x"))) {
    platformBadges.push({ label: `X @${maker.xHandle}`, color: "#E4E4E7" });
  }
  if (maker?.githubHandle && (!active || active.includes("github"))) {
    platformBadges.push({ label: `GH/${maker.githubHandle}`, color: "#34D399" });
  }
  if (maker?.producthuntHandle && (!active || active.includes("producthunt"))) {
    platformBadges.push({ label: `PH @${maker.producthuntHandle}`, color: "#FB923C" });
  }
  if (maker?.linkedinHandle && (!active || active.includes("linkedin"))) {
    platformBadges.push({ label: `in/${maker.linkedinHandle}`, color: "#38BDF8" });
  }
  if (maker?.appstoreUrl && (!active || active.includes("appstore"))) {
    platformBadges.push({ label: "App Store", color: "#60A5FA" });
  }
  if (maker?.jikeUrl && (!active || active.includes("jike"))) {
    platformBadges.push({ label: preferZh ? "即刻" : "Jike", color: "#FACC15" });
  }
  if (maker?.xiaohongshuUrl && (!active || active.includes("xiaohongshu"))) {
    platformBadges.push({ label: preferZh ? "小红书" : "RedNote", color: "#FB7185" });
  }
  if (maker?.youtubeUrl && (!active || active.includes("youtube"))) {
    const isBili = /bilibili\.com/i.test(maker.youtubeUrl);
    platformBadges.push({
      label: isBili ? "B站" : "YouTube",
      color: isBili ? "#F472B6" : "#F87171",
    });
  }

  const productTaglines = visibleProducts.map((p) =>
    preferZh ? p.tagline.zh || p.tagline.en : p.tagline.en || p.tagline.zh
  );
  const techStack = (maker?.techStack ?? []).slice(0, 6);

  const staticZhLabels = preferZh
    ? "独立开发者名片已验真月营收近一年提交连更天仓库代表作品集持续发布中访问完整交互式名片已上线款"
    : "";
  const allText = [
    rawName,
    rawLocation,
    rawTagline,
    ...visibleProducts.map((p) => p.name),
    ...productTaglines,
    ...platformBadges.map((b) => b.label),
    ...techStack,
    staticZhLabels,
  ].join("");

  // Load CJK font + real avatar + real product icons in parallel
  const [cjkFontData, avatarDataUrl, ...productIconUrls] = await Promise.all([
    loadCjkFont(allText),
    fetchImageDataUrl(maker?.avatarUrl),
    ...visibleProducts.map((p) =>
      /^https:\/\//i.test(p.icon || "") ? fetchImageDataUrl(p.icon) : Promise.resolve(null)
    ),
  ]);

  const hasCjkFont = Boolean(cjkFontData);
  const safeText = (s: string, fallback: string) =>
    hasCjkFont ? s : toAsciiFallback(s) || fallback;

  const name = safeText(rawName, username);
  const location = safeText(rawLocation, "");
  const tagline = safeText(
    rawTagline,
    "Independent software maker building in public."
  );
  const truncatedTagline =
    tagline.length > (isVertical ? 66 : 104)
      ? `${tagline.slice(0, isVertical ? 63 : 101)}...`
      : tagline;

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
    const heatmapWeeks = buildHeatmapWeeks(
      maker?.githubStats.days,
      maker?.githubStats.heatmap,
      22
    );

    return new ImageResponse(
      (
        <div
          style={{
            height: "100%",
            width: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            backgroundColor: "#07080B",
            color: "#FAFAFA",
            padding: "44px 44px 38px",
            fontFamily,
            backgroundImage:
              "radial-gradient(circle at 88% 8%, rgba(16, 185, 129, 0.22), transparent 42%), radial-gradient(circle at 10% 92%, rgba(6, 182, 212, 0.14), transparent 44%)",
          }}
        >
          {/* 1. Top Bar */}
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
                gap: "10px",
                fontSize: "22px",
                fontWeight: 700,
              }}
            >
              <div
                style={{
                  width: "34px",
                  height: "34px",
                  borderRadius: "9px",
                  backgroundColor: "#10B981",
                  color: "#07080B",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 800,
                  fontSize: "16px",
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
                padding: "7px 16px",
                borderRadius: "999px",
                border: "1px solid rgba(16, 185, 129, 0.4)",
                backgroundColor: "rgba(16, 185, 129, 0.12)",
                color: "#34D399",
                fontSize: "16px",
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

          {/* 2. Identity Bento Card */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "18px",
              padding: "28px 30px",
              borderRadius: "24px",
              backgroundColor: "#111217",
              border: "1px solid rgba(255,255,255,0.09)",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "20px" }}>
              {avatarDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarDataUrl}
                  alt={name}
                  width={76}
                  height={76}
                  style={{
                    width: "76px",
                    height: "76px",
                    borderRadius: "20px",
                    objectFit: "cover",
                    border: "2px solid rgba(52, 211, 153, 0.45)",
                  }}
                />
              ) : (
                <div
                  style={{
                    width: "76px",
                    height: "76px",
                    borderRadius: "20px",
                    background: "linear-gradient(135deg, #10B981, #0EA5E9)",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: "30px",
                    fontWeight: 800,
                    color: "#FFFFFF",
                  }}
                >
                  {initials}
                </div>
              )}
              <div style={{ display: "flex", flexDirection: "column", flex: 1 }}>
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <span style={{ fontSize: "38px", fontWeight: 700, lineHeight: 1.1 }}>
                    {name}
                  </span>
                  {showMrr && (
                    <span
                      style={{
                        padding: "4px 12px",
                        borderRadius: "999px",
                        backgroundColor: "rgba(16, 185, 129, 0.16)",
                        border: "1px solid rgba(52, 211, 153, 0.4)",
                        color: "#34D399",
                        fontSize: "18px",
                        fontWeight: 700,
                      }}
                    >
                      {`${formatMrr(mrr)}/mo`}
                    </span>
                  )}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "12px",
                    fontSize: "19px",
                    color: "#34D399",
                    marginTop: "6px",
                  }}
                >
                  <span>{`indiehackers.cv/${username}`}</span>
                  {location && (
                    <span style={{ color: "#71717A" }}>{`· ${location}`}</span>
                  )}
                </div>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                fontSize: "21px",
                lineHeight: 1.45,
                color: "#E4E4E7",
              }}
            >
              {truncatedTagline}
            </div>

            {platformBadges.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                {platformBadges.slice(0, 6).map((b) => (
                  <div
                    key={b.label}
                    style={{
                      display: "flex",
                      padding: "6px 14px",
                      borderRadius: "10px",
                      border: "1px solid rgba(255,255,255,0.1)",
                      backgroundColor: "rgba(255,255,255,0.04)",
                      fontSize: "16px",
                      color: b.color,
                    }}
                  >
                    {safeText(b.label, b.label)}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* 3. Live GitHub 22-Week Heatmap Bento Card */}
          {showGithub && (
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                gap: "14px",
                padding: "24px 28px",
                borderRadius: "24px",
                backgroundColor: "#0D1513",
                border: "1px solid rgba(16, 185, 129, 0.3)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
                  <span style={{ fontSize: "20px", fontWeight: 700, color: "#FAFAFA" }}>
                    {hasCjkFont
                      ? `GitHub · 近一年 ${commits.toLocaleString("en-US")} 次提交`
                      : `GitHub · ${commits.toLocaleString("en-US")} commits (1y)`}
                  </span>
                  {currentStreak > 0 && (
                    <span
                      style={{
                        padding: "3px 10px",
                        borderRadius: "999px",
                        backgroundColor: "rgba(245, 158, 11, 0.16)",
                        color: "#FBBF24",
                        fontSize: "15px",
                      }}
                    >
                      {hasCjkFont ? `连更 ${currentStreak} 天` : `${currentStreak}d streak`}
                    </span>
                  )}
                </div>
                <div style={{ display: "flex", fontSize: "16px", color: "#A1A1AA", gap: "12px" }}>
                  <span>{`${publicRepos} ${hasCjkFont ? "仓库" : "repos"}`}</span>
                  <span style={{ color: "#34D399" }}>{`${totalStars} Stars`}</span>
                </div>
              </div>

              {/* 22 weeks x 7 days heatmap matrix */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  gap: "6px",
                }}
              >
                {heatmapWeeks.map((week, wIdx) => (
                  <div
                    key={wIdx}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: "6px",
                    }}
                  >
                    {week.map((lvl, dIdx) => (
                      <div
                        key={dIdx}
                        style={{
                          width: "26px",
                          height: "20px",
                          borderRadius: "5px",
                          backgroundColor: HEATMAP_COLORS[lvl] || HEATMAP_COLORS[0],
                          border:
                            lvl >= 3
                              ? "1px solid rgba(110, 231, 183, 0.55)"
                              : "1px solid rgba(255,255,255,0.04)",
                        }}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 4. Rich 2x2 Shipped Portfolio Bento Grid */}
          <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
              }}
            >
              <span style={{ fontSize: "18px", fontWeight: 700, color: "#A1A1AA" }}>
                {hasCjkFont
                  ? `代表作品集 (${totalShippedCount || visibleProducts.length})`
                  : `SHIPPED PORTFOLIO (${totalShippedCount || visibleProducts.length})`}
              </span>
              {techStack.length > 0 && (
                <div style={{ display: "flex", gap: "8px", fontSize: "14px", color: "#71717A" }}>
                  {techStack.slice(0, 4).map((t) => (
                    <span key={t}>{t}</span>
                  ))}
                </div>
              )}
            </div>

            <div
              style={{
                display: "flex",
                flexWrap: "wrap",
                gap: "14px",
              }}
            >
              {visibleProducts.map((prod, idx) => {
                const iconUrl = productIconUrls[idx];
                const rawDesc = preferZh
                  ? prod.tagline.zh || prod.tagline.en
                  : prod.tagline.en || prod.tagline.zh;
                const desc = safeText(rawDesc, "Live product");
                const shortDesc = desc.length > 34 ? `${desc.slice(0, 32)}...` : desc;
                const prodBadge =
                  prod.mrr > 0
                    ? `${formatMrr(prod.mrr)}/mo`
                    : prod.url?.includes("apps.apple.com")
                      ? "App Store"
                      : prod.url?.includes("github.com")
                        ? "GitHub"
                        : "Live";
                const mono = toAsciiFallback(prod.name).slice(0, 2).toUpperCase() || "APP";
                return (
                  <div
                    key={prod.id}
                    style={{
                      width: "399px",
                      display: "flex",
                      flexDirection: "column",
                      justifyContent: "space-between",
                      gap: "10px",
                      padding: "18px 20px",
                      borderRadius: "20px",
                      backgroundColor: "#111217",
                      border: "1px solid rgba(255,255,255,0.1)",
                    }}
                  >
                    <div
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: "12px",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1 }}>
                        {iconUrl ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img
                            src={iconUrl}
                            alt={prod.name}
                            width={42}
                            height={42}
                            style={{
                              width: "42px",
                              height: "42px",
                              borderRadius: "11px",
                              objectFit: "cover",
                              border: "1px solid rgba(255,255,255,0.12)",
                            }}
                          />
                        ) : (
                          <div
                            style={{
                              width: "42px",
                              height: "42px",
                              borderRadius: "11px",
                              backgroundColor: "rgba(16, 185, 129, 0.14)",
                              border: "1px solid rgba(52, 211, 153, 0.3)",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              fontSize: "16px",
                              fontWeight: 800,
                              color: "#34D399",
                            }}
                          >
                            {mono}
                          </div>
                        )}
                        <div
                          style={{
                            display: "flex",
                            fontSize: "17px",
                            fontWeight: 700,
                            lineHeight: 1.2,
                            color: "#FAFAFA",
                            whiteSpace: "nowrap",
                          }}
                        >
                          {(() => {
                            const full = safeText(prod.name, prod.name);
                            return full.length > 22 ? `${full.slice(0, 21)}…` : full;
                          })()}
                        </div>
                      </div>
                      <span
                        style={{
                          padding: "3px 10px",
                          borderRadius: "999px",
                          backgroundColor: "rgba(16, 185, 129, 0.12)",
                          color: "#34D399",
                          fontSize: "13px",
                          fontWeight: 700,
                        }}
                      >
                        {prodBadge}
                      </span>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        fontSize: "15px",
                        lineHeight: 1.4,
                        color: "#A1A1AA",
                      }}
                    >
                      {shortDesc}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* 5. Footer */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "1px solid rgba(255,255,255,0.08)",
              paddingTop: "18px",
              fontSize: "18px",
              color: "#71717A",
            }}
          >
            <span style={{ color: "#E4E4E7" }}>{`indiehackers.cv/${username}`}</span>
            <span style={{ color: "#34D399" }}>
              {hasCjkFont ? "访问完整交互式名片" : "Proof-of-Work Indie CV"}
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

  // 16:9 Horizontal OG Card (X / SEO / Link Previews)
  const productNames = visibleProducts
    .map((p) => safeText(p.name, p.name))
    .filter(Boolean);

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

        <div
          style={{
            display: "flex",
            gap: "28px",
            alignItems: "stretch",
            marginTop: "24px",
            marginBottom: "24px",
          }}
        >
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
              {avatarDataUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={avatarDataUrl}
                  alt={name}
                  width={72}
                  height={72}
                  style={{
                    width: "72px",
                    height: "72px",
                    borderRadius: "20px",
                    objectFit: "cover",
                  }}
                />
              ) : (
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
              )}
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
                  : `${totalShippedCount || productNames.length || 0}`}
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
              {showGithub && commits > 0
                ? `${commits.toLocaleString("en-US")} GitHub commits (1y)`
                : platformBadges
                    .slice(0, 2)
                    .map((b) => safeText(b.label, b.label))
                    .join(" · ") || "Shipping live"}
            </div>
          </div>
        </div>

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
