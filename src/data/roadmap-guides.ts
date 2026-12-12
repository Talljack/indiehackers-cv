import type { BilingualText } from "@/data/indie-toolkit";

export interface GuideComparison {
  badTitle: BilingualText;
  badBody: BilingualText;
  goodTitle: BilingualText;
  goodBody: BilingualText;
}

export interface GuideTemplate {
  title: BilingualText;
  lang?: string;
  content: string;
}

export interface GuideSection {
  heading: BilingualText;
  body: BilingualText;
  bullets?: BilingualText[];
}

export interface RoadmapGuide {
  slug: string;
  stageLevel: string;
  stageBadge: BilingualText;
  taskIds: string[];
  readTimeMin: number;
  title: BilingualText;
  subtitle: BilingualText;
  keyMetrics: { label: BilingualText; value: string }[];
  whyBeginnersFail: BilingualText;
  sections: GuideSection[];
  comparison: GuideComparison;
  templates: GuideTemplate[];
  passChecklist: BilingualText[];
  relatedAction?: {
    href: string;
    label: BilingualText;
  };
}

export const ROADMAP_GUIDES_PART_1: RoadmapGuide[] = [
  {
    slug: "find-profitable-indie-niches",
    stageLevel: "Lv.1",
    stageBadge: { zh: "阶段 1 · 选品与找方向", en: "Stage 1 · Ideation" },
    taskIds: ["val-1", "val-2"],
    readTimeMin: 6,
    title: {
      zh: "写代码前先找能赚钱的细分痛点：10 案例拆解法与分发优先",
      en: "Find a Paying Niche Before Coding: 10-Case Teardown & Distribution-First",
    },
    subtitle: {
      zh: "为什么 90% 独立开发者做了 3 个月收入 $0？手把手教你用 1 张表拆解 $1k–$20k/mo 真实项目，并在写第一行代码前锁定前 10 个付费用户在哪。",
      en: "Why 90% of indie apps make $0 after 3 months — and how to teardown $1k–$20k/mo products and lock in your first 10 buyers before writing code.",
    },
    keyMetrics: [
      { label: { zh: "最适合单人复制区间", en: "Solo Sweet Spot" }, value: "$1k–$20k/mo" },
      { label: { zh: "调研耗时上限", en: "Research Cap" }, value: "2–3 Days" },
      { label: { zh: "上线前必备渠道", en: "Distribution Locked" }, value: "≥ 1 Concrete Channel" },
    ],
    whyBeginnersFail: {
      zh: "新手最大的幻觉是「只要我把产品做得很精致，上线自然会有人付费」。AI 编程时代写代码已经不值钱，真正稀缺的是「精准痛点 + 可重复的分发渠道」。最容易阵亡的三类项目：双边撮合市场（先有鸡还是先有蛋）、纯免费娱乐小工具（没人愿付费）、只做给其他程序员看的同温层工具（极度内卷）。",
      en: "The #1 beginner trap is 'if I build it nicely, users will pay.' In the AI coding era, code is cheap — distribution is the moat. The 3 deadliest beginner traps: two-sided marketplaces, pure free utilities, and overcrowded 'tools for indie hackers.'",
    },
    sections: [
      {
        heading: { zh: "第一步：建一张 10 行「真实赚钱项目拆解表」", en: "Step 1: Build a 10-Row Profitable Product Teardown" },
        body: {
          zh: "打开本站首页的赚钱项目库，专门挑选 MRR 在 $1k–$20k/mo 之间的单人项目（避开靠百万粉丝大 V 带货的案例）。每个项目只记 4 个核心字段：",
          en: "Open our Projects directory and filter for solo products in the $1k–$20k/mo band (skip influencer-driven outliers). Log 4 columns per product:",
        },
        bullets: [
          { zh: "① 付费人群是谁（越具体越好，如「独立摄影师 / 特斯拉车主 / 跨境亚马逊卖家」而不是「所有人」）", en: "1) Exact buyer persona (e.g. 'wedding photographers', 'Tesla owners', not 'everyone')" },
          { zh: "② 怎么收费（月订阅 $19+？年付 $49？还是按次买断？客单价太低很难养活自己）", en: "2) Pricing model ($19+/mo SaaS, $49/yr iOS, or one-time pack)" },
          { zh: "③ 流量从哪来（靠 Google 长尾词？App Store 搜索？还是 Reddit 垂直板块？）", en: "3) Traffic engine (Google SEO, App Store ASO, or niche subreddits)" },
          { zh: "④ 我能不能 14 天做出 80% 核心功能且在某个切口做得更爽？", en: "4) Can I ship 80% of the core loop in 14 days with a sharper UX?" },
        ],
      },
      {
        heading: { zh: "第二步：用「分发优先」测试你的候选点子", en: "Step 2: Run the Distribution-First Stress Test" },
        body: {
          zh: "在写第一行代码前，强迫自己回答：『如果明天产品上线了，我把链接发到哪里，能立刻被 100 个正在为此头疼的人看到？』如果答案是「发个朋友圈 / 发 Product Hunt 碰运气」，说明分发路径没想通。",
          en: "Before writing line 1 of code, answer: 'Where can I put this link tomorrow so 100 people with this exact pain see it immediately?' If the answer is 'post on PH and pray', you don't have distribution yet.",
        },
        bullets: [
          { zh: "Web SaaS 合格答案：明确列出 5 个 Google 长尾词（如 `pdf to excel bank statement`）+ 2 个允许工具讨论的 Subreddit", en: "Web pass: 5 specific Google long-tail keywords + 2 active subreddits" },
          { zh: "iOS App 合格答案：在 App Store 搜出 3 个月搜量高但前 5 名 App 评分 <4.2★ 或界面停留在 5 年前的关键词", en: "iOS pass: 3 App Store keywords where top results have <4.2★ ratings or outdated UI" },
        ],
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 新手翻车选题", en: "❌ Beginner Trap Idea" },
      badBody: {
        zh: "「我要做一个 AI 全能助手 / 待办清单 App，功能比 Notion 更全，先免费积累 10 万用户再想怎么变现，推广靠上线后发小红书和 Product Hunt。」—— 痛点泛、巨头林立、毫无付费紧迫感。",
        en: "'An all-in-one AI workspace better than Notion, free forever until 100k users, marketing via PH.' — vague pain, brutal incumbents, zero urgency to pay.",
      },
      goodTitle: { zh: "✅ 老手赚钱选题", en: "✅ Profitable Indie Niche" },
      goodBody: {
        zh: "「专门给外贸/自由职业者用的发票与汇率对账小工具，解决 Stripe/PayPal 导出账单手动改格式太慢的痛点；定价 $19/月，流量靠 Google 搜索 `stripe invoice pdf template` + Reddit r/freelance 真实答疑。」",
        en: "'A focused Stripe/PayPal invoice PDF & FX reconciliation tool for freelancers; $19/mo, acquired via Google SEO for `stripe invoice pdf template` and helpful r/freelance replies.'",
      },
    },
    templates: [
      {
        title: { zh: "可直接复制的「选品 4 维打分表」模板（Markdown）", en: "Copyable 4-Dimension Niche Scorecard (Markdown)" },
        lang: "markdown",
        content: `| 候选点子 | 付费人群是谁 | 竞品月价 | 前10个用户在哪找 | 14天能否MVP | 结论 |
|---|---|---|---|---|---|
| 例：iOS 英语影子跟读 | 备考雅思/口语打工人 | $9.9/月 | 小红书口语痛点帖 + ASO | 能 | ✅ 立即验证 |
| 你的点子 1 | | | | | |
| 你的点子 2 | | | | | |`,
      },
    ],
    passChecklist: [
      { zh: "已拆解至少 10 个 $1k–$20k/mo 真实赚钱独立项目", en: "Completed 10 teardowns of real $1k–$20k/mo solo products" },
      { zh: "明确写出你的目标付费用户画像（非泛泛的「年轻人/打工人」）", en: "Defined a concrete paying buyer persona" },
      { zh: "写出了至少 1 个具体的精准获客渠道（具体社区/搜索词/ASO 词）", en: "Locked in 1 concrete distribution channel before writing code" },
    ],
    relatedAction: { href: "/#directory", label: { zh: "去首页逛真实赚钱项目库", en: "Browse Profitable Projects" } },
  },
  {
    slug: "reddit-appstore-pain-mining",
    stageLevel: "Lv.1",
    stageBadge: { zh: "阶段 1 · 痛点挖掘与需求验证", en: "Stage 1 · Validation" },
    taskIds: ["val-3", "val-4"],
    readTimeMin: 7,
    title: {
      zh: "从 Reddit / App Store 1–3 星差评挖真实痛点 + 48 小时低成本验证",
      en: "Mine 1–3★ Reviews on Reddit & App Store + 48-Hour Validation",
    },
    subtitle: {
      zh: "别问朋友「你觉得我这个点子好不好」——朋友只会礼貌夸你。真正的需求藏在别人付费产品底下的 1–3 星差评里。",
      en: "Never ask friends 'do you like my idea?' Real demand hides inside 1–3★ complaints of products people already pay for.",
    },
    keyMetrics: [
      { label: { zh: "差评样本目标", en: "Complaints Target" }, value: "15+ Verbatim" },
      { label: { zh: "预约页合格转化", en: "Waitlist Conversion" }, value: "≥ 8–12%" },
      { label: { zh: "验证周期", en: "Validation Time" }, value: "48 Hours" },
    ],
    whyBeginnersFail: {
      zh: "新手常犯两个错：① 在真空里拍脑袋想功能，写完才发现没人搜；② 发问卷问别人「上线了你会用吗」，得到 50 个「会呀很棒」，真到上线收费 $9 时一个都不付。真正有效的验证标准只有「行为承诺」：留邮箱、约演示、或付早鸟定金。",
      en: "Beginners either invent features in a vacuum or trust polite 'I'd totally use that!' survey answers. Only behavioral commitment counts: email signups, booked calls, or pre-orders.",
    },
    sections: [
      {
        heading: { zh: "第一步：30 分钟批量挖出竞品 1–3 星真实差评", en: "Step 1: Mine 1–3★ Competitor Reviews in 30 Minutes" },
        body: {
          zh: "直接在 Google 使用下方 `site:reddit.com` 高级搜索指令，或者去 App Store / G2 / Chrome 商店看头部付费竞品的 2–3 星评论（1 星常是情绪宣泄，2–3 星往往写出最精准的功能缺口）。",
          en: "Run the Google search dorks below or inspect 2–3★ reviews on the App Store / G2 / Chrome Web Store — 2–3★ reviewers explain the exact missing feature.",
        },
        bullets: [
          { zh: "重点抓 3 类高频抱怨：①「太贵/强制绑大套餐」②「太臃肿，我就想要其中 1 个功能」③「不支持导出 / 中文 / 某平台同步」", en: "Hunt for 3 goldmines: overpriced bundles, bloated UX for a simple job, and missing export/sync/localization" },
          { zh: "原封不动复制用户的原话——这些原话直接就是你落地页 H1 大标题的最好文案！", en: "Copy users' exact words verbatim — they make the highest-converting landing page headlines" },
        ],
      },
      {
        heading: { zh: "第二步：48 小时做出最小验证页（Landing Page / Smoke Test）", en: "Step 2: Ship a 48-Hour Smoke Test Page" },
        body: {
          zh: "别先写后端数据库！用 1 个晚上做一个干净的展示页：首屏放「直击痛点的大标题 + 3 张核心界面图/原型图 + 定价说明 + 邮箱预约/早鸟预售按钮」，放到目标社区测试真实点击与留资率。",
          en: "Skip the backend! Ship a clean 1-page site with pain-point headline + 3 UI mockups + clear pricing + waitlist/pre-order CTA, then share it in 2 target communities.",
        },
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 无效验证问法", en: "❌ Useless Validation Question" },
      badBody: {
        zh: "「大家好，我打算做一个更简洁的记账 App，大家觉得怎么样？如果上线你们会下载吗？」—— 90% 的人会礼貌说好，但你完全不知道他们愿不愿意掏钱。",
        en: "'Hey everyone, I'm thinking of building a cleaner budgeting app. Would you use it?' — Polite yeses, zero buying signal.",
      },
      goodTitle: { zh: "✅ 高信号验证做法", en: "✅ High-Signal Validation" },
      goodBody: {
        zh: "「看到很多车主吐槽官方导出行程表太难用，我花周末做了个 1 键导出 PDF 报销单的小工具（附 30 秒动图）。首批开放 20 个早鸟名额 $9 终身版，想试用的留言或直接进链接预约。」—— 有真实点击、留邮或付费才开工。",
        en: "'Many drivers complained exporting mileage PDFs takes forever. I built a 1-click tool over the weekend (30s GIF). Opening 20 early-bird spots at $9 lifetime — grab yours here.'",
      },
    },
    templates: [
      {
        title: { zh: "Google 精准挖痛点 3 条搜索指令（直接替换引号词）", en: "3 Google Pain-Mining Search Queries" },
        lang: "text",
        content: `1) 找讨厌现有竞品的人：
site:reddit.com ("alternative to" OR "switching from" OR "too expensive") "Notion"

2) 找愿意花钱买现成工具的人：
site:reddit.com ("is there a tool" OR "would pay for" OR "looking for an app") "invoice"

3) 找 Chrome 商店 / App Store 差评切口：
site:apps.apple.com "used to love" OR "subscription is too expensive" "your category"`,
      },
    ],
    passChecklist: [
      { zh: "已整理出 ≥15 条竞品真实差评原话", en: "Collected 15+ verbatim competitor complaints" },
      { zh: "48 小时内上线了带清晰定位与预约/预售入口的验证页", en: "Shipped a 48h landing page with waitlist or pre-sale CTA" },
      { zh: "拿到 ≥20 个真实预约邮箱或首批早鸟付费意向", en: "Secured 20+ real waitlist signups or first pre-orders" },
    ],
    relatedAction: { href: "/launch", label: { zh: "去多平台宣传图工坊做验证页首图", en: "Make Validation Hero Poster" } },
  },
  {
    slug: "indie-tech-stack-boilerplate",
    stageLevel: "Lv.2",
    stageBadge: { zh: "阶段 2 · 极速构建与 UI 质感", en: "Stage 2 · Build Fast" },
    taskIds: ["bld-1", "bld-2"],
    readTimeMin: 6,
    title: {
      zh: "一人抵一个团队：固定主力技术栈与高级感 UI 铁律",
      en: "Ship Solo at Team Speed: Default Tech Stack & Clean UI Rules",
    },
    subtitle: {
      zh: "独立开发不是技术选型大赛。把 Web / iOS 主力栈和 UI 规范固定下来，让你第 2 个、第 3 个产品 7 天就能上线收钱。",
      en: "Indie hacking isn't a framework contest. Standardize your stack and UI craft so your 2nd and 3rd products launch in 7 days.",
    },
    keyMetrics: [
      { label: { zh: "MVP 死线", en: "MVP Deadline" }, value: "≤ 14 Days" },
      { label: { zh: "起步月固定成本", en: "Starting Infra Cost" }, value: "$0/mo" },
      { label: { zh: "移动端必测宽度", en: "Mobile QA Width" }, value: "390px" },
    ],
    whyBeginnersFail: {
      zh: "新手做每个新项目都想顺便学一个新框架（今天 Go 微服务、明天 Rust、后天自建 K8s），结果 1 个月过去了登录注册还没写完，热情彻底耗光。另一类常见翻车是 UI 堆满五颜六色的渐变、拥挤的文字按钮、手机端顶栏溢出，导致海外付费用户一眼觉得像诈骗站。",
      en: "Beginners treat every side project as a chance to learn Kubernetes or rewrite auth from scratch — burning out before launch. Or they ship cluttered, mobile-broken UIs that kill buyer trust.",
    },
    sections: [
      {
        heading: { zh: "Web & iOS 两套零废话默认栈", en: "Two Zero-Fluff Default Stacks (Web & iOS)" },
        body: {
          zh: "这两套栈在 0–10,000 用户区间几乎零运维、免费档极慷慨、且 AI 编程工具（Cursor / Claude Code）对其代码生成准确率最高：",
          en: "Both stacks cost $0/mo to start, require zero DevOps up to 10k users, and have the highest AI coding accuracy:",
        },
        bullets: [
          { zh: "Web SaaS：Next.js (App Router) + Tailwind CSS + shadcn/ui + Supabase (Auth/DB/Storage) + Vercel + Resend + Stripe/Creem", en: "Web SaaS: Next.js + Tailwind + shadcn/ui + Supabase + Vercel + Resend + Stripe/Creem" },
          { zh: "iOS 独立 App：SwiftUI + SwiftData / CloudKit + StoreKit 2 (或 RevenueCat) + SF Symbols 原生图标", en: "iOS Indie App: SwiftUI + SwiftData/CloudKit + StoreKit 2 (or RevenueCat) + SF Symbols" },
        ],
      },
      {
        heading: { zh: "让产品一眼像「成熟商业软件」的 4 条 UI 铁律", en: "4 UI Rules That Make Solo Apps Look Funded" },
        body: {
          zh: "不需要请设计师，死守这 4 条就能打败 80% 独立项目：",
          en: "Follow these 4 rules to beat 80% of indie UIs without hiring a designer:",
        },
        bullets: [
          { zh: "克制配色：1 个品牌主强调色（如翡翠绿/琥珀黄）+ 黑白灰中性色，绝不同屏出现 5 种高饱和彩块", en: "1 brand accent color + crisp neutrals; never mix 5 loud colors on one screen" },
          { zh: "图标优先按钮：关闭、复制、搜索、切换主题、返回等无歧义操作统一用图标按钮 + aria-label，不堆砌冗长文字按钮", en: "Icon-first buttons with aria-labels for obvious actions (close, copy, search, theme)" },
          { zh: "顶部导航 ≤ 4 项：核心入口一目了然，手机端（390px）自动折叠到抽屉菜单，绝不横向溢出", en: "Top nav ≤ 4 links; collapse cleanly into a mobile drawer on 390px screens" },
          { zh: "浅色/深色双模式对比度自查：确保所有弹窗、输入框、标签在浅色模式下没有白字配浅底", en: "Check light & dark mode contrast on every modal, input, and badge" },
        ],
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 过度设计架构", en: "❌ Over-Engineered Stack" },
      badBody: {
        zh: "自己租 VPS 配 Docker + Nginx + 自写 JWT 刷新 + 手写邮件队列 + 自己画 50 个按钮组件 → 写了 45 天，还没上线就被竞品抢先。",
        en: "Self-hosted VPS + Docker + custom JWT + custom email queue + hand-coded UI library → 45 days spent, still $0 revenue.",
      },
      goodTitle: { zh: "✅ 独立开发极速架构", en: "✅ Indie Shipping Stack" },
      goodBody: {
        zh: "Next.js + Supabase + Vercel + shadcn/ui 一把梭，第 1 天就有登录、数据库和 HTTPS 域名，把 90% 精力全花在「核心差异化功能 + 获客」上。",
        en: "Next.js + Supabase + Vercel + shadcn/ui — live HTTPS URL + auth + DB on Day 1; 90% of time spent on core value & distribution.",
      },
    },
    templates: [
      {
        title: { zh: "新 Web SaaS 5 分钟初始化命令", en: "5-Minute New Web SaaS Bootstrap" },
        lang: "bash",
        content: `npx create-next-app@latest my-saas --typescript --tailwind --eslint --app --src-dir
cd my-saas
npx shadcn@latest init
npm install @supabase/supabase-js @supabase/ssr stripe resend zod lucide-react`,
      },
    ],
    passChecklist: [
      { zh: "已固定 1 套自己的 Web 或 iOS 主力模板仓库", en: "Standardized on 1 reusable Web or iOS starter repo" },
      { zh: "在 390px 手机端和浅色/深色双模式下检查通过，无横向溢出", en: "Verified 390px mobile + light/dark mode with zero horizontal overflow" },
      { zh: "14 天内将核心闭环部署到线上公开域名", en: "Deployed core loop to a live public domain within 14 days" },
    ],
    relatedAction: { href: "/launch", label: { zh: "去工具箱查看完整推荐工具栈", en: "View Full Recommended Stack" } },
  },
  {
    slug: "ai-coding-skills-and-security",
    stageLevel: "Lv.2",
    stageBadge: { zh: "阶段 2 · Skills 与安全防白嫖", en: "Stage 2 · Skills & Security" },
    taskIds: ["bld-3", "bld-4"],
    readTimeMin: 7,
    title: {
      zh: "用 Agent Skills 复利提速 + 上线前必做的鉴权/RLS/防白嫖安全加固",
      en: "Compound Speed with Agent Skills + Pre-Launch Auth, RLS & Anti-Abuse",
    },
    subtitle: {
      zh: "上线第一天就被脚本刷爆 AI 账单、或者被人 F12 改接口免费白嫖 Pro？这份可直接复制的安全加固模板帮你在 15 分钟内堵死所有高危漏洞。",
      en: "Don't wake up to a $500 API bill or F12 self-upgraded Pro accounts. Copy these battle-tested guards to lock down your app in 15 minutes.",
    },
    keyMetrics: [
      { label: { zh: "AI 接口未登录响应", en: "Unauth AI Response" }, value: "HTTP 401" },
      { label: { zh: "特权字段保护", en: "Billing Column Lock" }, value: "Postgres Trigger" },
      { label: { zh: "密钥泄露容忍度", en: "Secret Exposure" }, value: "0 in Git/Logs" },
    ],
    whyBeginnersFail: {
      zh: "很多 AI 写出来的 Next.js/Supabase 代码只管「能跑」，不管安全：比如 `/api/ai/*` 不校验登录直接调 OpenAI/DeepSeek、Supabase `profiles` 表允许用户 `UPDATE` 自己的整行数据（黑客用一行 JS 把自己 `plan` 改成 `'lifetime'`）、以及把 `sk_live_` 密钥提交到 Git 或打印在终端里。",
      en: "AI-generated boilerplate often omits real security: unauthenticated `/api/ai/*` routes, wide-open Supabase `UPDATE` policies letting users set `plan = 'lifetime'`, and leaked `.env` keys.",
    },
    sections: [
      {
        heading: { zh: "第一步：把踩过的坑沉淀成可复用的 SKILL.md / AGENTS.md", en: "Step 1: Codify Lessons into Reusable SKILL.md / AGENTS.md" },
        body: {
          zh: "在仓库根目录维护一个精简的 `AGENTS.md`（或配置 UI 设计、SEO、Debug、发布 4 类 Skills），每次遇到新坑写进 1 条规则，AI 写代码的质量会越用越稳。",
          en: "Maintain a crisp `AGENTS.md` (plus UI, SEO, debugging & release Skills). Every production lesson becomes a permanent guardrail.",
        },
      },
      {
        heading: { zh: "第二步：上线前必查的 4 道安全防线", en: "Step 2: 4 Mandatory Pre-Launch Security Defenses" },
        body: {
          zh: "把下面 4 条当成每次上线前的硬性闸门：",
          en: "Treat these 4 checks as non-negotiable release gates:",
        },
        bullets: [
          { zh: "① 所有 AI / 写入型接口首行强制调用 `supabase.auth.getUser()`，未登录直接返回 `401`", en: "1) Every AI & write route checks `supabase.auth.getUser()` first and returns `401`" },
          { zh: "② 在 Supabase 用 Postgres `BEFORE UPDATE` 触发器锁死 `plan`、`stripe_customer_id` 等计费字段，仅允许 `service_role`（Webhook）修改", en: "2) Lock `plan` & billing columns with a Postgres trigger so only `service_role` webhooks can modify them" },
          { zh: "③ 凡是接收用户 URL 去抓取的接口，必须做 SSRF 校验（拦截 `localhost`、`127.0.0.1`、`169.254.169.254` 等内网段）", en: "3) Validate any user-supplied URL against private IPs / metadata endpoints (anti-SSRF)" },
          { zh: "④ 配置 `middleware.ts` 刷新 Supabase Session Cookie，绝不把 `sk_live_` / `service_role` 暴露给任何 `NEXT_PUBLIC_` 变量", en: "4) Refresh sessions in `middleware.ts` and never expose secret keys in `NEXT_PUBLIC_*`" },
        ],
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 高危裸奔写法", en: "❌ Vulnerable Boilerplate" },
      badBody: {
        zh: "前端传 `{ userId, isPro: true }` 给接口，后端直接信了；`/api/generate` 不查登录，任何人用 curl 循环 1 万次直接刷干你的 API 余额。",
        en: "Trusting `isPro: true` from client JSON and leaving `/api/generate` open without auth — one curl loop drains your entire API credit.",
      },
      goodTitle: { zh: "✅ 生产级防白嫖写法", en: "✅ Production-Hardened Pattern" },
      goodBody: {
        zh: "服务端通过 `auth.getUser()` 拿真实 `user.id` → 查库确认 `plan` → 校验今日配额（Free 10 次 / Pro 软上限 100 次）→ 数据库触发器锁死 `plan` 列，前端根本改不动。",
        en: "Resolve `user.id` server-side via `auth.getUser()` → read `plan` from DB → enforce daily quota → lock `plan` column via Postgres trigger.",
      },
    },
    templates: [
      {
        title: { zh: "Supabase 锁死会员字段防篡改 SQL（直接粘贴执行）", en: "Supabase Postgres Trigger to Lock Billing Columns" },
        lang: "sql",
        content: `CREATE OR REPLACE FUNCTION public.protect_privileged_profile_columns()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
  IF auth.role() <> 'service_role' THEN
    NEW.plan := OLD.plan;
    NEW.pro_expires_at := OLD.pro_expires_at;
    NEW.stripe_customer_id := OLD.stripe_customer_id;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_protect_profile_billing ON public.profiles;
CREATE TRIGGER trg_protect_profile_billing
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_privileged_profile_columns();`,
      },
    ],
    passChecklist: [
      { zh: "未登录 `curl` 所有 AI / 写入接口均返回 `401`", en: "Unauthenticated `curl` to all AI & write routes returns `401`" },
      { zh: "Supabase 计费字段已加 Postgres 触发器锁死", en: "Billing columns locked by Postgres trigger in Supabase" },
      { zh: "全仓库搜索无明文 `sk_live_` / `service_role` 密钥", en: "Zero plaintext secret keys in Git history or client bundles" },
    ],
    relatedAction: { href: "/launch", label: { zh: "去工具箱查看推荐 Agent Skills", en: "Browse Recommended Agent Skills" } },
  },
  {
    slug: "global-payments-stripe-creem-iap",
    stageLevel: "Lv.3",
    stageBadge: { zh: "阶段 3 · 出海收款全链路", en: "Stage 3 · Global Payments" },
    taskIds: ["mon-1", "mon-4"],
    readTimeMin: 8,
    title: {
      zh: "无海外公司也能收美金：Creem / Paddle vs Stripe + 真实 $1 全链路验收",
      en: "Accept Global USD Payments: MoR (Creem/Paddle) vs Stripe + Live $1 Test",
    },
    subtitle: {
      zh: "出海独立开发者最卡脖子的就是收款和税务。一文讲清不同主体怎么选通道，以及上线前如何用 $1 跑通 Checkout → Webhook → 自动开通 Pro 全链路。",
      en: "How to pick the right payment rail with or without a US/HK entity, plus the exact $1 live test to verify Checkout → Webhook → Pro unlock.",
    },
    keyMetrics: [
      { label: { zh: "无海外公司首选", en: "No Entity Needed" }, value: "Creem / Paddle" },
      { label: { zh: "Stripe 标准费率", en: "Stripe Fee" }, value: "2.9% + $0.30" },
      { label: { zh: "iOS 数字商品", en: "iOS Digital" }, value: "StoreKit 2 (15%)" },
    ],
    whyBeginnersFail: {
      zh: "最常见的两个惨剧：① 没海外公司却折腾半个月找黑中介办 Stripe，收了两笔钱就被风控封号冻结资金；② 只在本地 Test Mode 测过支付，上线后生产环境忘了配 `STRIPE_WEBHOOK_SECRET`，用户付了钱却没开通 Pro，第二天直接发起拒付。",
      en: "Two classic disasters: risking a grey-market Stripe account that gets frozen after 2 sales, or only testing in sandbox and forgetting live Webhook secrets so paying users never get unlocked.",
    },
    sections: [
      {
        heading: { zh: "第一步：按你的主体情况直接对号入座选通道", en: "Step 1: Pick the Right Rail for Your Entity" },
        body: {
          zh: "不用纠结，照这张决策树 1 分钟选定：",
          en: "Don't overthink it — follow this 1-minute decision tree:",
        },
        bullets: [
          { zh: "国内个人 / 无海外公司 → 选 MoR（Creem / LemonSqueezy / Paddle）：他们做名义商户代缴全球 VAT，直接支持微信/支付宝/卡/提现回国，费率约 3.9%–5%+$0.50", en: "No US/HK company → MoR (Creem / LemonSqueezy / Paddle): handles global VAT automatically, ~3.9%–5%+$0.50" },
          { zh: "已有美国 LLC / 香港公司 → 选 Stripe：费率最低（2.9%+$0.30）、支持自定义动态价格、Billing Portal 体验最好", en: "US LLC / HK company → Stripe: lowest fees (2.9%+$0.30) & best Billing Portal UX" },
          { zh: "iOS App 数字订阅 → 必选原生 StoreKit 2 / RevenueCat，记得立刻申请 Apple Small Business Program 把抽成从 30% 降到 15%", en: "iOS digital subscriptions → StoreKit 2 / RevenueCat + apply for Apple Small Business Program (15% fee)" },
        ],
      },
      {
        heading: { zh: "第二步：上线前必跑 1 笔「真实生产环境全链路测试」", en: "Step 2: Run 1 Real Live Production Checkout Test" },
        body: {
          zh: "千万别跳过这一步！哪怕你在本地测了 100 遍，生产环境域名、HTTPS 跳转和 Webhook 签名密钥都可能和本地不同：",
          en: "Never skip this! Production domains, redirects, and live webhook signing secrets differ from localhost:",
        },
        bullets: [
          { zh: "① 在 Stripe Dashboard → Coupons 创建一个 90% 或 100% 折扣码（或者直接用自己的卡付一笔小额订单）", en: "1) Create a live coupon in Stripe (or pay $1 with your own card)" },
          { zh: "② 在正式域名完成结账 → 打开 Stripe Developers → Webhooks，确认 `checkout.session.completed` 返回 `200 OK`", en: "2) Complete checkout on your live domain → verify `checkout.session.completed` returned `200 OK`" },
          { zh: "③ 刷新站点确认账号已自动变 Pro、收据邮件已送达，再点「管理订阅」确认能打开 Billing Portal，最后给自己全额退款", en: "3) Confirm Pro unlock + receipt email + Billing Portal access, then refund your test payment" },
        ],
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 危险收款操作", en: "❌ Risky Payment Setup" },
      badBody: {
        zh: "在前端 success 页面 `?upgraded=true` 直接把用户改成 Pro（任何人手敲网址就免费变会员）；生产环境没配 Webhook 验签。",
        en: "Unlocking Pro on client redirect `?upgraded=true` (anyone can visit the URL for free!) and skipping webhook signature verification.",
      },
      goodTitle: { zh: "✅ 标准商业级收款", en: "✅ Production Payment Flow" },
      goodBody: {
        zh: "结账传 `metadata: { userId, sku }` → 仅在服务端 `/api/webhooks/stripe` 通过 `stripe.webhooks.constructEvent` 验签成功后，用 `service_role` 写入数据库并发送收据邮件。",
        en: "Pass `metadata: { userId, sku }` → verify signature via `stripe.webhooks.constructEvent` → update DB with `service_role` and email receipt.",
      },
    },
    templates: [
      {
        title: { zh: "Stripe Webhook 必监听的 4 个核心事件清单", en: "4 Essential Stripe Webhook Events to Subscribe" },
        lang: "text",
        content: `1. checkout.session.completed       -> 首次付款/买断成功，开通 Pro / Lifetime
2. customer.subscription.updated    -> 续费/升降级，更新 pro_expires_at
3. customer.subscription.deleted    -> 取消到期，降级回 free
4. invoice.payment_failed           -> 扣款失败，提醒用户更新银行卡`,
      },
    ],
    passChecklist: [
      { zh: "选定合规收款通道并完成正式环境密钥配置", en: "Approved live payment rail configured in Vercel Env" },
      { zh: "已走完 1 笔真实线上支付 → Webhook 200 → 自动开通 → 退款测试", en: "Completed 1 real live checkout → webhook 200 → unlock → refund cycle" },
      { zh: "账单商户名（Statement Descriptor）已改成你的产品域名防误认拒付", en: "Set Statement Descriptor to your product domain to prevent confusion disputes" },
    ],
    relatedAction: { href: "/launch", label: { zh: "去工具箱看 5 大收款通道详细横评", en: "Compare All 5 Payment Rails" } },
  },
  {
    slug: "indie-pricing-and-compliance",
    stageLevel: "Lv.3",
    stageBadge: { zh: "阶段 3 · 定价心理学与合规", en: "Stage 3 · Pricing & Legal" },
    taskIds: ["mon-2", "mon-3"],
    readTimeMin: 6,
    title: {
      zh: "独立开发定价策略（冷启动买断 + 订阅锚定）与必做合规清单",
      en: "Indie Pricing Psychology (Subscriptions + Lifetime) & Legal Checklist",
    },
    subtitle: {
      zh: "定价过低招来最难缠的用户，定价太高冷启动零转化。掌握 3 档定价结构 + 支付通道与 App Store 必查的 5 项合规页面。",
      en: "Underpricing attracts high-churn users; overpricing stalls cold starts. Master the 3-tier indie pricing model and the 5 mandatory legal checks.",
    },
    keyMetrics: [
      { label: { zh: "最佳档位数量", en: "Optimal Tiers" }, value: "3 Tiers" },
      { label: { zh: "年付折扣锚点", en: "Annual Discount" }, value: "30%–40% Off" },
      { label: { zh: "合规必备页", en: "Required Legal Pages" }, value: "Privacy / Terms / Refund" },
    ],
    whyBeginnersFail: {
      zh: "新手要么不敢收费（全免费结果养不起服务器），要么直接照抄大厂定 $99/月结果冷启动一个月 0 单；还有很多人上线被 Stripe/Paddle/Apple 拒审，原因仅仅是网站页脚少了退款政策或用户注销账号按钮。",
      en: "Beginners either give everything away for free or copy enterprise pricing with zero trust. Many also get rejected by Stripe/Paddle/Apple simply for missing Refund policies or Account Deletion.",
    },
    sections: [
      {
        heading: { zh: "冷启动期最容易出单的 3 档定价模型", en: "The Highest-Converting 3-Tier Cold-Start Model" },
        body: {
          zh: "结合个人开发者品牌信任度还在建立的现实，推荐采用「大方免费 + 合理订阅 + 限量早鸟买断」组合：",
          en: "While building brand trust, combine a generous Free hook + clean Pro subscription + capped Early Bird Lifetime:",
        },
        bullets: [
          { zh: "Free ($0)：让用户零门槛体验到核心价值，靠口碑和分享裂变", en: "Free ($0): zero-friction core value that drives word-of-mouth" },
          { zh: "Pro 月付 / 年付（年付省 35%）：把高频用量、AI 无限次、自定义域名/去水印等商业权益放进 Pro", en: "Pro Monthly / Yearly (35% off): gate volume, unlimited AI, custom domain & white-label" },
          { zh: "早鸟终身买断（前 100 名，定价≈年付价）：独立开发者极度反感新订阅，买断能帮你最快拿到前 30–50 个付费种子客户", en: "Early Bird Lifetime (first 100, priced near Yearly): indie buyers hate new subscriptions — Lifetime converts fastest" },
        ],
      },
      {
        heading: { zh: "支付通道 & Apple 审核必查的 5 项合规底线", en: "5 Non-Negotiable Compliance Checks for Stripe & Apple" },
        body: {
          zh: "花 30 分钟一次性补齐，永久省去审核打回：",
          en: "Spend 30 minutes shipping all 5 once to avoid endless review rejections:",
        },
        bullets: [
          { zh: "① `/privacy`（隐私政策，写明收集了邮箱/基础统计及第三方如 Stripe/Supabase）", en: "1) `/privacy` (disclose email, analytics, Stripe/Supabase)" },
          { zh: "② `/terms`（服务条款）与 ③ `/refund`（明确 7 天或 14 天无理由退款政策，大幅降低拒付率）", en: "2) `/terms` & 3) `/refund` (clear 7–14 day refund policy slashes chargebacks)" },
          { zh: "④ 真实可回复的支持邮箱（如 `support@yourdomain.com`）挂在页脚与收据邮件里", en: "4) Real support email in footer and payment receipts" },
          { zh: "⑤ 工作台提供「一键导出数据（JSON）」与「永久注销账号」（GDPR 与 Apple Guideline 5.1.1 强制要求）", en: "5) Self-serve 'Export Data (JSON)' and 'Delete Account' (GDPR & Apple 5.1.1)" },
        ],
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 模糊且难转化的定价页", en: "❌ Confusing Pricing Page" },
      badBody: {
        zh: "列了 6 个复杂套餐、全是「高级功能 / 优先支持」等空洞词、没有退款说明、免费版连基本功能都不让试。",
        en: "6 confusing tiers filled with vague buzzwords, no refund policy, and a crippled Free plan nobody can evaluate.",
      },
      goodTitle: { zh: "✅ 高转化透明定价页", en: "✅ Crisp High-Converting Pricing" },
      goodBody: {
        zh: "3 档卡片一目了然，高亮「早鸟终身买断」；每条权益写具体数字（如免费 10 次/天 vs Pro 无限次）；底部附「7 天不满意全额退款」消除顾虑。",
        en: "3 crisp cards highlighting Early Bird Lifetime, concrete quota numbers, and a visible 7-day refund guarantee.",
      },
    },
    templates: [
      {
        title: { zh: "可直接放在定价页底部的防拒付退款声明（中英双语）", en: "Chargeback-Preventing Refund Guarantee Copy" },
        lang: "text",
        content: `中文：7 天无忧退款保证 —— 升级后 7 天内如果不满意，直接发邮件至 support@yourdomain.com，无需复杂理由，24 小时内全额原路退回。
EN: 7-Day No-Questions-Asked Refund — Not happy within 7 days? Email support@yourdomain.com and we'll refund 100% within 24 hours.`,
      },
    ],
    passChecklist: [
      { zh: "定价页精简为 3 档，且前后端结账金额 100% 一致", en: "3-tier pricing live and 100% synced with live Checkout" },
      { zh: "`/privacy`、`/terms`、`/refund` 均可访问且挂在页脚", en: "`/privacy`, `/terms`, `/refund` live and linked in footer" },
      { zh: "已上线用户数据导出（JSON）与账号注销功能", en: "Account JSON export & permanent deletion live in settings" },
    ],
    relatedAction: { href: "/pricing", label: { zh: "参考本站定价页结构", en: "Inspect Our Pricing Page" } },
  },
];
