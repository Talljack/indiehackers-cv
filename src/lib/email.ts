const DEFAULT_FROM = "indiehackers.cv <hello@indiehackers.cv>";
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

export async function sendSubmissionAlertEmail(params: {
  adminEmails: string[];
  makerName: string;
  username: string;
  website?: string | null;
  mrrEstimate?: string | null;
  storyPitch: string;
  submittedBy?: string | null;
}) {
  if (!params.adminEmails.length) return { sent: false, reason: "no_admins" };
  const subject = `[新投稿] ${params.makerName} (@${params.username}) · indiehackers.cv`;
  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#18181b;line-height:1.65;">
      <h2 style="margin:0 0 12px;color:#059669;">收到一条新的社区项目投稿 📥</h2>
      <div style="background:#f4f4f5;border-radius:12px;padding:14px 16px;margin:14px 0;font-size:13px;">
        <div><strong>创始人：</strong>${params.makerName} (@${params.username})</div>
        ${params.website ? `<div><strong>官网：</strong><a href="${params.website}">${params.website}</a></div>` : ""}
        ${params.mrrEstimate ? `<div><strong>预估 MRR：</strong>${params.mrrEstimate}</div>` : ""}
        ${params.submittedBy ? `<div><strong>投稿人：</strong>${params.submittedBy}</div>` : ""}
      </div>
      <p style="white-space:pre-wrap;background:#fafafa;border-left:3px solid #10b981;padding:12px 14px;font-size:14px;">${params.storyPitch.replace(/</g, "&lt;")}</p>
      <p style="margin-top:18px;">
        <a href="https://indiehackers.cv/dashboard" style="display:inline-block;background:#10b981;color:#09090b;font-weight:700;padding:10px 18px;border-radius:10px;text-decoration:none;">去后台一键导入 AI 拆解 →</a>
      </p>
    </div>
  `;
  return sendResendEmail({
    to: params.adminEmails,
    replyTo:
      params.submittedBy && params.submittedBy.includes("@")
        ? params.submittedBy
        : undefined,
    subject,
    html,
  });
}

export async function sendSubmissionReceiptEmail(params: {
  email: string;
  makerName: string;
  username: string;
}) {
  const subject = `已收到你的投稿：${params.makerName} · indiehackers.cv`;
  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#18181b;line-height:1.65;">
      <h2 style="margin:0 0 12px;color:#059669;">感谢向 indiehackers.cv 投稿！🎉</h2>
      <p>我们已收到你提交的独立项目 / 创始人故事（<strong>${params.makerName}</strong> · <code>@${params.username}</code>）。</p>
      <p>编辑团队通常会在 48 小时内审核并整理为中英双语项目拆解上线至首页项目库与故事专栏。在此之前，你也可以先免费认领自己的 Proof-of-Work 主页：</p>
      <p style="margin-top:18px;">
        <a href="https://indiehackers.cv/dashboard" style="display:inline-block;background:#10b981;color:#09090b;font-weight:700;padding:10px 18px;border-radius:10px;text-decoration:none;">立即创建我的 Maker CV →</a>
      </p>
    </div>
  `;
  return sendResendEmail({ to: params.email, subject, html });
}

