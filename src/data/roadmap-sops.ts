import type { BilingualText } from "@/data/indie-toolkit";

export interface RoadmapTaskSop {
  steps: BilingualText[];
  doneCriteria: BilingualText;
  copyLabel?: BilingualText;
  copyText?: string;
}

export const ROADMAP_TASK_SOPS: Record<string, RoadmapTaskSop> = {
  "val-1": {
    steps: [
      {
        zh: "打开首页「赚钱项目库」，把 MRR 区间筛在 $1k–$20k/mo（最适合单人复制的甜蜜区）。",
        en: "Open the Projects directory and filter for solo products in the $1k–$20k/mo sweet spot.",
      },
      {
        zh: "挑 10 个案例，分别记录 4 列：解决什么痛点、定价多少、前 100 个用户从哪来、用了什么技术栈。",
        en: "Log 4 columns for 10 products: exact pain point, pricing tier, first-100 user channel, and tech stack.",
      },
      {
        zh: "排除依赖强人脉/大流量 IP 的项目，重点留下「靠搜索词 / 细分社区 / App Store 就能自然获客」的枯燥刚需。",
        en: "Eliminate influencer-dependent products; shortlist boring, search-driven or niche-community utilities.",
      },
    ],
    doneCriteria: {
      zh: "手里有一张 10 行对比表，并圈出 2–3 个你有能力 2 周内做出 MVP 的细分方向。",
      en: "A 10-row teardown table with 2–3 shortlisted niches you can MVP in under 2 weeks.",
    },
  },
  "val-2": {
    steps: [
      {
        zh: "为你的候选想法写下「1 个具体获客渠道」：例如某个 Subreddit、3 个 App Store 长尾词、或 10 个高意图 Google 搜索词。",
        en: "Write down 1 concrete distribution channel before coding: a specific subreddit, 3 ASO keywords, or 10 search terms.",
      },
      {
        zh: "去这个渠道实际看 20 条最新帖子/搜索结果：确认每天都有真实用户在问相关问题，且竞品体验明显有短板。",
        en: "Inspect the latest 20 posts or SERP results to verify active demand and weak incumbent UX.",
      },
      {
        zh: "如果写不出「前 10 个付费用户具体在哪」，直接换方向——不要靠“上线后再想推广”。",
        en: "If you can't name where the first 10 buyers hang out, pivot now instead of hoping for post-launch magic.",
      },
    ],
    doneCriteria: {
      zh: "明确写出前 10 个付费用户所在的 1 个具体社区/关键词，并收藏 5 个精准目标帖子或竞品。",
      en: "1 specific channel/keyword locked in with 5 bookmarked buyer threads or competitor pages.",
    },
  },
  "val-3": {
    steps: [
      {
        zh: "复制下方 Google 搜索指令，把 [竞品/赛道] 换成你的目标品类，直接筛出 Reddit 真实吐槽帖。",
        en: "Copy the Google search dork below, replace [competitor/niche], and pull raw Reddit complaints.",
      },
      {
        zh: "如果是 iOS 方向，打开 App Store 搜品类前 5 名 App，只看「1–3 星差评」，统计被吐槽超过 3 次的功能缺失或定价不满。",
        en: "For iOS, read 1–3★ reviews of the top 5 apps and tally complaints repeated 3+ times.",
      },
      {
        zh: "挑出「竞品卖 $20+/月，但用户只想用其中 1 个轻量核心功能」的切口，直接作为你的产品主打卖点。",
        en: "Pick a complaint where incumbents charge $20+/mo for bloat while users just want 1 crisp workflow.",
      },
    ],
    doneCriteria: {
      zh: "收集到至少 15 条真实用户原话吐槽，并提炼出 1 句直击痛点的产品一句话定位。",
      en: "15+ verbatim user complaints collected and distilled into 1 sharp value-prop headline.",
    },
    copyLabel: { zh: "复制 Reddit 挖痛点搜索指令", en: "Copy Reddit Pain-Point Search Query" },
    copyText:
      'site:reddit.com ("alternative to" OR "too expensive" OR "frustrated with" OR "wish there was") "your niche"',
  },
  "val-4": {
    steps: [
      {
        zh: "用 1 天时间做一个单页预约页（Hero 痛点 + 1 张核心界面图/宣传图 + 邮箱预约框或 Stripe 预售按钮）。",
        en: "Spend 1 day shipping a 1-page landing page (pain-point hero + mockup/poster + email waitlist or pre-sale).",
      },
      {
        zh: "把页面发到你选定的 2 个垂直社区（讲清楚自己为什么做它，诚恳求反馈，不要硬广）。",
        en: "Share it in 2 niche communities explaining why you built it and asking for candid feedback.",
      },
      {
        zh: "只看真实行动指标：有没有至少 20 人留邮箱、或 3 人愿意直接付早鸟预售；纯点赞不算验证。",
        en: "Measure real commitment: 20+ email signups or 3+ pre-orders; polite compliments don't count.",
      },
    ],
    doneCriteria: {
      zh: "拿到 20+ 真实预约邮箱或首批预付费意向，再正式投入 1–2 周写完整 MVP。",
      en: "20+ real waitlist signups or first pre-orders confirmed before building the full MVP.",
    },
  },
  "bld-1": {
    steps: [
      {
        zh: "Web SaaS 直接固定：Next.js (App Router) + Supabase (Auth/Postgres) + Vercel + Stripe/Creem；iOS 直接固定：SwiftUI + StoreKit 2 + SwiftData/CloudKit。",
        en: "Standardize on Next.js + Supabase + Vercel + Stripe/Creem for Web, or SwiftUI + StoreKit 2 for iOS.",
      },
      {
        zh: "把登录弹窗、支付 Webhook、定价页、法律页面抽成自己的 Starter 仓库，以后每个新想法直接 `git clone` 起步。",
        en: "Extract auth modal, billing webhooks, pricing, and legal pages into a personal starter repo.",
      },
      {
        zh: "设定 14 天死线：MVP 只保留 1 个核心付费闭环，后台管理/复杂设置一律后置。",
        en: "Set a 14-day shipping cap: ship 1 core paid loop and defer admin/settings bloat.",
      },
    ],
    doneCriteria: {
      zh: "本地跑通「登录 → 核心功能 → 付费回调」最小闭环，并部署到线上预览域名。",
      en: "Auth → core loop → payment webhook running end-to-end on a live preview URL.",
    },
  },
  "bld-2": {
    steps: [
      {
        zh: "初始化 Tailwind + shadcn/ui（Web）或原生 SF Symbols（iOS），全站严格限制在 1 个主强调色 + 2 档中性灰。",
        en: "Use Tailwind + shadcn/ui (Web) or native SF Symbols (iOS) with 1 accent color and clean neutral grays.",
      },
      {
        zh: "所有纯图标可表达的按钮（关闭/复制/切换/搜索/返回）用干净的图标按钮 + aria-label，避免满屏文字按钮堆叠。",
        en: "Use crisp icon-first buttons with aria-labels for obvious actions (close, copy, search, toggle).",
      },
      {
        zh: "用 390px 手机宽度和浅色/深色双模式各走一遍首页、登录弹窗和定价页，确认零横向溢出、文字对比度清晰。",
        en: "Check 390px mobile width and both light/dark modes on Home, Auth modal, and Pricing for zero overflow.",
      },
    ],
    doneCriteria: {
      zh: "桌面端与 390px 手机端均无溢出、无暗字配暗底，核心 CTA 首屏清晰可见。",
      en: "Desktop & 390px mobile pass with zero overflow, crisp contrast, and clear above-the-fold CTA.",
    },
  },
  "bld-3": {
    steps: [
      {
        zh: "在项目根目录或全局配置目录建立 `SKILL.md` / `AGENTS.md`，写明你的默认技术栈、UI 规范和上线检查清单。",
        en: "Add a project `AGENTS.md` / `SKILL.md` defining your default stack, UI rules, and release checklist.",
      },
      {
        zh: "按需配置前端设计、SEO 审计、Systematic Debugging 和发布流程 4 类核心 Skills。",
        en: "Wire up 4 core Skills: frontend design, SEO audit, systematic debugging, and release workflow.",
      },
      {
        zh: "每次踩完一个真实线上坑（如 Webhook 验签、RLS 权限、Safari 溢出），立刻补进规则文件防止下次重犯。",
        en: "Whenever you fix a real production bug (RLS, webhook, Safari layout), codify it into your rules.",
      },
    ],
    doneCriteria: {
      zh: "仓库已配有可复用的开发规范与发布检查清单，新功能开发可稳定复用。",
      en: "Reusable engineering rules & release checklist live in your repo.",
    },
  },
  "bld-4": {
    steps: [
      {
        zh: "给所有 AI / 写入型 API 加上服务端登录校验（未登录返回 `401`），并对免费档加每日额度/频次限流。",
        en: "Guard every AI and mutating API route with server-side `401` auth and per-user daily quotas.",
      },
      {
        zh: "在 Supabase 中开启 RLS，并用下方 Postgres 触发器锁死 `plan / is_pro` 字段，禁止前端匿名/普通用户自行篡改会员状态。",
        en: "Enable Supabase RLS and add a Postgres trigger locking `plan / is_pro` columns from client writes.",
      },
      {
        zh: "把所有密钥放进 Vercel 环境变量，检查 `git status` 确认 `.env*` 绝未提交进仓库。",
        en: "Store all secrets in Vercel Env and verify `.env*` is gitignored and never logged.",
      },
    ],
    doneCriteria: {
      zh: "用 `curl` 未登录请求 AI 接口确认返回 `401`，且前端无法直接修改自己的 `plan` 字段。",
      en: "Unauthenticated `curl` to AI endpoints returns `401`, and client cannot self-upgrade `plan`.",
    },
    copyLabel: { zh: "复制未登录 401 自检命令", en: "Copy 401 Auth Check Command" },
    copyText:
      'curl -i -X POST https://your-domain.com/api/ai/endpoint -H "Content-Type: application/json" -d \'{"prompt":"test"}\'',
  },
  "mon-1": {
    steps: [
      {
        zh: "无美国/香港公司主体：直接注册 Creem / LemonSqueezy / Paddle（MoR 自动代缴全球 VAT/销售税，省心合规）。",
        en: "No US/HK entity: sign up for Creem, LemonSqueezy, or Paddle (MoR handles global VAT automatically).",
      },
      {
        zh: "有海外公司主体：直接用 Stripe（费率最低 2.9%+$0.30，生态最全），并开启 Stripe Radar 3DS 防盗刷。",
        en: "With a US/HK entity: use Stripe (lowest fees 2.9%+$0.30) and enable Stripe Radar 3DS.",
      },
      {
        zh: "iOS 数字功能：强制走原生 StoreKit 2 或 RevenueCat，切勿在 App 内绕过苹果 IAP 引导网页付虚拟商品。",
        en: "For iOS digital features: use native StoreKit 2 or RevenueCat — never bypass Apple IAP.",
      },
    ],
    doneCriteria: {
      zh: "至少 1 条线上真实收款通道审核通过，并配好 Checkout + Webhook 密钥。",
      en: "At least 1 live payment rail approved with Checkout & Webhook secrets configured.",
    },
  },
  "mon-2": {
    steps: [
      {
        zh: "设计清晰的 3 档结构：Free（让用户免费体验到核心爽点）+ Pro 月/年付（年付省 35% 锚定）+ 限量早鸟终身买断。",
        en: "Structure 3 clear tiers: generous Free hook + Pro Monthly/Yearly (35% off) + capped Early Bird Lifetime.",
      },
      {
        zh: "冷启动期把早鸟买断定价设在与年付同价（如 $29–$39），用低心理门槛快速拿到前 20–50 个付费种子用户。",
        en: "Price Early Bird Lifetime near your Yearly price ($29–$39) to win your first 20–50 paying users fast.",
      },
      {
        zh: "把免费档与付费档的分界线画在「省时间 / 高频用量 / 商业变现」上，而不是阉割基础体验。",
        en: "Gate Pro on time-saving, higher volume, and commercial perks rather than crippling basic UX.",
      },
    ],
    doneCriteria: {
      zh: "定价页 3 档对比清晰、Stripe/MoR 金额与页面展示 100% 一致。",
      en: "Pricing page tiers are crystal clear and match live Checkout amounts 100%.",
    },
  },
  "mon-3": {
    steps: [
      {
        zh: "补齐 `/privacy`、`/terms`、`/refund` 三个公开页面，并在页脚和结账页底部清晰挂载链接。",
        en: "Publish `/privacy`, `/terms`, and `/refund` pages and link them in your footer and checkout flow.",
      },
      {
        zh: "在用户工作台/设置页加上「导出我的数据（JSON）」与「永久注销账号」按钮，满足 GDPR 与 Apple 审核硬要求。",
        en: "Add 'Export My Data (JSON)' and 'Delete Account' in Settings to satisfy GDPR & Apple Review.",
      },
      {
        zh: "在发信域名（Resend）配齐 DKIM/SPF/DMARC，并给所有营销邮件加上一键退订链接。",
        en: "Verify DKIM/SPF/DMARC on your Resend domain and include one-click unsubscribe on marketing emails.",
      },
    ],
    doneCriteria: {
      zh: "3 个法律页面可正常访问（200），账号导出与注销实测可用。",
      en: "All 3 legal pages return 200 and account export/delete work end-to-end.",
    },
  },
  "mon-4": {
    steps: [
      {
        zh: "在 Stripe Dashboard 给自己创建一个 100% 或 90% 折扣码（或真实支付 $1），用真实银行卡走一遍生产环境结账。",
        en: "Create a live coupon (or pay $1) and complete one real production checkout with your own card.",
      },
      {
        zh: "检查 Stripe Webhook 投递日志返回 `200 OK`，确认数据库 `profiles.plan` 已自动变为 `pro` 且收据邮件送达。",
        en: "Verify Stripe Webhook delivery returns `200 OK`, `profiles.plan` updates to `pro`, and receipt email arrives.",
      },
      {
        zh: "再测试「打开账单门户 → 取消订阅 / 退款」，确认权限回退正常，然后把测试订单退款。",
        en: "Test Billing Portal cancellation/refund to verify downgrade sync, then refund the test charge.",
      },
    ],
    doneCriteria: {
      zh: "正式环境支付 → Webhook 开通 → 邮件收据 → 账单门户管理全链路 0 报错跑通。",
      en: "Live payment → webhook unlock → receipt email → billing portal verified with zero errors.",
    },
  },
  "ln-1": {
    steps: [
      {
        zh: "列出 20 个最近 7 天在 Reddit / X / V2EX / 即刻 发帖抱怨同类痛点的真实用户。",
        en: "List 20 real people who complained about this exact problem on Reddit/X/V2EX in the past 7 days.",
      },
      {
        zh: "先真诚帮对方解答问题，再附上一条 60 秒录屏演示 + 免费体验链接（参考下方话术模板）。",
        en: "Help them genuinely first, then share a 60s Loom demo + free access using the DM template below.",
      },
      {
        zh: "把前 10 个愿意试用的人拉进微信/Discord/邮件群，观察他们卡在哪一步，48 小时内修完并回访。",
        en: "Onboard your first 10 users personally, watch where they get stuck, fix it in 48h, and follow up.",
      },
    ],
    doneCriteria: {
      zh: "发出 20 条真诚触达，拿到至少 5–10 位真实试用用户的深度反馈与首笔付费。",
      en: "20 genuine outreach messages sent, yielding 5–10 active testers and your first paying customer.",
    },
    copyLabel: { zh: "复制冷启动 1v1 触达话术", en: "Copy Warm 1-on-1 Outreach Template" },
    copyText:
      "Saw your post about [specific pain]. I ran into the exact same issue last month and built a tiny tool to solve it: [link]. Happy to give you free Pro access if you're open to sharing 2 lines of honest feedback!",
  },
  "ln-2": {
    steps: [
      {
        zh: "把你的上线网址丢进本站「落地页 5 秒体检」检查首屏表达与定价，同时准备 1200×630 OG 分享图并在 X / 微信转发实测卡片预览。",
        en: "Run your URL through our 5-Second Page Roast to check hero clarity & pricing, and test your 1200×630 OG preview on X/WeChat.",
      },
      {
        zh: "用手机（390px）实际打开首页、登录弹窗、核心功能页，确认无横向溢出、按钮好点。",
        en: "Open Home, Login modal, and core app on a 390px phone screen to verify zero overflow.",
      },
      {
        zh: "打开 Google Search Console 验证域名，提交 `https://你的域名/sitemap.xml` 并手动请求索引首页。",
        en: "Verify your domain in Google Search Console, submit `/sitemap.xml`, and request homepage indexing.",
      },
    ],
    doneCriteria: {
      zh: "OG 分享卡片美观、手机端体验流畅、GSC 已成功接收 sitemap.xml。",
      en: "OG cards verified, mobile UX clean, and sitemap.xml accepted in Google Search Console.",
    },
  },
  "ln-3": {
    steps: [
      {
        zh: "切换到上方「60+ 发布导航」Tab，先勾选「免费」+「DoFollow」筛选出最值得先交的 20 个高权重目录。",
        en: "Switch to the '60+ Directories' tab and filter by Free + DoFollow to pick the top 20 sites.",
      },
      {
        zh: "提前准备好 1 份标准素材包（一句话简介、150 字详情、Logo PNG、1270×760 宣传图），每天花 30 分钟提交 5–7 个。",
        en: "Prepare 1 asset pack (tagline, 150-word bio, logo, 1270×760 image) and submit 5–7 per day.",
      },
      {
        zh: "每提交一个就在清单里点「已提交 / 已收录」打卡，持续积累域名权重（DR）。",
        en: "Mark each directory as Submitted/Approved in the tracker to build baseline domain authority.",
      },
    ],
    doneCriteria: {
      zh: "完成至少 20 个高权重免费导航站提交，并在清单里记录收录状态。",
      en: "20+ high-DR free directories submitted and tracked in your launch checklist.",
    },
  },
  "ln-4": {
    steps: [
      {
        zh: "切换到「AI 6 平台首发文案」Tab，填入你的产品信息，一键生成 PH / Show HN / Reddit / X / V2EX / 即刻 专属文案。",
        en: "Switch to 'AI Launch Copy' to generate native posts for PH, Show HN, Reddit, X, V2EX & Jike.",
      },
      {
        zh: "按平台节奏分批发布：先发 V2EX（抽送 10 个兑换码）+ 即刻验证反馈，修完小 Bug 后再选周二–周四发 Product Hunt & Show HN。",
        en: "Stagger launches: start with V2EX/Jike/Reddit for quick bug fixes, then launch Tue–Thu on PH & Show HN.",
      },
      {
        zh: "发布后 2 小时内盯紧评论区，15 分钟内真诚回复每一条留言，把高赞问题沉淀到首页 FAQ。",
        en: "Stay active for 2 hours post-launch, reply within 15 minutes, and turn top questions into your FAQ.",
      },
    ],
    doneCriteria: {
      zh: "完成至少 4 个核心渠道的差异化原生首发，并回复全部早期评论。",
      en: "Published native launch posts on 4+ channels and replied to all early comments.",
    },
  },
  "gr-1": {
    steps: [
      {
        zh: "Web SEO：围绕你的产品写 3–5 篇高意图长尾页（如「[竞品] 替代方案」「免费 [某小工具]」），确保 H1、Meta、Sitemap 完整。",
        en: "Web SEO: ship 3–5 high-intent pages ('[Competitor] Alternative', free mini-tool) with clean H1/meta/sitemap.",
      },
      {
        zh: "iOS ASO：把 App 标题（30 字符）+ 副标题（30 字符）+ 100 字符关键词栏填满高搜索/中等竞争词，且做完 EN/ZH/JA/KO 本地化。",
        en: "iOS ASO: optimize 30-char title + subtitle + 100-char keywords across EN/ZH/JA/KO locales.",
      },
      {
        zh: "每周看一次 GSC 展示量最高但点击率低的词，顺手优化标题与首屏，形成 24 小时自然流量复利。",
        en: "Review GSC weekly for high-impression, low-CTR queries and refine titles to compound organic clicks.",
      },
    ],
    doneCriteria: {
      zh: "上线至少 3 个长尾 SEO 页面（或完成 4 国语言 ASO 元数据更新），GSC/App Store 开始出现自然搜索曝光。",
      en: "3+ SEO pages live (or 4-locale ASO shipped) with measurable organic search impressions.",
    },
  },
  "gr-2": {
    steps: [
      {
        zh: "只在用户完成一次核心成功体验后（例如导出成功、连续打卡 3 天）调用 `SKStoreReviewController`，绝不在刚打开 App 时弹窗。",
        en: "Trigger `SKStoreReviewController` only right after a user win — never on first app open.",
      },
      {
        zh: "在设置页放「意见反馈」入口，把不满意用户优先导流到邮件沟通，守住 4.8★ 评分。",
        en: "Offer a prominent in-app feedback email so unhappy users talk to you instead of leaving 1★ reviews.",
      },
      {
        zh: "付费墙放清晰 3 天/7 天免费试用 + 年付默认选中 + 显眼的「恢复购买」与隐私/条款链接，避免苹果 3.1.2 拒审。",
        en: "Include clear trial copy, annual default, visible Restore Purchases, and Privacy/Terms links to pass 3.1.2.",
      },
    ],
    doneCriteria: {
      zh: "好评弹窗触发时机优雅、订阅页符合 Apple 审核清单且顺利过审。",
      en: "Review prompt triggers on wins and paywall passes App Review cleanly.",
    },
  },
  "gr-3": {
    steps: [
      {
        zh: "按任务复杂度路由模型：高频生成/问答用 DeepSeek / Flash（单次成本 < ¥0.005），复杂推理才上旗舰模型。",
        en: "Route by task: use DeepSeek / Flash (<$0.001/call) for routine queries and reserve flagship models for complex tasks.",
      },
      {
        zh: "给所有 AI 接口强制设置 `max_tokens` 上限、每日免费配额（如 10 次/天）和 Pro 防刷软上限（如 100 次/天）。",
        en: "Enforce strict `max_tokens`, daily free quotas (e.g. 10/day), and Pro fair-use caps (e.g. 100/day).",
      },
      {
        zh: "把全站静态数据检索（Zero-API 搜索）做在前端/数据库，只把真正需要总结推理的请求发给 LLM，确保毛利率 > 80%。",
        en: "Keep instant search zero-API and only call LLMs for synthesis/reasoning to protect >80% gross margins.",
      },
    ],
    doneCriteria: {
      zh: "单用户月均 AI 成本低于客单价的 15%，且任何未登录请求均被 401 拦截。",
      en: "AI cost per user stays under 15% of ARPU and unauthenticated calls are blocked with 401.",
    },
  },
  "gr-4": {
    steps: [
      {
        zh: "在工作台连接 GitHub 与 Stripe（只读 Key），随时同步本周真实提交数与 MRR 曲线，沉淀可公开验证的个人履历。",
        en: "Connect GitHub & read-only Stripe in Studio to keep your shipped commits and verified MRR curve up to date.",
      },
      {
        zh: "固定每周五在 X / 即刻 发 1 条带真实产品截图的进展复盘（本周上线了什么 + 真实数字 + 1 条踩坑心得），持续沉淀个人 IP。",
        en: "Post 1 honest progress update every Friday on X/Jike (shipped + real metrics + 1 lesson learned).",
      },
      {
        zh: "给每一位退订或试用未转化用户发一封真人纯文本回访邮件，同时用简洁周报把一次性访客变成回头客。",
        en: "Send a plain-text check-in email to churned users and share concise weekly updates to turn visitors into repeat buyers.",
      },
    ],
    doneCriteria: {
      zh: "连续 4 周发布 Build in Public 周报，开始形成稳定的自然回访与私信合作。",
      en: "4 consecutive weekly digests published with steady organic return traffic.",
    },
  },
  "sc-1": {
    steps: [
      {
        zh: "确保项目暴露 `/api/health`（检测服务 + 数据库连通性），在 UptimeRobot 免费版添加 5 分钟探活 + 邮件告警。",
        en: "Expose `/api/health` (app + DB check) and wire a free 5-min UptimeRobot monitor with email alerts.",
      },
      {
        zh: "接入 Vercel Analytics 看流量来源；当用户量上来后接入 Sentry 免费版抓前端白屏与服务端堆栈。",
        en: "Enable Vercel Analytics for traffic and wire Sentry free tier once user volume grows.",
      },
      {
        zh: "在 Stripe 后台开启 Radar 3DS 风控，账单商户名写成你的产品域名（防用户误认盗刷发起拒付），保持争议率 < 0.75%。",
        en: "Enable Stripe Radar 3DS and set your statement descriptor to your domain to keep disputes < 0.75%.",
      },
    ],
    doneCriteria: {
      zh: "UptimeRobot 显示 100% Up、告警邮箱验证通过、Stripe 账单商户名清晰可读。",
      en: "UptimeRobot green at 100%, alert email verified, and Stripe statement descriptor set.",
    },
  },
  "sc-2": {
    steps: [
      {
        zh: "打开工作台绑定你的 Stripe / Creem / RevenueCat 只读 Key，生成带「Verified MRR」绿标的公开 CV 短链。",
        en: "Connect your read-only Stripe/Creem/RevenueCat key in Studio to publish your Verified MRR CV.",
      },
      {
        zh: "把 `indiehackers.cv/你的名字` 挂到 X 简介、GitHub Bio、V2EX 签名和每篇发帖底部，持续积累信任背书。",
        en: "Put `indiehackers.cv/you` in your X bio, GitHub profile, and launch posts to compound founder trust.",
      },
      {
        zh: "把多个小产品统一展示在你的个人履历矩阵中，用老产品给新产品互相导流。",
        en: "Showcase your full product portfolio on one CV and cross-promote new launches from existing apps.",
      },
    ],
    doneCriteria: {
      zh: "公开 CV 短链已上线，且已挂在至少 2 个你的主力社交主页简介里。",
      en: "Public Verified CV live and linked from at least 2 of your main social profiles.",
    },
  },
  "sc-3": {
    steps: [
      {
        zh: "每突破一个整数里程碑（首笔 $1、$500 MRR、$1k MRR、1,000 用户），立刻更新工作台 Verified MRR 曲线与动态徽章，截出真实数据图。",
        en: "Every milestone ($1, $500 MRR, $1k MRR, 1k users), refresh your Verified MRR curve & badge in Studio for proof.",
      },
      {
        zh: "把里程碑复盘写成一篇「我如何做到 X」的真实故事，投稿到本站案例库并同步分发到 X / 即刻 / 小红书。",
        en: "Write a candid 'How I reached X' breakdown, submit it to our Stories library, and syndicate on X/Jike/XHS.",
      },
      {
        zh: "复盘哪些渠道带来了最高 ROI 的付费客户，把下个月 80% 精力聚焦在表现最好的 1–2 个渠道。",
        en: "Audit which 1–2 channels drove the highest-LTV buyers and focus 80% of next month's effort there.",
      },
    ],
    doneCriteria: {
      zh: "至少发布 1 次带真实数据的里程碑复盘，并沉淀出你的主力增长飞轮。",
      en: "1+ data-backed milestone post published and top growth channel identified.",
    },
  },
  "sc-4": {
    steps: [
      {
        zh: "梳理过去 6–12 个月的净收入（MRR/利润）、自然流量占比、技术栈文档与每周维护耗时（目标 < 3h/周）。",
        en: "Document 6–12 months of MRR/profit, organic traffic share, tech stack handoff, and weekly ops hours (<3h/wk).",
      },
      {
        zh: "把带 Verified MRR 与 6 个月趋势的 `indiehackers.cv` 主页作为可信尽调链接，按 2.5x–4x 年利润在 Acquire.com / Flippa 或直接对接潜在买家。",
        en: "Share your Verified MRR `indiehackers.cv` profile as proof of revenue when pitching buyers on Acquire.com / Flippa at 2.5x–4x annual profit.",
      },
      {
        zh: "使用 Escrow.com 等第三方托管完成代码、域名与 Stripe 账号交割，安全落袋为安开启下一个更大项目。",
        en: "Use Escrow.com for safe transfer of code, domain, and billing accounts, then fund your next venture.",
      },
    ],
    doneCriteria: {
      zh: "项目具备随时可交割的财务与文档透明度，且收入曲线已在个人 CV 上完成验真。",
      en: "Transfer-ready financials/docs prepared with verified revenue live on your CV.",
    },
  },
};
