const DEFAULT_FROM = "indiehackers.cv <hello@mail.rove.talljack.me>";
const DEFAULT_REPLY_TO = "support@indiehackers.cv";

interface SendEmailParams {
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
}

export async function sendResendEmail(
  params: SendEmailParams
): Promise<{ sent: boolean; id?: string; reason?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { sent: false, reason: "missing_resend_api_key" };
  }

  const from = process.env.RESEND_FROM?.trim() || DEFAULT_FROM;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: Array.isArray(params.to) ? params.to : [params.to],
        reply_to: params.replyTo || DEFAULT_REPLY_TO,
        subject: params.subject,
        html: params.html,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return { sent: false, reason: `resend_${res.status}:${errText.slice(0, 120)}` };
    }

    const data = (await res.json()) as { id?: string };
    return { sent: true, id: data.id };
  } catch (err) {
    return {
      sent: false,
      reason: err instanceof Error ? err.message : "network_error",
    };
  }
}

export async function sendNewsletterWelcomeEmail(
  email: string,
  locale: "en" | "zh" = "zh"
) {
  const isZh = locale === "zh";
  const subject = isZh
    ? "欢迎加入 indiehackers.cv 周刊 · 精选 3 篇高盈利独立项目拆解"
    : "Welcome to indiehackers.cv · 3 Top Profitable Indie Teardowns";

  const html = isZh
    ? `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#18181b;line-height:1.65;">
        <h2 style="margin:0 0 12px;color:#059669;">欢迎订阅 indiehackers.cv 独立开发周刊 🚀</h2>
        <p>每周二我们会把 2 个真实赚钱的独立产品与创始人冷启动打法整理好发到你的邮箱，0 废话纯干货。</p>
        <p><strong>先送你 3 篇最受欢迎的公开样篇拆解：</strong></p>
        <ul style="padding-left:18px;">
          <li><a href="https://indiehackers.cv/stories/nevo-david-postiz-open-source-ai-agent-mrr" style="color:#059669;">开源 AI 社媒工具 Postiz 如何靠 GitHub 与内容营销做到稳定高 MRR</a></li>
          <li><a href="https://indiehackers.cv/stories/yasser-elsaid-chatbase-student-to-4m-arr" style="color:#059669;">大学生单人做 Chatbase 冲到 $4M+ ARR 的冷启动路径</a></li>
          <li><a href="https://indiehackers.cv/stories/plausible-open-source-david-vs-goliath" style="color:#059669;">Plausible 如何正面挑战 Google Analytics 做到百万美金开源 SaaS</a></li>
        </ul>
        <p style="margin-top:20px;">
          <a href="https://indiehackers.cv/#directory" style="display:inline-block;background:#10b981;color:#09090b;font-weight:700;padding:10px 18px;border-radius:10px;text-decoration:none;">逛一逛 50+ 赚钱独立项目库 →</a>
        </p>
        <p style="margin-top:24px;font-size:12px;color:#71717a;">如果你也在做独立产品，欢迎直接回复这封邮件或去 <a href="https://indiehackers.cv/submit">投稿上榜</a>。</p>
      </div>
    `
    : `
      <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#18181b;line-height:1.65;">
        <h2 style="margin:0 0 12px;color:#059669;">Welcome to indiehackers.cv 🚀</h2>
        <p>Every Tuesday, we send 2 real profitable indie project breakdowns with exact MRR, acquisition channels, and actionable takeaways.</p>
        <p><strong>Start with our 3 most-read free sample teardowns:</strong></p>
        <ul style="padding-left:18px;">
          <li><a href="https://indiehackers.cv/stories/nevo-david-postiz-open-source-ai-agent-mrr" style="color:#059669;">How Postiz grew an open-source AI tool to strong recurring MRR</a></li>
          <li><a href="https://indiehackers.cv/stories/yasser-elsaid-chatbase-student-to-4m-arr" style="color:#059669;">From dorm-room demo to $4M+ ARR: Chatbase teardown</a></li>
          <li><a href="https://indiehackers.cv/stories/plausible-open-source-david-vs-goliath" style="color:#059669;">Plausible Analytics: Bootstrapping an open-source challenger</a></li>
        </ul>
        <p style="margin-top:20px;">
          <a href="https://indiehackers.cv/#directory" style="display:inline-block;background:#10b981;color:#09090b;font-weight:700;padding:10px 18px;border-radius:10px;text-decoration:none;">Explore 50+ Profitable Indie Projects →</a>
        </p>
      </div>
    `;

  return sendResendEmail({ to: email, subject, html });
}

export async function sendPaymentReceiptEmail(params: {
  email: string;
  skuName: string;
  amountUsd: string;
  dashboardUrl?: string;
}) {
  const subject = `Payment Confirmed: ${params.skuName} ($${params.amountUsd}) · indiehackers.cv`;
  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#18181b;line-height:1.65;">
      <h2 style="margin:0 0 12px;color:#059669;">Thank you for upgrading on indiehackers.cv! 🎉</h2>
      <p>Your payment has been confirmed and your access is now active.</p>
      <div style="background:#f4f4f5;border-radius:12px;padding:14px 16px;margin:16px 0;font-size:14px;">
        <div><strong>Item:</strong> ${params.skuName}</div>
        <div><strong>Amount:</strong> $${params.amountUsd} USD</div>
      </div>
      <p>
        <a href="${params.dashboardUrl || "https://indiehackers.cv/dashboard"}" style="display:inline-block;background:#10b981;color:#09090b;font-weight:700;padding:10px 18px;border-radius:10px;text-decoration:none;">Open Maker Studio →</a>
      </p>
      <p style="margin-top:20px;font-size:12px;color:#71717a;">Need help or want a refund within 7 days? Just reply to this email anytime.</p>
    </div>
  `;
  return sendResendEmail({ to: params.email, subject, html });
}

export async function sendMakerInquiryAlertEmail(params: {
  makerEmail: string;
  makerUsername: string;
  senderName: string;
  senderEmail: string;
  intent: string;
  budget?: string | null;
  productName?: string | null;
  ndaAccepted?: boolean;
  message: string;
}) {
  const subject = `[indiehackers.cv] New ${params.intent.toUpperCase()} inquiry from ${params.senderName}`;
  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#18181b;line-height:1.65;">
      <h2 style="margin:0 0 12px;color:#059669;">You received a new business inquiry! 📩</h2>
      <div style="background:#f4f4f5;border-radius:12px;padding:14px 16px;margin:14px 0;font-size:13px;">
        <div><strong>From:</strong> ${params.senderName} (${params.senderEmail})</div>
        <div><strong>Intent:</strong> ${params.intent.toUpperCase()}${params.ndaAccepted ? " · ✅ NDA Signed" : ""}</div>
        ${params.productName ? `<div><strong>Product:</strong> ${params.productName}</div>` : ""}
        ${params.budget ? `<div><strong>Budget:</strong> ${params.budget}</div>` : ""}
      </div>
      <p style="white-space:pre-wrap;background:#fafafa;border-left:3px solid #10b981;padding:12px 14px;font-size:14px;">${params.message.replace(/</g, "&lt;")}</p>
      <p style="margin-top:18px;">
        <a href="https://indiehackers.cv/dashboard" style="display:inline-block;background:#10b981;color:#09090b;font-weight:700;padding:10px 18px;border-radius:10px;text-decoration:none;">View in Studio Inbox →</a>
      </p>
    </div>
  `;
  return sendResendEmail({
    to: params.makerEmail,
    replyTo: params.senderEmail,
    subject,
    html,
  });
}
