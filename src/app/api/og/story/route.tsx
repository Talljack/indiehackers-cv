import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { loadCjkFont, toAsciiFallback } from "@/lib/og-fonts";
import { getMergedStoryBySlug } from "@/lib/stories";

function formatUsd(mrr: number): string {
  if (mrr >= 1_000_000) return `$${(mrr / 1_000_000).toFixed(1)}M`;
  if (mrr >= 1_000) return `$${(mrr / 1_000).toFixed(mrr % 1000 === 0 ? 0 : 1)}k`;
  return `$${mrr}`;
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const slug = sp.get("slug")?.trim() || "";
  const preferZh = sp.get("lang") === "zh";

  const entry = slug ? await getMergedStoryBySlug(slug).catch(() => null) : null;

  const rawTitle = entry
    ? (preferZh
        ? entry.story.headline.zh || entry.story.headline.en
        : entry.story.headline.en || entry.story.headline.zh
      ).slice(0, 88)
    : (
        sp.get("title") || "How Solo Founders Scale Micro-SaaS to $10k+/mo"
      ).slice(0, 88);

  const rawExcerpt = entry
    ? (preferZh
        ? entry.story.summary.zh || entry.story.summary.en
        : entry.story.summary.en || entry.story.summary.zh
      ).slice(0, 128)
    : preferZh
      ? "拆解真实独立开发者的第一笔收入、冷启动渠道、技术栈与可持续变现结构。"
      : "First-dollar playbook, acquisition channels, tech stack, and real revenue breakdown.";

  const rawMaker = entry
    ? entry.maker.name.slice(0, 40)
    : (sp.get("maker") || "Indie Founder").slice(0, 40);

  const username = entry
    ? entry.maker.username.slice(0, 32)
    : toAsciiFallback(sp.get("username") || "maker").slice(0, 32) || "maker";

  const category = (
    entry ? entry.story.category : sp.get("category") || "FOUNDER PLAYBOOK"
  )
    .replace(/_/g, " ")
    .toUpperCase()
    .slice(0, 24);

  const mrr = entry ? Math.max(0, Number(entry.maker.totalMrr || 0)) : 0;
  const readTime = entry?.story.readTimeMinutes || 5;
  const products = (entry?.maker.products ?? [])
    .filter((p) => !p.hidden)
    .slice(0, 3);
  const techStack = (entry?.maker.techStack ?? []).slice(0, 4);

  const firstTakeaway = entry?.story.beginnerTakeaways?.[0]
    ? (preferZh
        ? entry.story.beginnerTakeaways[0].zh || entry.story.beginnerTakeaways[0].en
        : entry.story.beginnerTakeaways[0].en || entry.story.beginnerTakeaways[0].zh
      ).slice(0, 66)
    : "";

  const staticZh = preferZh
    ? "深度拆解分钟阅读代表产品与营收年化第一笔收入增长复盘已出售核心启示"
    : "";

  const cjkFontData = await loadCjkFont(
    [
      rawTitle,
      rawExcerpt,
      rawMaker,
      firstTakeaway,
      ...products.map((p) => p.name),
      ...techStack,
      staticZh,
    ].join("")
  );
  const hasCjk = Boolean(cjkFontData);
  const safe = (s: string, fallback: string) =>
    hasCjk ? s : toAsciiFallback(s) || fallback;

  const title = safe(
    rawTitle,
    entry?.story.headline.en ?? "How Solo Founders Scale Micro-SaaS"
  );
  const excerpt = safe(
    rawExcerpt,
    "First-dollar playbook, acquisition channels, and real revenue breakdown."
  );
  const maker = safe(rawMaker, username);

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
          backgroundImage:
            "radial-gradient(circle at 88% 12%, rgba(16,185,129,0.22) 0%, transparent 44%), radial-gradient(circle at 12% 88%, rgba(6,182,212,0.14) 0%, transparent 44%)",
          color: "#FFFFFF",
          fontFamily: hasCjk ? '"Noto Sans SC", sans-serif' : "sans-serif",
        }}
      >
        {/* Top Editorial Bar */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "8px",
                padding: "7px 16px",
                borderRadius: "999px",
                background: "rgba(52,211,153,0.14)",
                border: "1px solid rgba(52,211,153,0.45)",
                color: "#6EE7B7",
                fontSize: "15px",
                fontWeight: 800,
                letterSpacing: "1px",
              }}
            >
              <div
                style={{
                  width: "8px",
                  height: "8px",
                  borderRadius: "999px",
                  background: "#34D399",
                }}
              />
              <span>{category}</span>
            </div>
            <div
              style={{
                display: "flex",
                padding: "7px 14px",
                borderRadius: "999px",
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(255,255,255,0.1)",
                color: "#A1A1AA",
                fontSize: "14px",
                fontWeight: 700,
              }}
            >
              {preferZh
                ? `深度拆解 · ${readTime} 分钟阅读`
                : `CASE STUDY · ${readTime} MIN READ`}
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
              <span style={{ color: "#34D399" }}>.cv/stories</span>
            </div>
          </div>
        </div>

        {/* Center 2-Column Editorial + Data Bento */}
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
          {/* Left Editorial Column */}
          <div
            style={{
              flex: 1.42,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: "28px 30px",
              borderRadius: "24px",
              backgroundColor: "rgba(20, 20, 26, 0.9)",
              border: "1px solid rgba(255,255,255,0.1)",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
              <div
                style={{
                  fontSize: title.length > 34 ? "36px" : "44px",
                  fontWeight: 900,
                  lineHeight: 1.2,
                  letterSpacing: "-0.5px",
                  color: "#FFFFFF",
                  display: "flex",
                }}
              >
                {title}
              </div>
              <div
                style={{
                  fontSize: "18px",
                  lineHeight: 1.5,
                  color: "#A1A1AA",
                  display: "flex",
                }}
              >
                {excerpt.length >= 125 ? `${excerpt}...` : excerpt}
              </div>
            </div>

            {techStack.length > 0 && (
              <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "14px" }}>
                {techStack.map((t) => (
                  <div
                    key={t}
                    style={{
                      display: "flex",
                      padding: "5px 12px",
                      borderRadius: "9px",
                      backgroundColor: "rgba(255,255,255,0.05)",
                      border: "1px solid rgba(255,255,255,0.1)",
                      fontSize: "13px",
                      color: "#D4D4D8",
                    }}
                  >
                    {safe(t, t)}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Right Revenue & Products Bento Column */}
          <div
            style={{
              flex: 0.88,
              display: "flex",
              flexDirection: "column",
              gap: "14px",
            }}
          >
            {/* MRR Card */}
            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "space-between",
                padding: "22px 24px",
                borderRadius: "22px",
                backgroundColor: "#0B1914",
                border: "1px solid rgba(52,211,153,0.38)",
              }}
            >
              <div style={{ display: "flex", flexDirection: "column" }}>
                <span
                  style={{
                    fontSize: "12px",
                    fontWeight: 800,
                    letterSpacing: "0.08em",
                    color: "#34D399",
                  }}
                >
                  {preferZh ? "实测月营收" : "TRACKED MRR"}
                </span>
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
                      fontSize: "48px",
                      fontWeight: 900,
                      color: "#FFFFFF",
                      lineHeight: 1,
                    }}
                  >
                    {mrr > 0 ? formatUsd(mrr) : "LIVE"}
                  </span>
                  {mrr > 0 && (
                    <span style={{ fontSize: "17px", color: "#A1A1AA" }}>
                      /mo
                    </span>
                  )}
                </div>
                {mrr > 0 && (
                  <span
                    style={{
                      fontSize: "13px",
                      color: "#6EE7B7",
                      marginTop: "6px",
                    }}
                  >
                    {preferZh
                      ? `年化 ARR ${formatUsd(mrr * 12)}`
                      : `Est. ARR ${formatUsd(mrr * 12)}`}
                  </span>
                )}
              </div>

              {/* Sparkline bars */}
              <div
                style={{
                  display: "flex",
                  alignItems: "flex-end",
                  gap: "5px",
                  height: "68px",
                }}
              >
                {[22, 36, 48, 66, 84, 100].map((h, i) => (
                  <div
                    key={i}
                    style={{
                      width: "10px",
                      height: `${Math.round((h / 100) * 62)}px`,
                      borderRadius: "3px",
                      backgroundColor:
                        i === 5 ? "#34D399" : "rgba(52,211,153,0.32)",
                    }}
                  />
                ))}
              </div>
            </div>

            {/* Products Breakdown Card */}
            <div
              style={{
                flex: 1,
                display: "flex",
                flexDirection: "column",
                justifyContent: "flex-start",
                gap: "12px",
                padding: "20px 22px",
                borderRadius: "22px",
                backgroundColor: "rgba(20, 20, 26, 0.9)",
                border: "1px solid rgba(255,255,255,0.1)",
              }}
            >
              <span
                style={{
                  fontSize: "12px",
                  fontWeight: 800,
                  letterSpacing: "0.06em",
                  color: "#A1A1AA",
                }}
              >
                {preferZh ? "代表产品与营收" : "FLAGSHIP PRODUCTS"}
              </span>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: "9px",
                }}
              >
                {products.length > 0 ? (
                  products.map((p) => (
                    <div
                      key={p.id || p.name}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        padding: "9px 12px",
                        borderRadius: "12px",
                        backgroundColor: "rgba(255,255,255,0.04)",
                        border: "1px solid rgba(255,255,255,0.08)",
                      }}
                    >
                      <span
                        style={{
                          fontSize: "15px",
                          fontWeight: 700,
                          color: "#F4F4F5",
                        }}
                      >
                        {safe(p.name, p.name).slice(0, 18)}
                      </span>
                      <span
                        style={{
                          fontSize: "14px",
                          fontWeight: 800,
                          color: p.status === "acquired" ? "#FBBF24" : "#34D399",
                        }}
                      >
                        {p.status === "acquired"
                          ? p.exitPrice || (preferZh ? "已出售" : "EXITED")
                          : p.mrr > 0
                            ? `${formatUsd(p.mrr)}/mo`
                            : "LIVE"}
                      </span>
                    </div>
                  ))
                ) : (
                  <div style={{ fontSize: "14px", color: "#71717A" }}>
                    {preferZh
                      ? "第一笔收入 · 增长复盘"
                      : "First Dollar · Growth Playbook"}
                  </div>
                )}
              </div>
              {products.length <= 2 && firstTakeaway && (
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "4px",
                    marginTop: "auto",
                    padding: "10px 12px",
                    borderRadius: "12px",
                    backgroundColor: "rgba(16,185,129,0.08)",
                    border: "1px solid rgba(16,185,129,0.22)",
                  }}
                >
                  <span
                    style={{
                      fontSize: "11px",
                      fontWeight: 800,
                      color: "#34D399",
                      letterSpacing: "0.06em",
                    }}
                  >
                    {preferZh ? "核心启示" : "KEY TAKEAWAY"}
                  </span>
                  <span
                    style={{
                      fontSize: "13px",
                      lineHeight: 1.4,
                      color: "#D4D4D8",
                    }}
                  >
                    {safe(firstTakeaway, "")}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.1)",
            paddingTop: "18px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <div
              style={{
                width: "38px",
                height: "38px",
                borderRadius: "10px",
                background: "linear-gradient(135deg, #10B981, #06B6D4)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "17px",
                fontWeight: 900,
                color: "#09090B",
              }}
            >
              {(toAsciiFallback(maker) || username).slice(0, 2).toUpperCase()}
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <span style={{ fontSize: "19px", fontWeight: 800 }}>{maker}</span>
              <span style={{ fontSize: "15px", color: "#34D399" }}>
                indiehackers.cv/{username}
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              fontSize: "15px",
              color: "#71717A",
            }}
          >
            {preferZh
              ? "真实独立开发者案例拆解库"
              : "Real Indie Founder Playbooks"}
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