export async function sendFridayDigestEmail(params: {
  email: string;
  name: string;
  username: string;
  weekLabel: string;
  mrrCurrent: number;
  commitsCount: number;
  postX: string;
  postJike: string;
  posterLandscapeUrl: string;
  posterPortraitUrl: string;
}) {
  const subject = `Your Friday Build-in-Public Pack (${params.weekLabel}) · indiehackers.cv`;
  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:580px;margin:0 auto;padding:24px;color:#18181b;line-height:1.65;">
      <h2 style="margin:0 0 10px;color:#059669;">周五交作业时间到 🚀 (${params.weekLabel})</h2>
      <p>Hi ${params.name}，本周你的自动汇总战报已就绪：<strong>$${params.mrrCurrent.toLocaleString()}/mo MRR · ${params.commitsCount} commits</strong>。</p>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0;">
        <tr>
          <td style="padding:0 14px 10px 0;">
            <a href="${params.posterLandscapeUrl}" style="display:inline-block;background:#10b981;color:#09090b;font-weight:700;padding:10px 18px;border-radius:10px;text-decoration:none;white-space:nowrap;">下载 16:9 横版海报 (X)</a>
          </td>
          <td style="padding:0 0 10px 0;">
            <a href="${params.posterPortraitUrl}" style="display:inline-block;background:#18181b;color:#ffffff;font-weight:700;padding:10px 18px;border-radius:10px;text-decoration:none;white-space:nowrap;">下载 3:4 竖版海报 (即刻/小红书)</a>
          </td>
        </tr>
      </table>
      <div style="background:#f4f4f5;border-radius:12px;padding:14px 16px;margin:14px 0;">
        <div style="font-size:11px;font-weight:700;color:#059669;margin-bottom:6px;">X / TWITTER DRAFT</div>
        <div style="white-space:pre-wrap;font-size:13px;">${params.postX.replace(/</g, "&lt;")}</div>
      </div>
      <div style="background:#f4f4f5;border-radius:12px;padding:14px 16px;margin:14px 0;">
        <div style="font-size:11px;font-weight:700;color:#059669;margin-bottom:6px;">即刻 / 小红书草稿</div>
        <div style="white-space:pre-wrap;font-size:13px;">${params.postJike.replace(/</g, "&lt;")}</div>
      </div>
      <p style="font-size:12px;color:#71717a;">完整履历：https://indiehackers.cv/${params.username}</p>
    </div>
  `;
  return sendResendEmail({ to: params.email, subject, html });
}

export async function sendNewsletterBroadcastEmail(params: {
  to: string;
  subject: string;
  headline: string;
  bodyMarkdown: string;
  ctaLabel?: string;
  ctaUrl?: string;
}) {
  const safeBody = params.bodyMarkdown
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/\n/g, "<br/>");
  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:580px;margin:0 auto;padding:24px;color:#18181b;line-height:1.7;">
      <div style="font-size:11px;font-weight:700;letter-spacing:0.08em;color:#059669;text-transform:uppercase;margin-bottom:8px;">indiehackers.cv · Weekly Indie Teardown</div>
      <h2 style="margin:0 0 14px;color:#09090b;">${params.headline.replace(/</g, "&lt;")}</h2>
      <div style="font-size:14px;color:#27272a;">${safeBody}</div>
      ${
        params.ctaUrl
          ? `<p style="margin-top:22px;"><a href="${params.ctaUrl}" style="display:inline-block;background:#10b981;color:#09090b;font-weight:700;padding:10px 18px;border-radius:10px;text-decoration:none;">${(params.ctaLabel || "阅读完整项目拆解 →").replace(/</g, "&lt;")}</a></p>`
          : ""
      }
      <hr style="border:none;border-top:1px solid #e4e4e7;margin:24px 0 14px;" />
      <p style="font-size:12px;color:#71717a;">You received this because you subscribed on <a href="https://indiehackers.cv" style="color:#059669;">indiehackers.cv</a>. Reply anytime with your indie product to get featured.</p>
    </div>
  `;
  return sendResendEmail({
    to: params.to,
    subject: params.subject,
    html,
  });
}

