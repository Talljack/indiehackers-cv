import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { safeFetchPublicUrl } from "@/lib/auth-guard";
import { loadCjkFont, toAsciiFallback } from "@/lib/og-fonts";
import { getMakerByUsername } from "@/lib/profiles";
import { formatMrr } from "@/lib/utils";

async function fetchImageDataUrl(url?: string): Promise<string | null> {
  if (!url || !/^https:\/\//i.test(url)) return null;
  try {
    const { response: res } = await safeFetchPublicUrl(
      url,
      {
        headers: { "User-Agent": "indiehackers-cv-og" },
        signal: AbortSignal.timeout(2200),
      },
      2
    );
    if (!res.ok) return null;
    const ct = (res.headers.get("content-type") || "").split(";")[0].trim();
    if (!/^image\/(png|jpeg|jpg|gif)$/i.test(ct)) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength > 1_200_000) return null;
    return `data:${ct};base64,${Buffer.from(buf).toString("base64")}`;
  } catch {
    return null;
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
  if (maker?.privateMode) {
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: "#060609",
            color: "#FAFAFA",
            fontFamily: "sans-serif",
          }}
        >
          <div style={{ fontSize: "28px", fontWeight: 800, color: "#34D399" }}>
            indiehackers.cv
          </div>
          <div style={{ fontSize: "42px", fontWeight: 800, marginTop: "14px" }}>
            Private Maker Profile
          </div>
        </div>
      ),
      {
        width: isVertical ? 900 : 1200,
        height: isVertical ? 1200 : 630,
        headers: { "Cache-Control": "private, no-store" },
      }
    );
  }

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
    ? "独立开发者名片已验真月营收年化近一年提交连更天仓库代表作品集持续发布中访问完整交互式名片已上线款活跃度技术栈"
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
                  showMrr && prod.mrr > 0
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

  const landscapeHeatmapWeeks = buildHeatmapWeeks(
    maker?.githubStats.days,
    maker?.githubStats.heatmap,
    18
  );
  const mrrBars = (() => {
    const hist = maker?.mrrHistory ?? [];
    if (hist.length >= 2) {
      const vals = hist.slice(-6).map((h) => Math.max(0, Number(h.mrr || 0)));
      const max = Math.max(...vals, 1);
      return vals.map((v) => Math.max(18, Math.round((v / max) * 100)));
    }
    return [28, 42, 55, 68, 82, 100];
  })();
  const topProducts = visibleProducts.slice(0, 3);

  return new ImageResponse(
    (
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#06070A",
          color: "#FAFAFA",
          padding: "36px 44px 32px",
          fontFamily,
          backgroundImage:
            "radial-gradient(circle at 86% 12%, rgba(16, 185, 129, 0.22), transparent 42%), radial-gradient(circle at 12% 88%, rgba(6, 182, 212, 0.14), transparent 44%)",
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
              fontSize: "21px",
              fontWeight: 700,
              color: "#E4E4E7",
            }}
          >
            <div
              style={{
                width: "34px",
                height: "34px",
                borderRadius: "9px",
                backgroundColor: "#10B981",
                color: "#06070A",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 800,
                fontSize: "16px",
              }}
            >
              {">_"}
            </div>
            <div style={{ display: "flex", alignItems: "center" }}>
              <span>indiehackers</span>
              <span style={{ color: "#10B981" }}>.cv</span>
              <span style={{ color: "#A1A1AA" }}>{`/${username}`}</span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
            {location && (
              <div
                style={{
                  display: "flex",
                  padding: "6px 14px",
                  borderRadius: "999px",
                  border: "1px solid rgba(255,255,255,0.1)",
                  backgroundColor: "rgba(255,255,255,0.04)",
                  color: "#A1A1AA",
                  fontSize: "14px",
                }}
              >
                {location.slice(0, 24)}
              </div>
            )}
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "6px 16px",
                borderRadius: "999px",
                border: "1px solid rgba(16, 185, 129, 0.4)",
                backgroundColor: "rgba(16, 185, 129, 0.12)",
                color: "#34D399",
                fontSize: "15px",
                fontWeight: 700,
              }}
            >
              <div
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "999px",
                  backgroundColor: "#34D399",
                  display: "flex",
                }}
              />
              <span>
                {verified
                  ? preferZh
                    ? "收入已验真"
                    : "Revenue Verified"
                  : "Proof-of-Work CV"}
              </span>
            </div>
          </div>
        </div>

        {/* Middle Bento Row */}
        <div
          style={{
            display: "flex",
            gap: "20px",
            alignItems: "stretch",
            marginTop: "18px",
            marginBottom: "18px",
            flex: 1,
          }}
        >
          {/* Left Identity Bento Card */}
          <div
            style={{
              flex: 1.22,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: "26px 28px",
              borderRadius: "24px",
              backgroundColor: "rgba(20, 20, 26, 0.92)",
              border: "1px solid rgba(255,255,255,0.1)",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
                {avatarDataUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={avatarDataUrl}
                    alt={name}
                    width={68}
                    height={68}
                    style={{
                      width: "68px",
                      height: "68px",
                      borderRadius: "18px",
                      objectFit: "cover",
                      border: "1px solid rgba(255,255,255,0.12)",
                    }}
                  />
                ) : (
                  <div
                    style={{
                      width: "68px",
                      height: "68px",
                      borderRadius: "18px",
                      background: "linear-gradient(135deg, #10B981, #0EA5E9)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "26px",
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
                      fontSize: "36px",
                      fontWeight: 800,
                      lineHeight: 1.08,
                      color: "#FFFFFF",
                    }}
                  >
                    {name}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      marginTop: "6px",
                    }}
                  >
                    <span style={{ fontSize: "17px", color: "#34D399" }}>
                      {`@${username}`}
                    </span>
                    {platformBadges.slice(0, 2).map((b) => (
                      <span
                        key={b.label}
                        style={{
                          padding: "2px 9px",
                          borderRadius: "999px",
                          backgroundColor: "rgba(255,255,255,0.06)",
                          border: "1px solid rgba(255,255,255,0.1)",
                          fontSize: "12px",
                          color: b.color,
                        }}
                      >
                        {safeText(b.label, b.label)}
                      </span>
                    ))}
                  </div>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  fontSize: "20px",
                  lineHeight: 1.45,
                  color: "#D4D4D8",
                  marginTop: "18px",
                }}
              >
                {truncatedTagline}
              </div>
            </div>

            {/* Tech stack pills */}
            {techStack.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "16px" }}>
                {techStack.slice(0, 5).map((tech) => (
                  <div
                    key={tech}
                    style={{
                      display: "flex",
                      padding: "5px 12px",
                      borderRadius: "9px",
                      backgroundColor: "rgba(255,255,255,0.05)",
                      border: "1px solid rgba(255,255,255,0.09)",
                      fontSize: "13px",
                      color: "#A1A1AA",
                    }}
                  >
                    {safeText(tech, tech)}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Bento Stack: Revenue Card + GitHub Heatmap Card */}
          <div
            style={{
              flex: 0.95,
              display: "flex",
              flexDirection: "column",
              gap: "14px",
            }}
          >
            {/* Card A: Revenue / Shipped Metric + Trend Bars */}
            <div
              style={{
                flex: 1,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                padding: "22px 24px",
                borderRadius: "22px",
                backgroundColor: "#0B1914",
                border: "1px solid rgba(16, 185, 129, 0.35)",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column" }}>
                <div
                  style={{
                    display: "flex",
                    fontSize: "13px",
                    letterSpacing: "0.08em",
                    color: "#34D399",
                    fontWeight: 700,
                  }}
                >
                  {showMrr
                    ? verified
                      ? preferZh
                        ? "已验真月营收 (MRR)"
                        : "VERIFIED MRR"
                      : preferZh
                        ? "月营收 (MRR)"
                        : "MONTHLY REVENUE"
                    : "PROOF OF WORK"}
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "baseline",
                    gap: "6px",
                    marginTop: "6px",
                  }}
                >
                  <span
                    style={{
                      fontSize: "50px",
                      fontWeight: 900,
                      color: "#FFFFFF",
                      lineHeight: 1,
                    }}
                  >
                    {showMrr
                      ? formatMrr(mrr)
                      : `${totalShippedCount || productNames.length || 0}`}
                  </span>
                  <span style={{ fontSize: "19px", color: "#A1A1AA" }}>
                    {showMrr ? "/mo" : "shipped"}
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: "13px",
                    color: "#6EE7B7",
                    marginTop: "6px",
                  }}
                >
                  {showMrr
                    ? `ARR ${formatMrr(mrr * 12)} · ${totalShippedCount} ${preferZh ? "款作品" : "products"}`
                    : preferZh
                      ? "持续发布中 · Build in Public"
                      : "Shipping live · Build in Public"}
                </div>
              </div>

              {/* Mini Growth Bars */}
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-end",
                  gap: "6px",
                  height: "76px",
                  paddingBottom: "4px",
                }}
              >
                {mrrBars.map((pct, idx) => (
                  <div
                    key={idx}
                    style={{
                      width: "12px",
                      height: `${Math.max(16, Math.round((pct / 100) * 68))}px`,
                      borderRadius: "4px",
                      backgroundColor:
                        idx === mrrBars.length - 1
                          ? "#34D399"
                          : "rgba(52, 211, 153, 0.35)",
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Card B: Real GitHub 18-Week Heatmap */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                padding: "16px 22px",
                borderRadius: "22px",
                backgroundColor: "rgba(20, 20, 26, 0.92)",
                border: "1px solid rgba(255,255,255,0.1)",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  marginBottom: "10px",
                }}
              >
                <span
                  style={{
                    fontSize: "13px",
                    fontWeight: 700,
                    color: "#A1A1AA",
                    letterSpacing: "0.05em",
                  }}
                >
                  {preferZh ? "代码交付热力图" : "SHIPPING HEATMAP"}
                </span>
                <span style={{ fontSize: "13px", color: "#34D399", fontWeight: 700 }}>
                  {commits > 0
                    ? `${commits.toLocaleString("en-US")} commits`
                    : `${publicRepos} repos`}
                  {totalStars > 0 ? ` · ${totalStars.toLocaleString("en-US")} stars` : ""}
                </span>
              </div>
              <div style={{ display: "flex", gap: "5px", justifyContent: "space-between" }}>
                {landscapeHeatmapWeeks.map((week, wi) => (
                  <div
                    key={wi}
                    style={{ display: "flex", flexDirection: "column", gap: "4px" }}
                  >
                    {week.map((lvl, di) => (
                      <div
                        key={di}
                        style={{
                          width: "12px",
                          height: "12px",
                          borderRadius: "3px",
                          backgroundColor: HEATMAP_COLORS[lvl] || HEATMAP_COLORS[0],
                        }}
                      />
                    ))}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Shipped Products Bento Strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px", flex: 1 }}>
            {topProducts.length > 0 ? (
              topProducts.map((prod, idx) => {
                const iconUrl = productIconUrls[idx];
                const prodName = safeText(prod.name, prod.name).slice(0, 22);
                const prodMrr =
                  showMrr && prod.mrr > 0 ? `${formatMrr(prod.mrr)}/mo` : null;
                return (
                  <div
                    key={prod.id || prod.name}
                    style={{
                      flex: 1,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: "10px",
                      padding: "12px 16px",
                      borderRadius: "16px",
                      backgroundColor: "rgba(255,255,255,0.04)",
                      border: "1px solid rgba(255,255,255,0.1)",
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                      {iconUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={iconUrl}
                          alt={prodName}
                          width={28}
                          height={28}
                          style={{
                            width: "28px",
                            height: "28px",
                            borderRadius: "7px",
                            objectFit: "cover",
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: "28px",
                            height: "28px",
                            borderRadius: "7px",
                            backgroundColor: "rgba(16, 185, 129, 0.16)",
                            border: "1px solid rgba(16, 185, 129, 0.35)",
                            color: "#34D399",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            fontSize: "13px",
                            fontWeight: 800,
                          }}
                        >
                          {prodName.slice(0, 1).toUpperCase()}
                        </div>
                      )}
                      <span
                        style={{
                          fontSize: "16px",
                          fontWeight: 700,
                          color: "#F4F4F5",
                        }}
                      >
                        {prodName}
                      </span>
                    </div>
                    {prodMrr && (
                      <span
                        style={{
                          fontSize: "14px",
                          fontWeight: 800,
                          color: "#34D399",
                        }}
                      >
                        {prodMrr}
                      </span>
                    )}
                  </div>
                );
              })
            ) : (
              <div style={{ display: "flex", fontSize: "16px", color: "#71717A" }}>
                Building & shipping in public on indiehackers.cv
              </div>
            )}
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
