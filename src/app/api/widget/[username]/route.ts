import { NextResponse } from "next/server";
import { getMakerByUsername } from "@/lib/profiles";
import { formatMrr } from "@/lib/utils";

export async function GET(
  request: Request,
  context: { params: Promise<{ username: string }> }
) {
  const { username: rawParam } = await context.params;
  const cleanUsername = decodeURIComponent(rawParam)
    .replace(/\.js$/i, "")
    .toLowerCase();

  const url = new URL(request.url);
  const theme = url.searchParams.get("theme") === "light" ? "light" : "dark";
  const position =
    url.searchParams.get("position") === "bottom-left"
      ? "bottom-left"
      : "bottom-right";

  const maker = await getMakerByUsername(cleanUsername);

  const name =
    url.searchParams.get("name")?.slice(0, 40) ||
    maker?.name ||
    `@${cleanUsername}`;
  const mrrNum = url.searchParams.has("mrr")
    ? Math.max(0, Number(url.searchParams.get("mrr")) || 0)
    : maker?.totalMrr ?? 0;
  const productCount = url.searchParams.has("products")
    ? Math.max(0, Number(url.searchParams.get("products")) || 0)
    : maker?.products.length ?? 0;
  const verified =
    url.searchParams.get("verified") === "true" ||
    (maker ? maker.revenueSource !== "public_reported" : false);

  const siteUrl = (
    process.env.NEXT_PUBLIC_SITE_URL || "https://indiehackers.cv"
  ).replace(/\/$/, "");
  const profileUrl = `${siteUrl}/${encodeURIComponent(cleanUsername)}?ref=widget`;

  const mrrLabel = mrrNum > 0 ? `${formatMrr(mrrNum)}/mo` : null;
  const productsLabel =
    productCount > 0 ? `${productCount} shipped` : "Indie Builder";

  const config = {
    name,
    username: cleanUsername,
    mrrLabel,
    productsLabel,
    verified,
    profileUrl,
    theme,
    position,
  };

  const script = `(() => {
  if (window.__IHCV_WIDGET_LOADED__) return;
  window.__IHCV_WIDGET_LOADED__ = true;
  const cfg = ${JSON.stringify(config)};
  const host = document.createElement("div");
  host.id = "ihcv-live-proof-widget";
  host.style.cssText = "position:fixed;z-index:2147483000;bottom:16px;" + (cfg.position === "bottom-left" ? "left:16px;" : "right:16px;");
  const shadow = host.attachShadow({ mode: "open" });
  const isDark = cfg.theme === "dark";
  const style = document.createElement("style");
  style.textContent = \`
    .wrap {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      padding: 8px 12px;
      border-radius: 9999px;
      font-family: ui-sans-serif, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-size: 12px;
      line-height: 1;
      text-decoration: none;
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      transition: transform 0.16s ease, box-shadow 0.16s ease, border-color 0.16s ease;
      border: 1px solid \${isDark ? "rgba(255,255,255,0.12)" : "rgba(24,24,27,0.12)"};
      background: \${isDark ? "rgba(11,11,15,0.92)" : "rgba(255,255,255,0.95)"};
      color: \${isDark ? "#f4f4f5" : "#09090b"};
      box-shadow: \${isDark ? "0 10px 30px rgba(0,0,0,0.45)" : "0 10px 28px rgba(0,0,0,0.10)"};
    }
    .wrap:hover {
      transform: translateY(-2px);
      border-color: rgba(16,185,129,0.55);
    }
    .dot {
      width: 8px;
      height: 8px;
      border-radius: 9999px;
      background: #10b981;
      box-shadow: 0 0 8px rgba(16,185,129,0.75);
      flex-shrink: 0;
    }
    .link {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      color: inherit;
      text-decoration: none;
    }
    .name { font-weight: 700; }
    .sep { opacity: 0.35; }
    .mrr {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-weight: 700;
      color: \${isDark ? "#34d399" : "#059669"};
    }
    .meta {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 11px;
      opacity: 0.7;
    }
    .brand {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      font-size: 10px;
      padding: 3px 6px;
      border-radius: 9999px;
      background: \${isDark ? "rgba(16,185,129,0.14)" : "rgba(16,185,129,0.12)"};
      color: \${isDark ? "#6ee7b7" : "#047857"};
      font-weight: 700;
    }
    .close {
      border: 0;
      background: transparent;
      color: inherit;
      opacity: 0.4;
      cursor: pointer;
      padding: 0 2px;
      font-size: 14px;
      line-height: 1;
    }
    .close:hover { opacity: 0.9; }
  \`;
  const wrap = document.createElement("div");
  wrap.className = "wrap";
  const a = document.createElement("a");
  a.className = "link";
  a.href = cfg.profileUrl;
  a.target = "_blank";
  a.rel = "noopener noreferrer";

  const dot = document.createElement("span");
  dot.className = "dot";
  a.appendChild(dot);

  const built = document.createElement("span");
  built.textContent = "Built by ";
  const nameEl = document.createElement("span");
  nameEl.className = "name";
  nameEl.textContent = cfg.name;
  built.appendChild(nameEl);
  a.appendChild(built);

  if (cfg.mrrLabel) {
    const sep1 = document.createElement("span");
    sep1.className = "sep";
    sep1.textContent = "·";
    a.appendChild(sep1);
    const mrrEl = document.createElement("span");
    mrrEl.className = "mrr";
    mrrEl.textContent = cfg.mrrLabel;
    a.appendChild(mrrEl);
  }

  const sep2 = document.createElement("span");
  sep2.className = "sep";
  sep2.textContent = "·";
  a.appendChild(sep2);

  const metaEl = document.createElement("span");
  metaEl.className = "meta";
  metaEl.textContent = cfg.productsLabel;
  a.appendChild(metaEl);

  const brandEl = document.createElement("span");
  brandEl.className = "brand";
  brandEl.textContent = "indiehackers.cv";
  a.appendChild(brandEl);

  const closeBtn = document.createElement("button");
  closeBtn.className = "close";
  closeBtn.type = "button";
  closeBtn.setAttribute("aria-label", "Close indiehackers.cv badge");
  closeBtn.textContent = "×";
  closeBtn.onclick = () => host.remove();

  wrap.appendChild(a);
  wrap.appendChild(closeBtn);
  shadow.appendChild(style);
  shadow.appendChild(wrap);
  const mount = () => document.body && document.body.appendChild(host);
  if (document.body) mount();
  else document.addEventListener("DOMContentLoaded", mount, { once: true });
})();`;

  return new NextResponse(script, {
    status: 200,
    headers: {
      "Content-Type": "application/javascript; charset=utf-8",
      "Cache-Control": "public, max-age=300, s-maxage=300",
      "Access-Control-Allow-Origin": "*",
    },
  });
}
