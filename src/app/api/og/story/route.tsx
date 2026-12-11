import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";

export const runtime = "edge";

function formatUsd(mrr: number): string {
  if (mrr >= 1_000_000) return `$${(mrr / 1_000_000).toFixed(1)}M`;
  if (mrr >= 1_000) return `$${(mrr / 1_000).toFixed(mrr % 1000 === 0 ? 0 : 1)}k`;
  return `$${mrr}`;
}

export async function GET(request: NextRequest) {
  const sp = request.nextUrl.searchParams;
  const title = (
    sp.get("title") || "How Solo Founders Scale Micro-SaaS to $10k+/mo"
  ).slice(0, 110);
  const maker = (sp.get("maker") || "Indie Founder").slice(0, 40);
  const username = (sp.get("username") || "maker").slice(0, 32);
  const category = (sp.get("category") || "FOUNDER PLAYBOOK")
    .replace(/_/g, " ")
    .toUpperCase()
    .slice(0, 28);
  const mrr = Math.max(0, Number(sp.get("mrr") || 0));

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 68px",
          background:
            "linear-gradient(135deg, #050507 0%, #091813 52%, #070C16 100%)",
          color: "#FFFFFF",
          fontFamily: "sans-serif",
        }}
      >
        {/* Top Row: Category + MRR */}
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
              gap: "10px",
              padding: "10px 20px",
              borderRadius: "999px",
              background: "rgba(52,211,153,0.14)",
              border: "1.5px solid rgba(52,211,153,0.45)",
              color: "#6EE7B7",
              fontSize: "19px",
              fontWeight: 800,
              letterSpacing: "1.5px",
            }}
          >
            <span>★</span>
            <span>{category}</span>
          </div>

          {mrr > 0 && (
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                gap: "8px",
                padding: "10px 22px",
                borderRadius: "16px",
                background: "rgba(255,255,255,0.05)",
                border: "1px solid rgba(52,211,153,0.35)",
              }}
            >
              <span
                style={{
                  fontSize: "34px",
                  fontWeight: 900,
                  color: "#34D399",
                }}
              >
                {formatUsd(mrr)}
              </span>
              <span style={{ fontSize: "18px", color: "#A1A1AA" }}>
                /mo MRR
              </span>
            </div>
          )}
        </div>

        {/* Headline */}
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
              fontSize: title.length > 65 ? "46px" : "56px",
              fontWeight: 900,
              lineHeight: 1.15,
              letterSpacing: "-1.5px",
              color: "#FFFFFF",
              display: "flex",
            }}
          >
            {title}
          </div>
          <div
            style={{
              fontSize: "24px",
              color: "#A1A1AA",
              display: "flex",
            }}
          >
            First Dollar · Growth Playbook · Tech Stack · Revenue Breakdown
          </div>
        </div>

        {/* Footer */}
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.12)",
            paddingTop: "24px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div
              style={{
                width: "44px",
                height: "44px",
                borderRadius: "12px",
                background: "linear-gradient(135deg, #10B981, #06B6D4)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: "20px",
                fontWeight: 900,
                color: "#09090B",
              }}
            >
              {maker.slice(0, 2).toUpperCase()}
            </div>
            <div style={{ display: "flex", flexDirection: "column" }}>
              <span style={{ fontSize: "22px", fontWeight: 800 }}>
                {maker}
              </span>
              <span style={{ fontSize: "17px", color: "#34D399" }}>
                indiehackers.cv/{username}
              </span>
            </div>
          </div>

          <div
            style={{
              display: "flex",
              fontSize: "22px",
              fontWeight: 800,
              color: "#E4E4E7",
            }}
          >
            <span>indiehackers</span>
            <span style={{ color: "#34D399" }}>.cv/stories</span>
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
