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
  const product = (searchParams.get("product") || "Micro-SaaS").slice(0, 36);
  const username = (searchParams.get("username") || "maker").slice(0, 28);
  const slug = (searchParams.get("slug") || "product").slice(0, 36);
  const asking = (searchParams.get("asking") || "$35k").slice(0, 28);
  const mrr = Number(searchParams.get("mrr") || "1200");
  const margin = Number(searchParams.get("margin") || "88");
  const multiple = searchParams.get("multiple") || "3.0x ARR";
  const verified = searchParams.get("verified") === "true";

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#07070A",
          backgroundImage:
            "radial-gradient(circle at 85% 18%, rgba(245, 158, 11, 0.25), transparent 48%), radial-gradient(circle at 12% 85%, rgba(16, 185, 129, 0.18), transparent 45%)",
          padding: "50px 58px",
          color: "#F4F4F5",
          fontFamily: "sans-serif",
        }}
      >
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
              gap: 10,
              borderRadius: 999,
              border: "1px solid rgba(245,158,11,0.5)",
              backgroundColor: "rgba(245,158,11,0.14)",
              padding: "8px 20px",
              fontSize: 18,
              fontWeight: 800,
              color: "#FCD34D",
              letterSpacing: "0.08em",
            }}
          >
            <span>MICRO-SAAS FOR SALE · DATA ROOM</span>
          </div>

          <div
            style={{
              display: "flex",
              borderRadius: 999,
              border: verified
                ? "1px solid rgba(52,211,153,0.45)"
                : "1px solid rgba(255,255,255,0.18)",
              backgroundColor: verified
                ? "rgba(16,185,129,0.14)"
                : "rgba(255,255,255,0.06)",
              padding: "8px 18px",
              fontSize: 16,
              fontWeight: 700,
              color: verified ? "#6EE7B7" : "#D4D4D8",
            }}
          >
            <span>{verified ? "✓ API VERIFIED REVENUE" : "FOUNDER LISTED"}</span>
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
          <span
            style={{
              fontSize: 64,
              fontWeight: 900,
              letterSpacing: "-0.03em",
              color: "#FFFFFF",
              lineHeight: 1.05,
            }}
          >
            {product}
          </span>
          <span style={{ fontSize: 24, color: "#A1A1AA" }}>
            Asking Price:{" "}
            <strong style={{ color: "#FCD34D", marginLeft: 8 }}>{asking}</strong>
            <span style={{ marginLeft: 18, color: "#71717A" }}>
              ({multiple})
            </span>
          </span>
        </div>

        <div style={{ display: "flex", gap: 20 }}>
          {[
            { label: "MONTHLY REVENUE", value: `${formatUsd(mrr)}/mo`, color: "#34D399" },
            { label: "ANNUAL RUN RATE", value: formatUsd(mrr * 12), color: "#38BDF8" },
            { label: "PROFIT MARGIN", value: `${margin}%`, color: "#FCD34D" },
            { label: "DIRECT DEAL", value: "0% Commission", color: "#FFFFFF" },
          ].map((stat) => (
            <div
              key={stat.label}
              style={{
                display: "flex",
                flexDirection: "column",
                flex: 1,
                borderRadius: 22,
                border: "1px solid rgba(255,255,255,0.1)",
                backgroundColor: "rgba(255,255,255,0.04)",
                padding: "20px 22px",
              }}
            >
              <span style={{ fontSize: 13, color: "#A1A1AA", fontWeight: 700 }}>
                {stat.label}
              </span>
              <span
                style={{
                  fontSize: 32,
                  fontWeight: 900,
                  color: stat.color,
                  marginTop: 8,
                }}
              >
                {stat.value}
              </span>
            </div>
          ))}
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.1)",
            paddingTop: 22,
          }}
        >
          <span style={{ fontSize: 22, fontWeight: 700, color: "#FCD34D" }}>
            indiehackers.cv/{username}/{slug}/sale
          </span>
          <span style={{ fontSize: 18, color: "#A1A1AA" }}>
            Verified Deal Room · indiehackers.cv
          </span>
        </div>
      </div>
    ),
    { width: 1200, height: 630 }
  );
}
