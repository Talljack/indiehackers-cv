import crypto from "node:crypto";

const DEFAULT_FROM = "indiehackers.cv <hello@indiehackers.cv>";
const DEFAULT_REPLY_TO = "talljack81@gmail.com";
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://indiehackers.cv"
).replace(/\/$/, "");

interface SendEmailParams {
  to: string | string[];
  subject: string;
  html: string;
  text?: string;
  replyTo?: string;
  headers?: Record<string, string>;
}

interface ActionButton {
  label: string;
  href: string;
  variant?: "primary" | "secondary";
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function getUnsubscribeSecret(): string {
  return (
    process.env.CRON_SECRET?.trim() ||
    process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() ||
    process.env.RESEND_API_KEY?.trim() ||
    "ihcv-unsub-fallback"
  );
}

export function createUnsubscribeToken(email: string): string {
  return crypto
    .createHmac("sha256", getUnsubscribeSecret())
    .update(email.trim().toLowerCase())
    .digest("hex")
    .slice(0, 32);
}

export function verifyUnsubscribeToken(email: string, token: string): boolean {
  if (!email || !token) return false;
  const expected = createUnsubscribeToken(email);
  if (expected.length !== token.length) return false;
  try {
    return crypto.timingSafeEqual(Buffer.from(expected), Buffer.from(token));
  } catch {
    return false;
  }
}

export function buildUnsubscribeUrl(email: string): string {
  const normalized = email.trim().toLowerCase();
  const token = createUnsubscribeToken(normalized);
  return `${SITE_URL}/api/newsletter/unsubscribe?email=${encodeURIComponent(normalized)}&token=${token}`;
}

function htmlToPlainText(html: string): string {
  return html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<style[\s\S]*?<\/style>/gi, "")
    .replace(/<div[^>]*data-preheader="true"[^>]*>[\s\S]*?<\/div>/gi, "")
    .replace(/<a[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, "$2 ($1)")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h1|h2|h3|li|tr)>/gi, "\n")
    .replace(/<li[^>]*>/gi, "• ")
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#847;|&zwnj;/g, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function renderActionButtons(buttons: ActionButton[]): string {
  if (!buttons.length) return "";
  const items = buttons
    .map((btn) => {
      const isPrimary = (btn.variant || "primary") === "primary";
      const bg = isPrimary ? "#10b981" : "#18181b";
      const fg = isPrimary ? "#09090b" : "#ffffff";
      return `<a href="${escapeHtml(btn.href)}" target="_blank" rel="noopener" style="display:inline-block;background-color:${bg};color:${fg};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;font-size:13px;font-weight:700;line-height:1;padding:12px 18px;border-radius:10px;text-decoration:none;margin:0 12px 10px 0;mso-padding-alt:0;">${escapeHtml(btn.label)}</a>`;
    })
    .join("");

  return `<div style="margin:22px 0 12px 0;font-size:0;line-height:0;">${items}</div>`;
}

