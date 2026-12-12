import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import { getCuratedMaker } from "@/data/curated-makers";
import { formatMrr } from "@/lib/utils";

export const runtime = "edge";

function toAsciiLabel(input: string): string {
  return input.replace(/[^\x20-\x7E]/g, "").trim();
}

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const searchParams = req.nextUrl.searchParams;
  const curated = getCuratedMaker(username);

  const name = toAsciiLabel(
    searchParams.get("name") || curated?.name || username
  ) || username;
  const rawTagline =
    searchParams.get("tagline") ||
    curated?.tagline.en ||
    "Independent software maker building in public.";
  const tagline =
    toAsciiLabel(rawTagline) || "Independent software maker building in public.";
  const mrr = Number(searchParams.get("mrr") ?? curated?.totalMrr ?? 0);
  const commits = Number(
    searchParams.get("commits") ??
      curated?.githubStats.contributionsLastYear ??
      0
  );
  const productsParam = searchParams.get("products");
  const productNames = (
    productsParam
      ? productsParam.split(",").filter(Boolean).slice(0, 4)
      : (curated?.products ?? []).slice(0, 4).map((p) => p.name)
  )
    .map(toAsciiLabel)
    .filter(Boolean);

  const verified =
    searchParams.get("verified") === "true" ||
    (curated ? curated.revenueSource !== "public_reported" : false);
  const initials =
    curated?.avatarInitials ||
    name
      .split(" ")
      .map((s) => s[0])
      .join("")
      .toUpperCase()
      .slice(0, 2) ||
    "IH";

  const truncatedTagline =
    tagline.length > 110 ? `${tagline.slice(0, 107)}...` : tagline;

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
          fontFamily: "sans-serif",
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
                    fontWeight: 800,
                    lineHeight: 1.1,
                  }}
                >
                  {name}
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: "20px",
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
                marginTop: "22px",
              }}
            >
              {truncatedTagline}
            </div>
          </div>

          {/* Revenue + GitHub Box */}
          <div
            style={{
              flex: 0.95,
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: "32px",
              borderRadius: "24px",
              backgroundColor: "#141418",
              border: "1px solid rgba(16,185,129,0.28)",
            }}
          >
            <div style={{ display: "flex", flexDirection: "column" }}>
              <div
                style={{
                  display: "flex",
                  fontSize: "16px",
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  color: "#A1A1AA",
                }}
              >
                {mrr > 0 || verified ? "Monthly Revenue (MRR)" : "Shipped Portfolio"}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: "64px",
                  fontWeight: 800,
                  color: "#34D399",
                  marginTop: "6px",
                  lineHeight: 1,
                }}
              >
                {mrr > 0 || verified ? formatMrr(mrr) : `${productNames.length} Live`}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: "18px",
                  color: "#71717A",
                  marginTop: "10px",
                }}
              >
                {mrr > 0 || verified
                  ? `${formatMrr(mrr * 12)} / yr run rate`
                  : `${commits.toLocaleString()} GitHub commits / yr`}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                borderTop: "1px solid rgba(255,255,255,0.08)",
                paddingTop: "18px",
                marginTop: "20px",
                fontSize: "18px",
                color: "#D4D4D8",
              }}
            >
              <span>{`Shipped: ${productNames.length}`}</span>
              <span>{`Commits: ${commits}/yr`}</span>
            </div>
          </div>
        </div>

        {/* Bottom Products Pills */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <div style={{ display: "flex", gap: "12px", flexWrap: "wrap" }}>
            {productNames.map((prod) => (
              <div
                key={prod}
                style={{
                  display: "flex",
                  padding: "10px 18px",
                  borderRadius: "12px",
                  backgroundColor: "rgba(255,255,255,0.06)",
                  border: "1px solid rgba(255,255,255,0.1)",
                  fontSize: "18px",
                  color: "#F4F4F5",
                  fontWeight: 600,
                }}
              >
                {prod}
              </div>
            ))}
          </div>
          <div style={{ display: "flex", fontSize: "18px", color: "#71717A" }}>
            Claim yours free at indiehackers.cv
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
    }
  );
}
