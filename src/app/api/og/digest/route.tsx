import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";

export const runtime = "edge";

function formatUsd(n: number): string {
  if (n >= 1000) {
    const k = n / 1000;
    return `$${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `$${Math.max(0, Math.round(n)).toLocaleString("en-US")}`;
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const ratio = searchParams.get("ratio") === "3:4" ? "3:4" : "16:9";
  const isPortrait = ratio === "3:4";

  const width = isPortrait ? 900 : 1200;
  const height = isPortrait ? 1200 : 675;

  const name = (searchParams.get("name") || "Indie Maker").slice(0, 32);
  const username = (searchParams.get("username") || "maker").slice(0, 28);
  const week = (searchParams.get("week") || "2026-W50").slice(0, 16);
  const mrr = Number(searchParams.get("mrr") || "1200");
  const delta = Number(searchParams.get("delta") || "0");
  const commits = Number(searchParams.get("commits") || "18");
  const verified = searchParams.get("verified") === "true";
  const streak = Math.max(0, Number(searchParams.get("streak") || "0") || 0);
  const highlight = (
    searchParams.get("highlight") || "Shipping every week in public."
  ).slice(0, 95);
  const repos = (searchParams.get("repos") || "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 3);

  // Build 6-week redacted trend bars
  const base = Math.max(mrr, 100);
  const bars = [0.58, 0.66, 0.74, 0.82, 0.91, 1.0].map((f, idx) => ({
    label: `W${idx + 1}`,
    pct: Math.max(18, Math.round(f * 100)),
    val: Math.round(base * f),
  }));

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#06070A",
          backgroundImage:
            "radial-gradient(circle at 85% 15%, rgba(16, 185, 129, 0.24), transparent 46%), radial-gradient(circle at 12% 88%, rgba(6, 182, 212, 0.16), transparent 44%)",
          padding: isPortrait ? "56px 52px" : "48px 56px",
          color: "#F4F4F5",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Row */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <div
              style={{
                width: 14,
                height: 14,
                borderRadius: 999,
                backgroundColor: "#34D399",
              }}
            />
            <span
              style={{
                fontSize: 22,
                fontWeight: 800,
                letterSpacing: "0.08em",
                color: "#34D399",
              }}
            >
              {streak > 0
                ? `FRIDAY REPORT · ${week} · ${streak}W STREAK`
                : `FRIDAY SHIPPING REPORT · ${week}`}
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              borderRadius: 999,
              border: verified
                ? "1px solid rgba(52,211,153,0.45)"
                : "1px solid rgba(255,255,255,0.16)",
              backgroundColor: verified
                ? "rgba(16,185,129,0.14)"
                : "rgba(255,255,255,0.06)",
              padding: "8px 18px",
              fontSize: 16,
              fontWeight: 700,
              color: verified ? "#6EE7B7" : "#D4D4D8",
            }}
          >
            <span>{verified ? "✓ API VERIFIED" : "BUILD IN PUBLIC"}</span>
          </div>
        </div>

        {/* Center Metrics & Redacted Trend */}
        <div
          style={{
            display: "flex",
            flexDirection: isPortrait ? "column" : "row",
            justifyContent: "space-between",
            gap: isPortrait ? 36 : 40,
            marginTop: isPortrait ? 20 : 10,
            marginBottom: isPortrait ? 20 : 10,
          }}
        >
          {/* Left: Maker + Big Numbers */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              flex: 1,
              justifyContent: "center",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
              <span style={{ fontSize: isPortrait ? 44 : 38, fontWeight: 800 }}>
                {name}
              </span>
              <span style={{ fontSize: 22, color: "#71717A" }}>
                @{username}
              </span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                gap: 18,
                marginTop: 22,
              }}
            >
              <span
                style={{
                  fontSize: isPortrait ? 92 : 84,
                  fontWeight: 900,
                  lineHeight: 1,
                  color: "#34D399",
                  letterSpacing: "-0.04em",
                }}
              >
                {formatUsd(mrr)}
              </span>
              <span style={{ fontSize: 28, color: "#A1A1AA" }}>/mo MRR</span>
              {delta !== 0 && (
                <span
                  style={{
                    fontSize: 22,
                    fontWeight: 800,
                    color: delta > 0 ? "#6EE7B7" : "#FDA4AF",
                    backgroundColor:
                      delta > 0
                        ? "rgba(16,185,129,0.16)"
                        : "rgba(244,63,94,0.16)",
                    padding: "6px 14px",
                    borderRadius: 999,
                  }}
                >
                  {delta > 0 ? `+${formatUsd(delta)}` : `-${formatUsd(Math.abs(delta))}`}
                </span>
              )}
            </div>

            <div
              style={{
                display: "flex",
                gap: 16,
                marginTop: 24,
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  backgroundColor: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 20,
                  padding: "16px 22px",
                  minWidth: 180,
                }}
              >
                <span style={{ fontSize: 15, color: "#A1A1AA" }}>
                  7D GITHUB COMMITS
                </span>
                <span
                  style={{
                    fontSize: 36,
                    fontWeight: 800,
                    color: "#FFFFFF",
                    marginTop: 4,
                  }}
                >
                  {commits}
                </span>
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  backgroundColor: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  borderRadius: 20,
                  padding: "16px 22px",
                  minWidth: 180,
                }}
              >
                <span style={{ fontSize: 15, color: "#A1A1AA" }}>
                  EST. ARR
                </span>
                <span
                  style={{
                    fontSize: 36,
                    fontWeight: 800,
                    color: "#38BDF8",
                    marginTop: 4,
                  }}
                >
                  {formatUsd(mrr * 12)}
                </span>
              </div>
            </div>

            <div
              style={{
                display: "flex",
                marginTop: 24,
                fontSize: isPortrait ? 26 : 22,
                color: "#E4E4E7",
                lineHeight: 1.4,
              }}
            >
              “{highlight}”
            </div>
          </div>

          {/* Right / Bottom: Redacted 6-Week Bar Chart */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              width: isPortrait ? "100%" : 380,
              backgroundColor: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.1)",
              borderRadius: 28,
              padding: "26px 28px",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span
                style={{
                  fontSize: 15,
                  fontWeight: 700,
                  color: "#A1A1AA",
                  letterSpacing: "0.08em",
                }}
              >
                REDACTED REVENUE TREND
              </span>
              <span style={{ fontSize: 14, color: "#34D399" }}>LIVE</span>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "flex-end",
                justifyContent: "space-between",
                height: isPortrait ? 210 : 190,
                gap: 14,
                marginTop: 24,
              }}
            >
              {bars.map((b, i) => (
                <div
                  key={b.label}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    flex: 1,
                    height: "100%",
                    justifyContent: "flex-end",
                    gap: 8,
                  }}
                >
                  <div
                    style={{
                      width: "100%",
                      height: `${b.pct}%`,
                      borderRadius: 10,
                      backgroundColor:
                        i === bars.length - 1
                          ? "#34D399"
                          : "rgba(52,211,153,0.32)",
                    }}
                  />
                  <span style={{ fontSize: 13, color: "#71717A" }}>
                    {b.label}
                  </span>
                </div>
              ))}
            </div>

            {repos.length > 0 && (
              <div
                style={{
                  display: "flex",
                  flexWrap: "wrap",
                  gap: 8,
                  marginTop: 20,
                  borderTop: "1px solid rgba(255,255,255,0.08)",
                  paddingTop: 16,
                }}
              >
                {repos.map((r) => (
                  <span
                    key={r}
                    style={{
                      fontSize: 14,
                      color: "#D4D4D8",
                      backgroundColor: "rgba(255,255,255,0.06)",
                      padding: "4px 12px",
                      borderRadius: 999,
                    }}
                  >
                    ⚡ {r}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Footer Watermark */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.1)",
            paddingTop: 22,
          }}
        >
          <span style={{ fontSize: 22, fontWeight: 700, color: "#34D399" }}>
            indiehackers.cv/{username}
          </span>
          <span style={{ fontSize: 18, color: "#A1A1AA" }}>
            Verified by indiehackers.cv
          </span>
        </div>
      </div>
    ),
    { width, height }
  );
}