function renderEmailShell(params: {
  preheader: string;
  badge: string;
  badgeTone?: "emerald" | "red";
  title: string;
  bodyHtml: string;
  footerHtml?: string;
  unsubscribeUrl?: string;
}): string {
  const badgeColor = params.badgeTone === "red" ? "#dc2626" : "#059669";
  const badgeBg = params.badgeTone === "red" ? "#fef2f2" : "#ecfdf5";
  const preheaderSpacer = "&zwnj;&nbsp;".repeat(28);

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <meta name="color-scheme" content="light" />
  <meta name="supported-color-schemes" content="light" />
  <title>${escapeHtml(params.title)}</title>
</head>
<body style="margin:0;padding:0;background-color:#f4f4f5;color:#18181b;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;-webkit-font-smoothing:antialiased;">
  <div data-preheader="true" style="display:none;max-height:0;overflow:hidden;opacity:0;font-size:1px;line-height:1px;color:#f4f4f5;">
    ${escapeHtml(params.preheader)}${preheaderSpacer}
  </div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background-color:#f4f4f5;padding:28px 14px;">
    <tr>
      <td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;background-color:#ffffff;border:1px solid #e4e4e7;border-radius:16px;overflow:hidden;">
          <!-- Brand Header -->
          <tr>
            <td style="padding:20px 28px 16px 28px;border-bottom:1px solid #f4f4f5;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                <tr>
                  <td align="left" style="font-size:15px;font-weight:800;letter-spacing:-0.02em;color:#09090b;">
                    <a href="${SITE_URL}" style="color:#09090b;text-decoration:none;">
                      <span style="display:inline-block;width:8px;height:8px;border-radius:999px;background-color:#10b981;margin-right:7px;vertical-align:middle;"></span>indiehackers<span style="color:#059669;">.cv</span>
                    </a>
                  </td>
                  <td align="right">
                    <span style="display:inline-block;background-color:${badgeBg};color:${badgeColor};font-size:10px;font-weight:700;letter-spacing:0.06em;text-transform:uppercase;padding:4px 9px;border-radius:999px;">${escapeHtml(params.badge)}</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          <!-- Main Body -->
          <tr>
            <td style="padding:26px 28px 24px 28px;font-size:14px;line-height:1.7;color:#27272a;">
              <h1 style="margin:0 0 14px 0;font-size:21px;line-height:1.35;font-weight:800;letter-spacing:-0.02em;color:#09090b;">${escapeHtml(params.title)}</h1>
              ${params.bodyHtml}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="padding:18px 28px 22px 28px;background-color:#fafafa;border-top:1px solid #f4f4f5;font-size:12px;line-height:1.6;color:#71717a;">
              ${params.footerHtml || `<p style="margin:0 0 6px 0;">发自 <a href="${SITE_URL}" style="color:#059669;text-decoration:none;font-weight:600;">indiehackers.cv</a> · 全球赚钱独立项目库与独立开发者 Proof-of-Work 履历</p>`}
              <p style="margin:0;color:#a1a1aa;">
                <a href="${SITE_URL}/stories" style="color:#71717a;text-decoration:none;">创始人故事</a>
                &nbsp;·&nbsp;
                <a href="${SITE_URL}/dashboard" style="color:#71717a;text-decoration:none;">工作台</a>
                &nbsp;·&nbsp;
                <a href="${SITE_URL}/submit" style="color:#71717a;text-decoration:none;">投稿上榜</a>
                ${
                  params.unsubscribeUrl
                    ? `&nbsp;·&nbsp;<a href="${escapeHtml(params.unsubscribeUrl)}" style="color:#71717a;text-decoration:underline;">一键退订 / Unsubscribe</a>`
                    : ""
                }
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

export async function sendResendEmail(
  params: SendEmailParams
): Promise<{ sent: boolean; id?: string; reason?: string }> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    return { sent: false, reason: "missing_resend_api_key" };
  }

  const from = process.env.RESEND_FROM?.trim() || DEFAULT_FROM;
  const defaultReplyTo =
    process.env.RESEND_REPLY_TO?.trim() || DEFAULT_REPLY_TO;
  const text = params.text || htmlToPlainText(params.html);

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
        reply_to: params.replyTo || defaultReplyTo,
        subject: params.subject,
        html: params.html,
        text,
        ...(params.headers ? { headers: params.headers } : {}),
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      return {
        sent: false,
        reason: `resend_${res.status}:${errText.slice(0, 120)}`,
      };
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
  const unsubUrl = buildUnsubscribeUrl(email);
  const subject = isZh
    ? "欢迎加入 indiehackers.cv 周刊 · 精选 3 篇高盈利独立项目拆解"
    : "Welcome to indiehackers.cv · 3 Top Profitable Indie Teardowns";

  const bodyHtml = isZh
    ? `
      <p style="margin:0 0 12px 0;">每周我们会把真实赚钱的独立产品与创始人冷启动打法整理好发到你的邮箱，0 废话纯干货。</p>
      <div style="background-color:#f4f4f5;border-radius:12px;padding:16px 18px;margin:16px 0;">
        <div style="font-size:11px;font-weight:700;color:#059669;letter-spacing:0.05em;text-transform:uppercase;margin-bottom:8px;">先送你 3 篇最受欢迎的公开样篇</div>
        <ul style="margin:0;padding-left:18px;color:#27272a;">
          <li style="margin-bottom:6px;"><a href="${SITE_URL}/stories/nevo-david-postiz-open-source-ai-agent-mrr" style="color:#059669;font-weight:600;text-decoration:none;">开源 AI 社媒工具 Postiz 如何靠 GitHub 与内容营销做到稳定高 MRR</a></li>
          <li style="margin-bottom:6px;"><a href="${SITE_URL}/stories/yasser-elsaid-chatbase-student-to-4m-arr" style="color:#059669;font-weight:600;text-decoration:none;">大学生单人做 Chatbase 冲到 $4M+ ARR 的冷启动路径</a></li>
          <li><a href="${SITE_URL}/stories/plausible-open-source-david-vs-goliath" style="color:#059669;font-weight:600;text-decoration:none;">Plausible 如何正面挑战 Google Analytics 做到百万美金开源 SaaS</a></li>
        </ul>
      </div>
      ${renderActionButtons([
        { label: "逛一逛 50+ 赚钱独立项目库 →", href: `${SITE_URL}/#directory`, variant: "primary" },
        { label: "免费认领我的 Maker CV", href: `${SITE_URL}/dashboard`, variant: "secondary" },
      ])}
    `
    : `
      <p style="margin:0 0 12px 0;">Every week, we send real profitable indie project breakdowns with exact MRR, acquisition channels, and actionable takeaways.</p>
      <div style="background-color:#f4f4f5;border-radius:12px;padding:16px 18px;margin:16px 0;">
        <div style="font-size:11px;font-weight:700;color:#059669;letter-spacing:0.05em;text-transform:uppercase;margin-bottom:8px;">Start with 3 Most-Read Free Teardowns</div>
        <ul style="margin:0;padding-left:18px;color:#27272a;">
          <li style="margin-bottom:6px;"><a href="${SITE_URL}/stories/nevo-david-postiz-open-source-ai-agent-mrr" style="color:#059669;font-weight:600;text-decoration:none;">How Postiz grew an open-source AI tool to strong recurring MRR</a></li>
          <li style="margin-bottom:6px;"><a href="${SITE_URL}/stories/yasser-elsaid-chatbase-student-to-4m-arr" style="color:#059669;font-weight:600;text-decoration:none;">From dorm-room demo to $4M+ ARR: Chatbase teardown</a></li>
          <li><a href="${SITE_URL}/stories/plausible-open-source-david-vs-goliath" style="color:#059669;font-weight:600;text-decoration:none;">Plausible Analytics: Bootstrapping an open-source challenger</a></li>
        </ul>
      </div>
      ${renderActionButtons([
        { label: "Explore 50+ Profitable Projects →", href: `${SITE_URL}/#directory`, variant: "primary" },
        { label: "Claim Your Free CV", href: `${SITE_URL}/dashboard`, variant: "secondary" },
      ])}
    `;

  const html = renderEmailShell({
    preheader: isZh
      ? "先送你 3 篇高盈利独立项目拆解：Postiz、Chatbase ($4M ARR)、Plausible。"
      : "Start with 3 real profitable indie teardowns: Postiz, Chatbase ($4M ARR), and Plausible.",
    badge: isZh ? "独立开发周刊" : "WEEKLY NEWSLETTER",
    title: isZh ? "欢迎订阅 indiehackers.cv 独立开发周刊 🚀" : "Welcome to indiehackers.cv 🚀",
    bodyHtml,
    footerHtml: isZh
      ? `<p style="margin:0 0 6px 0;">如果你也在做独立产品，直接回复这封邮件即可联系站长，或去 <a href="${SITE_URL}/submit" style="color:#059669;text-decoration:none;">投稿上榜</a>。</p>`
      : `<p style="margin:0 0 6px 0;">Building an indie product? Just reply to this email anytime to get featured.</p>`,
    unsubscribeUrl: unsubUrl,
  });

  return sendResendEmail({
    to: email,
    subject,
    html,
    headers: {
      "List-Unsubscribe": `<${unsubUrl}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  });
}