export async function sendDailyCurateReportEmail(params: {
  adminEmails: string[];
  slug: string;
  makerName: string;
  productName: string;
  headlineZh: string;
  summaryZh: string;
  sourceName: string;
  sourceUrl: string;
  mrr: number;
  qualityScore?: number;
  monetizationSignal?: string;
  promoXhs: string;
  promoJike: string;
  promoX: string;
}) {
  if (!params.adminEmails.length) return { sent: false, reason: "no_admins" };
  const liveUrl = `https://indiehackers.cv/stories/${params.slug}`;
  const subject = `[今日自动上新] ${params.headlineZh} · indiehackers.cv`;
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#18181b;line-height:1.65;">
      <div style="font-size:11px;font-weight:700;color:#059669;letter-spacing:0.08em;text-transform:uppercase;">DAILY AUTO-CURATOR · 全自动日更上线通知</div>
      <h2 style="margin:8px 0 10px;color:#09090b;">${esc(params.headlineZh)}</h2>
      <p style="font-size:14px;color:#3f3f46;">${esc(params.summaryZh)}</p>
      <div style="background:#f4f4f5;border-radius:12px;padding:12px 16px;margin:14px 0;font-size:13px;">
        <div><strong>产品 / 创始人：</strong>${esc(params.productName)} · ${esc(params.makerName)}</div>
        <div><strong>来源：</strong>${esc(params.sourceName)} (<a href="${params.sourceUrl}">${esc(params.sourceUrl)}</a>)</div>
        ${params.mrr > 0 ? `<div><strong>公开 MRR：</strong>$${params.mrr.toLocaleString()}/mo</div>` : ""}
        ${params.qualityScore ? `<div><strong>商业化质量分：</strong>${params.qualityScore}/10${params.monetizationSignal ? ` · ${esc(params.monetizationSignal)}` : ""}</div>` : ""}
      </div>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:20px 0;">
        <tr>
          <td style="padding:0 14px 10px 0;">
            <a href="${liveUrl}" style="display:inline-block;background:#10b981;color:#09090b;font-weight:700;padding:11px 18px;border-radius:10px;text-decoration:none;white-space:nowrap;">查看已上线拆解页 →</a>
          </td>
          <td style="padding:0 0 10px 0;">
            <a href="https://indiehackers.cv/dashboard" style="display:inline-block;background:#18181b;color:#ffffff;font-weight:700;padding:11px 18px;border-radius:10px;text-decoration:none;white-space:nowrap;">去后台管理 / 下架</a>
          </td>
        </tr>
      </table>
      <div style="background:#fafafa;border:1px solid #e4e4e7;border-radius:12px;padding:14px;margin-top:16px;">
        <div style="font-size:11px;font-weight:700;color:#059669;margin-bottom:6px;">📱 小红书引流文案（直接复制）</div>
        <div style="white-space:pre-wrap;font-size:12.5px;color:#27272a;">${esc(params.promoXhs)}</div>
      </div>
      <div style="background:#fafafa;border:1px solid #e4e4e7;border-radius:12px;padding:14px;margin-top:12px;">
        <div style="font-size:11px;font-weight:700;color:#059669;margin-bottom:6px;">🟡 即刻独立开发圈文案</div>
        <div style="white-space:pre-wrap;font-size:12.5px;color:#27272a;">${esc(params.promoJike)}</div>
      </div>
      <div style="background:#fafafa;border:1px solid #e4e4e7;border-radius:12px;padding:14px;margin-top:12px;">
        <div style="font-size:11px;font-weight:700;color:#059669;margin-bottom:6px;">𝕏 X / Twitter 文案</div>
        <div style="white-space:pre-wrap;font-size:12.5px;color:#27272a;">${esc(params.promoX)}</div>
      </div>
    </div>
  `;
  return sendResendEmail({
    to: params.adminEmails,
    subject,
    html,
  });
}

export async function sendDailyCurateAlertEmail(params: {
  adminEmails: string[];
  reason: string;
  details?: string;
}) {
  if (!params.adminEmails.length) return { sent: false, reason: "no_admins" };
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;");
  const subject = `[告警] 今日自动日更未发布 · indiehackers.cv`;
  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#18181b;line-height:1.65;">
      <div style="font-size:11px;font-weight:700;color:#dc2626;letter-spacing:0.08em;text-transform:uppercase;">DAILY AUTO-CURATOR ALERT</div>
      <h2 style="margin:8px 0 10px;color:#09090b;">今日自动采集触发质量拦截或异常</h2>
      <p style="font-size:14px;color:#3f3f46;"><strong>原因：</strong>${esc(params.reason)}</p>
      ${params.details ? `<pre style="background:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:12px;font-size:12px;white-space:pre-wrap;color:#991b1b;">${esc(params.details)}</pre>` : ""}
      <p style="margin-top:18px;">
        <a href="https://indiehackers.cv/dashboard" style="display:inline-block;background:#18181b;color:#ffffff;font-weight:700;padding:10px 18px;border-radius:10px;text-decoration:none;">打开站长后台手动补发 →</a>
      </p>
    </div>
  `;
  return sendResendEmail({
    to: params.adminEmails,
    subject,
    html,
  });
}
