import { NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/billing";
import { verifyUnsubscribeToken } from "@/lib/email";

function renderPage(title: string, message: string, ok: boolean) {
  return new NextResponse(
    `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>${title} · indiehackers.cv</title>
</head>
<body style="margin:0;padding:48px 16px;background:#050507;color:#f4f4f5;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;text-align:center;">
  <div style="max-width:440px;margin:0 auto;background:#0c0c10;border:1px solid rgba(255,255,255,0.1);border-radius:20px;padding:32px 24px;">
    <div style="font-size:28px;margin-bottom:12px;">${ok ? "✅" : "⚠️"}</div>
    <h1 style="margin:0 0 10px;font-size:20px;color:#ffffff;">${title}</h1>
    <p style="margin:0 0 22px;font-size:14px;line-height:1.65;color:#a1a1aa;">${message}</p>
    <a href="https://indiehackers.cv" style="display:inline-block;background:#10b981;color:#09090b;font-weight:700;font-size:13px;padding:10px 20px;border-radius:10px;text-decoration:none;">返回 indiehackers.cv →</a>
  </div>
</body>
</html>`,
    {
      status: ok ? 200 : 400,
      headers: { "Content-Type": "text/html; charset=utf-8" },
    }
  );
}

async function processUnsubscribe(email: string, token: string) {
  const normalized = email.trim().toLowerCase();
  if (!normalized || !verifyUnsubscribeToken(normalized, token)) {
    return { ok: false as const, reason: "Invalid or expired unsubscribe link." };
  }

  const admin = getServiceSupabase();
  if (admin) {
    await admin
      .from("newsletter_subscribers")
      .delete()
      .eq("email", normalized);
  }
  return { ok: true as const, email: normalized };
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get("email") || "";
  const token = searchParams.get("token") || "";
  const result = await processUnsubscribe(email, token);

  if (!result.ok) {
    return renderPage(
      "退订链接无效",
      "该退订链接无效或已过期。如需协助，请直接回复任意一封周刊邮件联系我们。",
      false
    );
  }

  return renderPage(
    "已成功退订周刊",
    `邮箱 ${result.email} 已从 indiehackers.cv 独立开发周刊移除，后续不会再收到群发邮件。`,
    true
  );
}

// RFC 8058 One-Click Unsubscribe (Gmail / Yahoo automated POST)
export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  const email = searchParams.get("email") || "";
  const token = searchParams.get("token") || "";
  const result = await processUnsubscribe(email, token);
  if (!result.ok) {
    return NextResponse.json({ error: result.reason }, { status: 400 });
  }
  return NextResponse.json({ ok: true, unsubscribed: result.email });
}