export async function sendPaymentReceiptEmail(params: {
  email: string;
  skuName: string;
  amountUsd: string;
  dashboardUrl?: string;
}) {
  const subject = `Payment Confirmed: ${params.skuName} ($${params.amountUsd}) · indiehackers.cv`;
  const targetUrl = params.dashboardUrl || `${SITE_URL}/dashboard`;

  const bodyHtml = `
    <p style="margin:0 0 14px 0;">Your payment has been confirmed and your access on <strong>indiehackers.cv</strong> is now active.</p>
    <div style="background-color:#f4f4f5;border-radius:12px;padding:14px 18px;margin:16px 0;font-size:13px;">
      <div style="margin-bottom:4px;"><strong>Item:</strong> ${escapeHtml(params.skuName)}</div>
      <div><strong>Amount Paid:</strong> $${escapeHtml(params.amountUsd)} USD</div>
    </div>
    ${renderActionButtons([
      { label: "Open Maker Studio →", href: targetUrl, variant: "primary" },
      { label: "Explore All Stories", href: `${SITE_URL}/stories`, variant: "secondary" },
    ])}
  `;

  const html = renderEmailShell({
    preheader: `Payment confirmed ($${params.amountUsd} USD) for ${params.skuName}. Your Pro access is active now.`,
    badge: "PAYMENT RECEIPT",
    title: "Thank you for upgrading on indiehackers.cv! 🎉",
    bodyHtml,
    footerHtml: `<p style="margin:0 0 6px 0;">Need help, an invoice, or a 7-day no-questions refund? Simply reply directly to this email.</p>`,
  });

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
  const bodyHtml = `
    <p style="margin:0 0 12px 0;">Someone reached out from your public Proof-of-Work CV (<strong>indiehackers.cv/${escapeHtml(params.makerUsername)}</strong>). Reply directly to this email to respond.</p>
    <div style="background-color:#f4f4f5;border-radius:12px;padding:14px 16px;margin:14px 0;font-size:13px;">
      <div><strong>From:</strong> ${escapeHtml(params.senderName)} (${escapeHtml(params.senderEmail)})</div>
      <div><strong>Intent:</strong> ${escapeHtml(params.intent.toUpperCase())}${params.ndaAccepted ? " · ✅ NDA Signed" : ""}</div>
      ${params.productName ? `<div><strong>Product:</strong> ${escapeHtml(params.productName)}</div>` : ""}
      ${params.budget ? `<div><strong>Budget:</strong> ${escapeHtml(params.budget)}</div>` : ""}
    </div>
    <div style="white-space:pre-wrap;background-color:#fafafa;border-left:3px solid #10b981;border-radius:0 10px 10px 0;padding:12px 16px;font-size:13.5px;color:#18181b;">${escapeHtml(params.message)}</div>
    ${renderActionButtons([
      { label: "Open Studio Inbox →", href: `${SITE_URL}/dashboard`, variant: "primary" },
    ])}
  `;

  const html = renderEmailShell({
    preheader: `${params.senderName} sent a ${params.intent.toUpperCase()} inquiry${params.budget ? ` (${params.budget})` : ""}: ${params.message.slice(0, 80)}`,
    badge: "NEW BUSINESS LEAD",
    title: "You received a new business inquiry! 📩",
    bodyHtml,
  });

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
  const bodyHtml = `
    <div style="background-color:#f4f4f5;border-radius:12px;padding:14px 16px;margin:0 0 14px 0;font-size:13px;">
      <div><strong>创始人：</strong>${escapeHtml(params.makerName)} (@${escapeHtml(params.username)})</div>
      ${params.website ? `<div><strong>官网：</strong><a href="${escapeHtml(params.website)}" style="color:#059669;">${escapeHtml(params.website)}</a></div>` : ""}
      ${params.mrrEstimate ? `<div><strong>预估 MRR：</strong>${escapeHtml(params.mrrEstimate)}</div>` : ""}
      ${params.submittedBy ? `<div><strong>投稿人：</strong>${escapeHtml(params.submittedBy)}</div>` : ""}
    </div>
    <div style="white-space:pre-wrap;background-color:#fafafa;border-left:3px solid #10b981;border-radius:0 10px 10px 0;padding:12px 16px;font-size:13.5px;color:#18181b;">${escapeHtml(params.storyPitch)}</div>
    ${renderActionButtons([
      { label: "去后台一键导入 AI 拆解 →", href: `${SITE_URL}/dashboard`, variant: "primary" },
    ])}
  `;

  const html = renderEmailShell({
    preheader: `${params.makerName} (@${params.username}) 提交了新项目投稿${params.mrrEstimate ? ` · ${params.mrrEstimate}` : ""}`,
    badge: "COMMUNITY SUBMISSION",
    title: "收到一条新的社区项目投稿 📥",
    bodyHtml,
  });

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
  const bodyHtml = `
    <p style="margin:0 0 12px 0;">我们已收到你提交的独立项目 / 创始人故事（<strong>${escapeHtml(params.makerName)}</strong> · <code>@${escapeHtml(params.username)}</code>）。</p>
    <p style="margin:0 0 12px 0;">编辑团队通常会在 48 小时内审核并整理为中英双语项目拆解上线至首页项目库与故事专栏。在此之前，你也可以先免费认领自己的 Proof-of-Work 主页：</p>
    ${renderActionButtons([
      { label: "立即创建我的 Maker CV →", href: `${SITE_URL}/dashboard`, variant: "primary" },
      { label: "逛一逛故事库", href: `${SITE_URL}/stories`, variant: "secondary" },
    ])}
  `;

  const html = renderEmailShell({
    preheader: `我们已收到 ${params.makerName} 的项目投稿，将在 48 小时内完成审核。`,
    badge: "SUBMISSION RECEIVED",
    title: "感谢向 indiehackers.cv 投稿！🎉",
    bodyHtml,
  });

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
  const bodyHtml = `
    <p style="margin:0 0 12px 0;">Hi ${escapeHtml(params.name)}，本周你的自动汇总战报已就绪：<strong>$${params.mrrCurrent.toLocaleString()}/mo MRR · ${params.commitsCount} commits</strong>。</p>
    ${renderActionButtons([
      { label: "下载 16:9 横版海报 (X)", href: params.posterLandscapeUrl, variant: "primary" },
      { label: "下载 3:4 竖版海报 (即刻/小红书)", href: params.posterPortraitUrl, variant: "secondary" },
    ])}
    <div style="background-color:#f4f4f5;border-radius:12px;padding:14px 16px;margin:14px 0;">
      <div style="font-size:11px;font-weight:700;color:#059669;margin-bottom:6px;letter-spacing:0.04em;">𝕏 X / TWITTER DRAFT</div>
      <div style="white-space:pre-wrap;font-size:13px;color:#18181b;">${escapeHtml(params.postX)}</div>
    </div>
    <div style="background-color:#f4f4f5;border-radius:12px;padding:14px 16px;margin:14px 0;">
      <div style="font-size:11px;font-weight:700;color:#059669;margin-bottom:6px;letter-spacing:0.04em;">🟡 即刻 / 小红书草稿</div>
      <div style="white-space:pre-wrap;font-size:13px;color:#18181b;">${escapeHtml(params.postJike)}</div>
    </div>
  `;

  const html = renderEmailShell({
    preheader: `${params.weekLabel} 战报已生成：$${params.mrrCurrent.toLocaleString()}/mo MRR · ${params.commitsCount} commits，附 16:9 & 3:4 高清海报。`,
    badge: `FRIDAY DIGEST · ${params.weekLabel}`,
    title: `周五交作业时间到 🚀 (${params.weekLabel})`,
    bodyHtml,
    footerHtml: `<p style="margin:0 0 6px 0;">你的公开履历：<a href="${SITE_URL}/${escapeHtml(params.username)}" style="color:#059669;text-decoration:none;">indiehackers.cv/${escapeHtml(params.username)}</a></p>`,
  });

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
  const unsubUrl = buildUnsubscribeUrl(params.to);
  const safeBody = escapeHtml(params.bodyMarkdown).replace(/\n/g, "<br/>");
  const bodyHtml = `
    <div style="font-size:14px;line-height:1.75;color:#27272a;">${safeBody}</div>
    ${
      params.ctaUrl
        ? renderActionButtons([
            {
              label: params.ctaLabel || "阅读完整项目拆解 →",
              href: params.ctaUrl,
              variant: "primary",
            },
          ])
        : ""
    }
  `;

  const html = renderEmailShell({
    preheader: params.bodyMarkdown.replace(/\s+/g, " ").slice(0, 110),
    badge: "WEEKLY TEARDOWN",
    title: params.headline,
    bodyHtml,
    footerHtml: `<p style="margin:0 0 6px 0;">你收到这封邮件是因为你订阅了 <a href="${SITE_URL}" style="color:#059669;text-decoration:none;">indiehackers.cv</a> 周刊。欢迎直接回复推荐你的独立产品。</p>`,
    unsubscribeUrl: unsubUrl,
  });

  return sendResendEmail({
    to: params.to,
    subject: params.subject,
    html,
    headers: {
      "List-Unsubscribe": `<${unsubUrl}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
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
  const liveUrl = `${SITE_URL}/stories/${params.slug}`;
  const subject = `[今日自动上新] ${params.headlineZh} · indiehackers.cv`;

  const bodyHtml = `
    <p style="margin:0 0 14px 0;color:#3f3f46;">${escapeHtml(params.summaryZh)}</p>
    <div style="background-color:#f4f4f5;border-radius:12px;padding:14px 16px;margin:14px 0;font-size:13px;line-height:1.65;">
      <div><strong>产品 / 创始人：</strong>${escapeHtml(params.productName)} · ${escapeHtml(params.makerName)}</div>
      <div><strong>来源：</strong>${escapeHtml(params.sourceName)} (<a href="${escapeHtml(params.sourceUrl)}" style="color:#059669;text-decoration:none;">查看原帖</a>)</div>
      ${params.mrr > 0 ? `<div><strong>公开 MRR：</strong>$${params.mrr.toLocaleString()}/mo</div>` : ""}
      ${params.qualityScore ? `<div><strong>商业化质量分：</strong>${params.qualityScore}/10${params.monetizationSignal ? ` · ${escapeHtml(params.monetizationSignal)}` : ""}</div>` : ""}
    </div>
    ${renderActionButtons([
      { label: "查看已上线拆解页 →", href: liveUrl, variant: "primary" },
      { label: "去后台管理 / 下架", href: `${SITE_URL}/dashboard`, variant: "secondary" },
    ])}
    <div style="background-color:#fafafa;border:1px solid #e4e4e7;border-radius:12px;padding:14px 16px;margin-top:16px;">
      <div style="font-size:11px;font-weight:700;color:#059669;margin-bottom:6px;">📱 小红书引流文案（直接复制）</div>
      <div style="white-space:pre-wrap;font-size:12.5px;line-height:1.65;color:#27272a;">${escapeHtml(params.promoXhs)}</div>
    </div>
    <div style="background-color:#fafafa;border:1px solid #e4e4e7;border-radius:12px;padding:14px 16px;margin-top:12px;">
      <div style="font-size:11px;font-weight:700;color:#059669;margin-bottom:6px;">🟡 即刻独立开发圈文案</div>
      <div style="white-space:pre-wrap;font-size:12.5px;line-height:1.65;color:#27272a;">${escapeHtml(params.promoJike)}</div>
    </div>
    <div style="background-color:#fafafa;border:1px solid #e4e4e7;border-radius:12px;padding:14px 16px;margin-top:12px;">
      <div style="font-size:11px;font-weight:700;color:#059669;margin-bottom:6px;">𝕏 X / Twitter 文案</div>
      <div style="white-space:pre-wrap;font-size:12.5px;line-height:1.65;color:#27272a;">${escapeHtml(params.promoX)}</div>
    </div>
  `;

  const html = renderEmailShell({
    preheader: `${params.productName}${params.qualityScore ? ` (${params.qualityScore}/10)` : ""}：${params.summaryZh.slice(0, 95)}`,
    badge: "DAILY AUTO-CURATOR",
    title: params.headlineZh,
    bodyHtml,
  });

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
  const subject = `[告警] 今日自动日更未发布 · indiehackers.cv`;
  const bodyHtml = `
    <p style="margin:0 0 12px 0;"><strong>拦截 / 异常原因：</strong>${escapeHtml(params.reason)}</p>
    ${params.details ? `<pre style="background-color:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:12px 14px;font-size:12px;white-space:pre-wrap;color:#991b1b;margin:14px 0;">${escapeHtml(params.details)}</pre>` : ""}
    ${renderActionButtons([
      { label: "打开站长后台手动补发 →", href: `${SITE_URL}/dashboard`, variant: "secondary" },
    ])}
  `;

  const html = renderEmailShell({
    preheader: `今日自动日更触发拦截或异常：${params.reason.slice(0, 90)}`,
    badge: "AUTO-CURATOR ALERT",
    badgeTone: "red",
    title: "今日自动采集触发质量拦截或异常",
    bodyHtml,
  });

  return sendResendEmail({
    to: params.adminEmails,
    subject,
    html,
  });
}

export async function sendToolkitCurateReportEmail(params: {
  adminEmails: string[];
  addedTools: { name: string; category: string; summaryZh: string; url: string }[];
  addedDirectories: { name: string; dr: number; pricing: string; url: string }[];
  prunedTools: { name: string; reason: string }[];
  prunedDirectories: string[];
  totalCuratedTools: number;
  totalCuratedDirectories: number;
}) {
  if (!params.adminEmails.length) return { sent: false, reason: "no_admins" };
  const addedCount = params.addedTools.length + params.addedDirectories.length;
  const prunedCount = params.prunedTools.length + params.prunedDirectories.length;
  const subject = `[工具箱上新] +${params.addedTools.length} 工具 / +${params.addedDirectories.length} 导航站 · indiehackers.cv`;

  const toolsHtml = params.addedTools.length
    ? `<div style="margin-top:16px;">
        <div style="font-size:12px;font-weight:700;color:#059669;margin-bottom:8px;">🛠️ 新收录效率工具 / Skills / MCP（+${params.addedTools.length}）</div>
        ${params.addedTools
          .map(
            (t) => `<div style="background-color:#fafafa;border:1px solid #e4e4e7;border-radius:10px;padding:12px 14px;margin-bottom:8px;">
              <div style="font-size:13px;font-weight:700;color:#18181b;">
                <a href="${escapeHtml(t.url)}" style="color:#059669;text-decoration:none;">${escapeHtml(t.name)}</a>
                <span style="font-size:11px;font-weight:600;color:#71717a;margin-left:8px;">${escapeHtml(t.category)}</span>
              </div>
              <div style="font-size:12.5px;color:#3f3f46;margin-top:4px;line-height:1.55;">${escapeHtml(t.summaryZh)}</div>
            </div>`
          )
          .join("")}
      </div>`
    : "";

  const dirsHtml = params.addedDirectories.length
    ? `<div style="margin-top:16px;">
        <div style="font-size:12px;font-weight:700;color:#059669;margin-bottom:8px;">🧭 新收录分发导航站（+${params.addedDirectories.length}）</div>
        ${params.addedDirectories
          .map(
            (d) => `<div style="background-color:#fafafa;border:1px solid #e4e4e7;border-radius:10px;padding:10px 14px;margin-bottom:8px;">
              <div style="font-size:13px;font-weight:700;color:#18181b;">
                <a href="${escapeHtml(d.url)}" style="color:#059669;text-decoration:none;">${escapeHtml(d.name)}</a>
                <span style="font-size:11px;font-weight:600;color:#71717a;margin-left:8px;">DR ${d.dr} · ${escapeHtml(d.pricing)}</span>
              </div>
            </div>`
          )
          .join("")}
      </div>`
    : "";

  const prunedHtml =
    prunedCount > 0
      ? `<div style="background-color:#fef2f2;border:1px solid #fecaca;border-radius:10px;padding:12px 14px;margin-top:16px;font-size:12px;color:#991b1b;">
          <div style="font-weight:700;margin-bottom:4px;">🧹 本次巡检清理失效/过期条目（${prunedCount}）</div>
          ${params.prunedTools.map((p) => `<div>• ${escapeHtml(p.name)}（${escapeHtml(p.reason)}）</div>`).join("")}
          ${params.prunedDirectories.map((name) => `<div>• 导航站：${escapeHtml(name)}</div>`).join("")}
        </div>`
      : "";

  const bodyHtml = `
    <div style="background-color:#f4f4f5;border-radius:12px;padding:14px 16px;margin:0 0 14px 0;font-size:13px;color:#27272a;line-height:1.7;">
      <div><strong>本次新增：</strong>${addedCount} 条（工具 ${params.addedTools.length} · 导航站 ${params.addedDirectories.length}）</div>
      <div><strong>当前 AI 精选库总量：</strong>${params.totalCuratedTools} 工具 · ${params.totalCuratedDirectories} 导航站</div>
    </div>
    ${toolsHtml}
    ${dirsHtml}
    ${prunedHtml}
    ${renderActionButtons([
      { label: "查看效率工具栈 →", href: `${SITE_URL}/launch?tab=stack`, variant: "primary" },
      { label: "查看分发导航库", href: `${SITE_URL}/launch?tab=directories`, variant: "secondary" },
    ])}
  `;

  const html = renderEmailShell({
    preheader: `工具箱定时巡检完成：新增 ${params.addedTools.length} 个工具、${params.addedDirectories.length} 个导航站`,
    badge: "TOOLKIT AUTO-CURATOR",
    title: `工具箱上新汇总（+${params.addedTools.length} 工具 / +${params.addedDirectories.length} 导航站）`,
    bodyHtml,
  });

  return sendResendEmail({
    to: params.adminEmails,
    subject,
    html,
  });
}
