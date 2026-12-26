import { NextRequest, NextResponse } from "next/server";
import { getMakerByUsername } from "@/lib/profiles";
import { formatMrr } from "@/lib/utils";

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ username: string }> }
) {
  const { username } = await context.params;
  const maker = await getMakerByUsername(username);
  const isPrivate = Boolean(maker?.privateMode);

  const showMrr =
    !isPrivate && !maker?.shipModeEnabled && Number(maker?.totalMrr ?? 0) > 0;
  const mrr = showMrr ? Number(maker?.totalMrr ?? 0) : 0;
  const productCount = isPrivate
    ? 0
    : (maker?.products ?? []).filter(
        (p) => !p.hidden && p.status !== "graveyard"
      ).length;
  const isVerified = Boolean(
    showMrr && maker && maker.revenueSource !== "public_reported"
  );

  const label = `indiehackers.cv/${username}`;
  const value = isPrivate
    ? "Private Profile"
    : mrr > 0
      ? isVerified
        ? `✓ ${formatMrr(mrr)}/mo Verified`
        : `${formatMrr(mrr)}/mo Self-Reported`
      : productCount > 0
        ? `${productCount} Shipped`
        : "Building in Public";

  const leftWidth = Math.max(138, label.length * 7.1 + 28);
  const rightWidth = Math.max(122, value.length * 7.2 + 24);
  const totalWidth = Math.round(leftWidth + rightWidth);

  const accentBg = isVerified ? "#10B981" : "#71717A";
  const accentText = isVerified ? "#34D399" : "#D4D4D8";
  const dotColor = isVerified ? "#10B981" : "#A1A1AA";

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${totalWidth}" height="28" viewBox="0 0 ${totalWidth} 28" role="img" aria-label="${escapeXml(label)}: ${escapeXml(value)}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#111318"/>
      <stop offset="100%" stop-color="#090A0D"/>
    </linearGradient>
  </defs>
  <rect width="${totalWidth}" height="28" rx="7" fill="url(#bg)" stroke="${isVerified ? "#065F46" : "#27272A"}" stroke-width="1"/>
  <rect x="${leftWidth}" y="1" width="${rightWidth - 1}" height="26" rx="6" fill="${accentBg}" fill-opacity="0.16"/>
  <circle cx="13" cy="14" r="3.5" fill="${dotColor}"/>
  <text x="23" y="18" fill="#E4E4E7" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="600">${escapeXml(label)}</text>
  <text x="${leftWidth + rightWidth / 2}" y="18" text-anchor="middle" fill="${accentText}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="700">${escapeXml(value)}</text>
</svg>`;

  return new NextResponse(svg, {
    status: 200,
    headers: {
      "Content-Type": "image/svg+xml; charset=utf-8",
      "Cache-Control": isPrivate
        ? "private, no-store"
        : "public, max-age=300, s-maxage=300",
    },
  });
}
