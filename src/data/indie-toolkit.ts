export interface BilingualText {
  en: string;
  zh: string;
}

export interface RoadmapTask {
  id: string;
  title: BilingualText;
  tip: BilingualText;
  actionHref?: string;
  actionTab?: "roadmap" | "stack" | "directories" | "copy";
  actionLabel?: BilingualText;
}

export interface RoadmapStage {
  id: string;
  level: string;
  badge: BilingualText;
  title: BilingualText;
  subtitle: BilingualText;
  pitfall: BilingualText;
  tasks: RoadmapTask[];
}

export type ToolkitCategory =
  | "channels"
  | "global"
  | "ios"
  | "ai_cost"
  | "ops_risk"
  | "design"
  | "skills";

export interface ChannelPlaybookItem {
  id: string;
  region: "global" | "cn";
  name: string;
  url: string;
  bestFor: BilingualText;
  playbook: BilingualText;
  avoid: BilingualText;
  cadence: BilingualText;
}

export interface ToolkitItem {
  id: string;
  category: ToolkitCategory;
  name: string;
  url: string;
  badge: BilingualText;
  freeTier: BilingualText;
  summary: BilingualText;
  whenToUse: BilingualText;
  popularityScore?: number;
  popularityLabel?: string;
  installCmd?: string;
}

export interface PaymentRow {
  provider: string;
  mor: BilingualText;
  entityNeeded: BilingualText;
  fees: string;
  bestFor: BilingualText;
}

export const ROADMAP_STAGES: RoadmapStage[] = [
  {
    id: "validate",
    level: "Lv.1",
    badge: { en: "Stage 1 · Ideation", zh: "阶段 1 · 找方向与验证" },
    title: {
      en: "Find a Paying Niche Before Writing Code",
      zh: "写代码前先找能赚钱的细分痛点",
    },
    subtitle: {
      en: "Avoid spending 3 months building a free tool nobody wants to pay for.",
      zh: "别闭门造车写 3 个月没人买单，用最小成本验证真实付费意愿。",
    },
    pitfall: {
      en: "Trap: Building a two-sided marketplace, free utility, or 'tools for indie hackers' echo chamber with no distribution plan.",
      zh: "避坑：新手最容易掉进「双边市场冷启动」「纯免费工具难变现」以及「只做给其他独立开发者看的同温层工具」三个坑。",
    },
    tasks: [
      {
        id: "val-1",
        title: {
          en: "Study 10 profitable solo products ($1k–$20k MRR)",
          zh: "拆解 10 个真实赚钱的小而美项目（$1k–$20k MRR）",
        },
        tip: {
          en: "Look for boring B2B/prosumer workflows with clear willingness to pay.",
          zh: "重点看枯燥但刚需的垂直 B2B、效率工具、iOS 细分 App 的定价与客单价。",
        },
        actionHref: "/#directory",
        actionLabel: { en: "Browse Projects", zh: "逛项目库" },
      },
      {
        id: "val-2",
        title: {
          en: "Distribution-First: pinpoint where your first 10 paying users hang out before coding",
          zh: "分发优先：写第一行代码前，明确前 10 个付费用户具体在哪个社区 / 搜索词里",
        },
        tip: {
          en: "In the AI coding era, building is easy — distribution is the real moat. Pick 1 concrete channel (specific subreddit, Discord, SEO keyword, or App Store search) first.",
          zh: "AI 编程时代写代码已不是瓶颈，先想清楚去哪找用户（具体 Reddit 板块、垂直社群、长尾词或 App Store 搜索词），再动手写代码。",
        },
        actionTab: "stack",
        actionLabel: { en: "Channel Guide", zh: "看渠道详解" },
      },
      {
        id: "val-3",
        title: {
          en: "Mine real complaints on Reddit, X & App Store 1–3★ reviews",
          zh: "从 Reddit / X / App Store 1–3 星差评里挖真实痛点",
        },
        tip: {
          en: "Angry users paying for clunky competitors are your easiest first customers.",
          zh: "别人产品底下骂“太贵/太复杂/缺某个小功能”的评论，就是现成的需求清单。",
        },
      },
      {
        id: "val-4",
        title: {
          en: "Validate with behavioral commitment (48h MVP, waitlist, or pre-sale)",
          zh: "用真实行动验证需求（48h MVP / 预约页 / 预售），别信口头夸奖",
        },
        tip: {
          en: "Cut 80% of nice-to-have settings; ask if they'll pay or leave an email today.",
          zh: "砍掉 80% 边角设置，只保留 1 个核心闭环；看对方愿不愿意留邮箱或预付，而不是礼貌点赞。",
        },
      },
    ],
  },
  {
    id: "build",
    level: "Lv.2",
    badge: { en: "Stage 2 · Build Fast", zh: "阶段 2 · 极速开发与设计栈" },
    title: {
      en: "Ship Solo at Team Speed (Web + iOS + AI)",
      zh: "选对技术栈与 AI Skills，一人抵一个团队",
    },
    subtitle: {
      en: "Use boring, battle-tested stacks and reusable UI components & Agent Skills.",
      zh: "别重复造轮子，用成熟低成本底座 + 高质量组件库 + AI Agent Skills 提速 5 倍。",
    },
    pitfall: {
      en: "Trap: Over-engineering microservices or spending 2 weeks on custom auth/CSS.",
      zh: "避坑：不要过度设计微服务、手写复杂鉴权或死磕像素级自定义组件。",
    },
    tasks: [
      {
        id: "bld-1",
        title: {
          en: "Pick one default stack (Next.js+Supabase+Vercel or SwiftUI+StoreKit 2)",
          zh: "固定一套主力栈（Web: Next.js+Supabase+Vercel / iOS: SwiftUI+StoreKit 2）",
        },
        tip: {
          en: "Reusing the same boilerplate lets you launch your 2nd & 3rd app in days.",
          zh: "把登录、支付、邮件、设置页沉淀成模板，做第二个产品直接省 2 周。",
        },
        actionTab: "stack",
        actionLabel: { en: "View Stack", zh: "看工具栈" },
      },
      {
        id: "bld-2",
        title: {
          en: "Use shadcn/ui + Tailwind (Web) or native SF Symbols (iOS)",
          zh: "UI 直接基于 shadcn/ui + Tailwind（Web）或原生 SF Symbols（iOS）",
        },
        tip: {
          en: "Clean spacing, icon-first buttons, and light/dark parity beat flashy gimmicks.",
          zh: "克制配色、清晰留白、图标优先按钮 + 亮暗双色适配，质感立马上档次。",
        },
      },
      {
        id: "bld-3",
        title: {
          en: "Install reusable AI coding & design Skills in your workflow",
          zh: "给 Cursor / Claude Code 配好前端设计、SEO、调试与发布 Skills",
        },
        tip: {
          en: "Turn recurring lessons into SKILL.md so every new project starts smarter.",
          zh: "把踩过的坑沉淀成 SKILL.md，以后每个新项目直接复用最佳实践。",
        },
        actionTab: "stack",
        actionLabel: { en: "Browse Skills", zh: "看好用 Skills" },
      },
      {
        id: "bld-4",
        title: {
          en: "Lock down auth, RLS & server-side quotas before launch",
          zh: "上线前检查鉴权、数据库 RLS 与 API 限流，防止被白嫖",
        },
        tip: {
          en: "Never trust client-side Pro flags; verify subscriptions & AI quotas on the server.",
          zh: "严禁前端直接改会员字段，AI 接口必须校验登录并加服务端速率限制。",
        },
      },
    ],
  },
  {
    id: "monetize",
    level: "Lv.3",
    badge: { en: "Stage 3 · Global & Legal", zh: "阶段 3 · 出海收款、定价与合规" },
    title: {
      en: "Accept Global USD Payments & Pass Review Cleanly",
      zh: "打通全球美金收款、合理定价与合规避坑",
    },
    subtitle: {
      en: "Choose Stripe or MoR (Creem / LemonSqueezy / Paddle), plus iOS StoreKit 2 paywalls.",
      zh: "解决新手最头疼的出海收款、海外税、定价锚点，以及 iOS App Store 审核雷区。",
    },
    pitfall: {
      en: "Trap: Shipping without Privacy/Terms/Refund pages or failing Apple Guideline 3.1.2.",
      zh: "避坑：没写隐私/条款/退款页会导致支付通道拒审；iOS 缺“恢复购买”必被拒审。",
    },
    tasks: [
      {
        id: "mon-1",
        title: {
          en: "Choose payment rail: MoR (Creem/Paddle) if no US/HK company, or Stripe",
          zh: "选定收款通道：无海外主体优先 Creem / LemonSqueezy / Paddle（MoR 代缴税），有主体用 Stripe",
        },
        tip: {
          en: "iOS apps must use StoreKit 2 / RevenueCat IAP for digital features.",
          zh: "iOS 数字订阅必须走苹果 IAP（StoreKit 2 或 RevenueCat），别硬接第三方网页支付。",
        },
        actionTab: "stack",
        actionLabel: { en: "Compare Rails", zh: "看收款横评" },
      },
      {
        id: "mon-2",
        title: {
          en: "Stop undercharging: price by value ($19–$49+/mo for B2B) + Annual + Early Lifetime",
          zh: "别定太便宜：按价值定价（B2B/效率工具敢定 $19–$49+/月）+ 年付 + 早期买断",
        },
        tip: {
          en: "Underpricing ($5/mo) attracts high-churn, high-support users. Pair fair recurring pricing with an early Lifetime deal for fast seed cashflow.",
          zh: "$5 低价往往招来要求最多、流失最快的用户；用合理订阅价保住利润，冷启动期可搭配限量 Lifetime 买断快速回笼现金流。",
        },
      },
      {
        id: "mon-3",
        title: {
          en: "Ship Privacy, Terms, Refund & Account Export/Delete pages",
          zh: "补齐 Privacy / Terms / Refund 页面及用户数据导出、账号注销功能",
        },
        tip: {
          en: "Required by Apple App Store, Stripe/Paddle review, and GDPR.",
          zh: "Apple 审核和支付通道风控必查项，提前配齐省去来回打回。",
        },
      },
      {
        id: "mon-4",
        title: {
          en: "Verify a real $1 live checkout + webhook end-to-end",
          zh: "用真实卡走完一笔线上支付 + Webhook 回调开通 Pro 全链路测试",
        },
        tip: {
          en: "Always test live webhook signature & subscription cancellation before launch.",
          zh: "上线前务必实测正式环境 Webhook 验签、续费与取消订阅状态同步。",
        },
      },
    ],
  },
  {
    id: "launch",
    level: "Lv.4",
    badge: { en: "Stage 4 · Cold Start", zh: "阶段 4 · 首发上线与冷启动推广" },
    title: {
      en: "Get Your First 100 Users & First Dollar",
      zh: "全渠道首发上线，拿到前 100 个用户与第一美元",
    },
    subtitle: {
      en: "Combine high-DR directories, global launchpads (PH/HN/Reddit/X) & Chinese communities.",
      zh: "用「高权重导航站 + 海外 PH/HN/Reddit/X + 中文 V2EX/即刻/小红书」打出第一波声量。",
    },
    pitfall: {
      en: "Trap: Posting a dry ad link on Reddit/HN gets instant downvotes or bans.",
      zh: "避坑：在 Reddit / HN / V2EX 直接甩广告链接极易被踩或封号，要讲「踩坑故事 + 真诚求拍砖」。",
    },
    tasks: [
      {
        id: "ln-1",
        title: {
          en: "Founder-Led Sales: manually win your first 10 users via 1-on-1 DMs & 60s Looms",
          zh: "手工拿前 10 个种子用户：一对一私信、发 60 秒演示、进垂直社群帮人解决问题",
        },
        tip: {
          en: "Launchpads give spikes, not guaranteed retention. Hand-onboard your first 10 users directly in niche Discord/Reddit/Slack groups to learn why they actually pay.",
          zh: "导航站和 PH 是脉冲曝光，真正赚钱的前 10 个付费客户大多靠一对一沟通、白手套引导和深度访谈拿下来。",
        },
      },
      {
        id: "ln-2",
        title: {
          en: "Pre-launch 24h check: OG cards, favicon, mobile layout & GSC sitemap",
          zh: "上线前 24h 体检：分享 OG 海报、真实图标、手机端适配、提交 Google Search Console",
        },
        tip: {
          en: "Submit /sitemap.xml to GSC on Day 1 so Google starts indexing immediately.",
          zh: "第 1 天就把 sitemap.xml 交到 Google Search Console，别等一个月后才想起来。",
        },
      },
      {
        id: "ln-3",
        title: {
          en: "Submit to 20+ free high-DR launch directories for baseline backlinks",
          zh: "先批量提交 20+ 高权重免费导航站，打好基础外链（DR）与初始流量",
        },
        tip: {
          en: "Focus on DoFollow & niche AI/SaaS directories first.",
          zh: "优先挑 DoFollow 和细分品类目录，用下方 60+ 清单逐条打卡。",
        },
        actionTab: "directories",
        actionLabel: { en: "Open 60+ List", zh: "去 60+ 清单" },
      },
      {
        id: "ln-4",
        title: {
          en: "Publish native launch posts across PH, Show HN, Reddit, X, V2EX, Jike & XHS",
          zh: "按各平台规则发首发帖（PH / Show HN / Reddit / X / V2EX / 即刻 / 小红书）",
        },
        tip: {
          en: "Adapt tone per platform — check the Channel Playbook in Stack & Channels for anti-ban rules.",
          zh: "每个渠道语境完全不同，发帖前先看「工具栈与渠道」里的各渠道玩法与避坑指南。",
        },
        actionTab: "copy",
        actionLabel: { en: "Generate Copy", zh: "生成 6 平台文案" },
      },
    ],
  },
  {
    id: "growth",
    level: "Lv.5",
    badge: { en: "Stage 5 · Compounding", zh: "阶段 5 · SEO / ASO 与 AI 控本" },
    title: {
      en: "Turn Launch Spikes Into Automated Compounding Growth",
      zh: "把一次性流量做成 SEO / ASO 复利，并控制 AI 成本",
    },
    subtitle: {
      en: "Master Web SEO, iOS ASO & review prompts, email retention, and LLM cost control.",
      zh: "首发过后靠长尾 SEO、iOS 本地化 ASO、邮件留存持续来客，同时把 AI API 成本压到最低。",
    },
    pitfall: {
      en: "Trap: Calling expensive flagship LLMs on every click with zero caching or rate limits.",
      zh: "避坑：高频场景无脑调最贵旗舰模型且不设限流，用户一多直接把利润烧成负数。",
    },
    tasks: [
      {
        id: "gr-1",
        title: {
          en: "Build SEO magnets: comparison pages, free mini-tools & case studies",
          zh: "做长尾 SEO 矩阵：竞品对比页（X vs Y）、免费小工具页、持续更新案例文章",
        },
        tip: {
          en: "Every high-intent search query is a 24/7 free salesperson.",
          zh: "高意图搜索词（如“xxx 替代品”“xxx 怎么做”）转化率远高于泛流量。",
        },
      },
      {
        id: "gr-2",
        title: {
          en: "iOS ASO & Retention: localize top 5 markets + smart review diversion",
          zh: "iOS 必做 ASO：中/英/日/韩/德本地化标题副标题 + 爽点时刻弹好评、差评分流至反馈邮箱",
        },
        tip: {
          en: "Prompt StoreKit review only after the user finishes a core task successfully.",
          zh: "只在用户刚完成核心价值操作时轻弹评分，先问“用得顺手吗”分流掉差评。",
        },
      },
      {
        id: "gr-3",
        title: {
          en: "Control AI API costs: tiered routing, caching, batch cron & server quotas",
          zh: "落地 AI API 控本：便宜模型兜底 + Prompt 缓存 + 定时批处理 + 服务端限流配额",
        },
        tip: {
          en: "Route 90% of simple tasks to DeepSeek / Gemini Flash-Lite; reserve Pro models for paid tiers.",
          zh: "90% 常规任务交给 DeepSeek / Gemini Flash-Lite，按 Free/Pro 严格设每日调用上限。",
        },
        actionTab: "stack",
        actionLabel: { en: "AI Cost Guide", zh: "看控本指南" },
      },
      {
        id: "gr-4",
        title: {
          en: "Fix Retention on Day 0: cut Time-to-Value & personally email every churned user",
          zh: "死磕留存：缩短首次爽点时间（TTV），给每个退订用户发一封真人纯文本回访邮件",
        },
        tip: {
          en: "High churn kills solo SaaS silently. A plain-text 'Hey, saw you canceled — what was missing?' uncovers gold.",
          zh: "高流失会悄悄拖死独立 SaaS。别用冰冷问卷，亲手发一封纯文本邮件问「是不是太贵或少了什么功能」，回复率极高。",
        },
      },
    ],
  },
  {
    id: "scale",
    level: "Lv.6",
    badge: { en: "Stage 6 · Veteran", zh: "阶段 6 · 个人品牌、矩阵与退出" },
    title: {
      en: "Compound Into a Multi-Product Portfolio or Profitable Exit",
      zh: "多产品矩阵复利、个人品牌沉淀与项目退出变现",
    },
    subtitle: {
      en: "Cross-promote across your apps, build public Proof-of-Work, and know when to exit.",
      zh: "用矩阵交叉导流放大单人产能，用公开战绩建立信任，适时通过出售 Micro-SaaS 变现。",
    },
    pitfall: {
      en: "Trap: Hanging onto a dead project for 2 years instead of shipping the next bet.",
      zh: "避坑：对 6 个月无增长的项目死磕到底；老手懂得及时止损、复用底座做下一个。",
    },
    tasks: [
      {
        id: "sc-1",
        title: {
          en: "Automate operations & de-couple from yourself (monitoring, billing, FAQ, crons)",
          zh: "运维自动化与去创始人依赖（错误监控、自动账单、自助 FAQ、Cron 日更）",
        },
        tip: {
          en: "A business that breaks when you sleep isn't freedom — and buyers won't pay 4x ARR for a manual job.",
          zh: "离开你 24 小时盯盘就转不动的项目只是在给自己打工，也卖不出高估值；把固定成本和人工客服压到接近零。",
        },
      },
      {
        id: "sc-2",
        title: {
          en: "Cross-promote your own apps inside settings / footers (zero-CAC growth)",
          zh: "在自己多款 App 设置页 / 网站页脚做「More Apps」零成本交叉导流",
        },
        tip: {
          en: "Every new app lifts your entire portfolio when users already trust your taste.",
          zh: "老用户最容易为你的下一款作品买单，iOS 独立开发者尤其有效。",
        },
      },
      {
        id: "sc-3",
        title: {
          en: "Publish your verified Proof-of-Work CV & share weekly Build-in-Public updates",
          zh: "把所有已发版作品沉淀到个人 CV，持续用 Build in Public 记录真实进展",
        },
        tip: {
          en: "A verified portfolio attracts sponsors, acquirers, and high-ticket consulting.",
          zh: "一份带真实作品与收入验真的主页，会自动吸来赞助商、收购方与合作机会。",
        },
        actionHref: "/dashboard",
        actionLabel: { en: "Open Studio", zh: "去工作台" },
      },
      {
        id: "sc-4",
        title: {
          en: "Know Micro-SaaS exit math (3x–5x ARR) & keep clean financials",
          zh: "了解 Micro-SaaS 退出估值（通常 3x–5x ARR），保持账目与代码交接清晰",
        },
        tip: {
          en: "Clean Stripe metrics, low support overhead & clear docs maximize exit multiple.",
          zh: "低客服负担 + 清晰文档 + 可验证收入曲线，决定你的项目能不能卖出高倍数。",
        },
        actionHref: "/stories",
        actionLabel: { en: "Read Growth Cases", zh: "看增长复盘案例" },
      },
    ],
  },
];

export const PAYMENT_COMPARISON: PaymentRow[] = [
  {
    provider: "Stripe",
    mor: { en: "No (you handle tax)", zh: "否（需自行报税）" },
    entityNeeded: { en: "US / HK / UK / SG company", zh: "需海外公司（香港/美国等）" },
    fees: "2.9% + $0.30",
    bestFor: {
      en: "Maximum flexibility, lowest fees, global SaaS standard",
      zh: "有海外主体的出海 SaaS 首选，生态最全、费率最低",
    },
  },
  {
    provider: "Creem.io",
    mor: { en: "Yes (MoR handles VAT)", zh: "是（MoR 代缴全球税）" },
    entityNeeded: { en: "Solo-friendly / fast onboarding", zh: "独立开发者友好，审核快" },
    fees: "3.9% + $0.40",
    bestFor: {
      en: "Indie SaaS & AI tools wanting zero global tax headaches",
      zh: "不想折腾全球税务的新手与 AI Micro-SaaS 团队",
    },
  },
  {
    provider: "Lemon Squeezy / Paddle",
    mor: { en: "Yes (MoR handles VAT)", zh: "是（MoR 代缴全球税）" },
    entityNeeded: { en: "Individual / domestic company OK", zh: "个人或国内主体可申请" },
    fees: "5% + $0.50",
    bestFor: {
      en: "Zero overseas entity setup, built-in invoicing & tax compliance",
      zh: "零海外公司快速收美金，一站式合规发票与全球税",
    },
  },
  {
    provider: "StoreKit 2 + RevenueCat",
    mor: { en: "Yes (Apple App Store)", zh: "是（苹果代收代缴）" },
    entityNeeded: { en: "Apple Developer ($99/yr)", zh: "仅需苹果开发者账号 ($99/年)" },
    fees: "15% (Small Business)",
    bestFor: {
      en: "All iOS / macOS indie apps (free trial paywalls & cross-device sync)",
      zh: "所有 iOS 独立 App 标配，强烈建议申请苹果小型企业 15% 佣金计划",
    },
  },
];

export const TOOLKIT_ITEMS: ToolkitItem[] = [
  // ===================== Global & Payments =====================
  {
    id: "nextjs",
    category: "global",
    name: "Next.js",
    url: "https://nextjs.org",
    badge: { en: "Full-Stack Framework", zh: "Web 全栈首选" },
    freeTier: { en: "100% Open Source", zh: "开源免费" },
    summary: {
      en: "App Router, Server Components, API routes, and Edge OG image generation in one repo.",
      zh: "App Router + API 路由 + 动态 OG 海报一套代码全搞定，AI 编程工具准确率最高的 Web 框架。",
    },
    whenToUse: {
      en: "Default framework for 90% of Web SaaS, directories, and AI web apps.",
      zh: "90% Web SaaS、目录站、AI 工具站的默认首选。",
    },
    popularityScore: 132000,
    popularityLabel: "★ 132k GitHub",
    installCmd: "npx create-next-app@latest",
  },
  {
    id: "supabase",
    category: "global",
    name: "Supabase",
    url: "https://supabase.com",
    badge: { en: "Auth + Postgres + Storage", zh: "全能后端底座" },
    freeTier: { en: "500MB DB · 50k MAU Free", zh: "500MB 数据库 + 5 万月活免费" },
    summary: {
      en: "Managed Postgres with Google/GitHub/OTP Auth, Row-Level Security, and file storage.",
      zh: "一站解决 Postgres、Google/GitHub/邮箱登录、RLS 权限隔离和文件存储。",
    },
    whenToUse: {
      en: "Always enable RLS + Postgres trigger guards on privileged billing columns.",
      zh: "务必开启 RLS，并用触发器锁死 plan 等付费字段防止客户端篡改。",
    },
    popularityScore: 84000,
    popularityLabel: "★ 84k GitHub",
    installCmd: "npm i @supabase/supabase-js @supabase/ssr",
  },
  {
    id: "vercel",
    category: "global",
    name: "Vercel",
    url: "https://vercel.com",
    badge: { en: "Global Edge Hosting", zh: "零运维部署" },
    freeTier: { en: "Hobby Free (2 Crons)", zh: "Hobby 免费（含 2 个 Cron）" },
    summary: {
      en: "Zero-config global CDN, preview deployments, Edge functions, and built-in Cron jobs.",
      zh: "Git 推送自动部署全球 CDN、自动 HTTPS 证书与云端定时任务。",
    },
    whenToUse: {
      en: "Pair with Next.js so you spend 0 hours managing servers or Docker.",
      zh: "搭配 Next.js 零运维起步，把时间全花在产品与增长上。",
    },
    popularityScore: 76000,
    popularityLabel: "Top #1 Hosting",
    installCmd: "npx vercel@latest deploy --prod",
  },
  {
    id: "stripe",
    category: "global",
    name: "Stripe",
    url: "https://stripe.com",
    badge: { en: "Global USD Billing", zh: "全球收款标杆" },
    freeTier: { en: "2.9% + $0.30 / tx", zh: "无月租 · 2.9% + $0.30/笔" },
    summary: {
      en: "Lowest fees, Checkout + Webhooks, Promotion Codes, and best-in-class Billing Portal.",
      zh: "费率最低、支持动态 Checkout、优惠码与自助账单门户（需海外主体）。",
    },
    whenToUse: {
      en: "Use once you have a US LLC / HK company; enable Radar 3DS on Day 1.",
      zh: "有美国 LLC 或香港公司直接首选，上线第 1 天务必开 Radar 防盗刷。",
    },
    popularityScore: 68000,
    popularityLabel: "Top #1 Payments",
    installCmd: "npm i stripe",
  },
  {
    id: "resend",
    category: "global",
    name: "Resend",
    url: "https://resend.com",
    badge: { en: "Transactional Email", zh: "出海邮件引擎" },
    freeTier: { en: "3,000 emails/mo Free", zh: "每月 3,000 封免费" },
    summary: {
      en: "Modern email API with fast DKIM/SPF domain verification and crisp inbox placement.",
      zh: "配好自有域名 DKIM/SPF/DMARC 后到达率极高，适合欢迎信、收据与每周战报。",
    },
    whenToUse: {
      en: "Always set a real reply_to inbox and RFC 8058 one-click unsubscribe.",
      zh: "记得配真实 reply_to 邮箱与一键退订链接，防止进垃圾箱。",
    },
    popularityScore: 34000,
    popularityLabel: "300k+ devs",
    installCmd: "npm i resend",
  },
  {
    id: "creem",
    category: "global",
    name: "Creem",
    url: "https://creem.io",
    badge: { en: "Indie MoR (No Entity)", zh: "无海外公司 MoR" },
    freeTier: { en: "3.9% + $0.40 / tx", zh: "无月租 · 3.9% + $0.40" },
    summary: {
      en: "Merchant of Record built for solo indie hackers — handles global VAT & fast payouts without a US LLC.",
      zh: "专为个人独立开发者打造的 MoR 收款通道，自动代缴全球税，无需海外公司快速开收美金。",
    },
    whenToUse: {
      en: "Best Day-1 choice if you're shipping from mainland China without a US/HK entity.",
      zh: "国内个人无海外主体冷启动出海 SaaS 的最省心首选。",
    },
    popularityScore: 28000,
    popularityLabel: "Top Indie MoR",
  },
  {
    id: "paddle",
    category: "global",
    name: "Paddle",
    url: "https://paddle.com",
    badge: { en: "Mature B2B MoR", zh: "老牌成熟 MoR" },
    freeTier: { en: "5% + $0.50 / tx", zh: "无月租 · 5% + $0.50" },
    summary: {
      en: "Battle-tested Merchant of Record with B2B invoicing, global sales tax compliance, and subscription recovery.",
      zh: "成熟稳健的全球 MoR 平台，自带 B2B 发票与全球税务合规，审核较严格。",
    },
    whenToUse: {
      en: "Great for mature B2B SaaS with clean Privacy/Terms/Refund pages.",
      zh: "适合 B2B SaaS，提交审核前务必把隐私/条款/退款页补齐。",
    },
    popularityScore: 25000,
    popularityLabel: "Top B2B MoR",
  },
  {
    id: "polar-sh",
    category: "global",
    name: "Polar.sh",
    url: "https://polar.sh",
    badge: { en: "Open-Source MoR", zh: "开源友好 MoR" },
    freeTier: { en: "4% + $0.40 / tx", zh: "无月租 · 4% + $0.40" },
    summary: {
      en: "Developer-first MoR with automatic global tax, license keys, and usage-based AI billing.",
      zh: "开源开发者社区最火的 MoR，自带 License Key、按量计费与 GitHub 生态集成。",
    },
    whenToUse: {
      en: "Great if you sell dev tools, desktop app licenses, or metered AI APIs.",
      zh: "卖开发者工具、桌面软件 License 或按量计费 AI SaaS 时非常顺手。",
    },
    popularityScore: 21000,
    popularityLabel: "★ 12k+ GitHub",
  },

  // ===================== iOS Indie =====================
  {
    id: "swiftui-swiftdata",
    category: "ios",
    name: "SwiftUI + SwiftData",
    url: "https://developer.apple.com/xcode/swiftui/",
    badge: { en: "Native iOS Stack", zh: "原生 iOS 标配" },
    freeTier: { en: "Built-in · $0 Server", zh: "零服务器成本 · iCloud 同步" },
    summary: {
      en: "Build silky native iOS apps with local-first SwiftData persistence and free CloudKit sync.",
      zh: "本地优先架构 + 免费 iCloud 同步，用户再多服务器成本几乎还是 $0。",
    },
    whenToUse: {
      en: "Ideal for utility, habit, journaling, learning, and car companion iOS apps.",
      zh: "效率、习惯、记录、英语学习、车载等垂直工具 App 利润率最高。",
    },
    popularityScore: 98000,
    popularityLabel: "Top #1 iOS",
  },
  {
    id: "revenuecat",
    category: "ios",
    name: "RevenueCat",
    url: "https://www.revenuecat.com",
    badge: { en: "iOS Subscriptions", zh: "iOS 订阅变现标配" },
    freeTier: { en: "Free up to $2.5k MTR", zh: "月营收 $2.5k 以下免费" },
    summary: {
      en: "Drop-in StoreKit 2 wrapper with remote paywalls, trial tracking, MRR analytics & webhooks.",
      zh: "封装 StoreKit 2 订阅、免费试用、远程 Paywall、MRR 看板与服务端 Webhook。",
    },
    whenToUse: {
      en: "Pair with Apple's 15% Small Business Program and visible Restore Purchases button.",
      zh: "记得申请苹果 15% 小型企业费率，并在付费墙显眼位置放「恢复购买」。",
    },
    popularityScore: 74000,
    popularityLabel: "30k+ Apps",
  },
  {
    id: "superwall-ios",
    category: "ios",
    name: "Superwall",
    url: "https://superwall.com",
    badge: { en: "Paywall A/B Testing", zh: "付费墙热更新实验" },
    freeTier: { en: "Free up to 250 conv/mo", zh: "月转化 250 单内免费" },
    summary: {
      en: "Remotely swap iOS paywall layouts, pricing & trial offers and A/B test without App Review.",
      zh: "无需重新提审 App Store，云端直接热更新付费墙文案、价格与试用方案做 A/B 测试。",
    },
    whenToUse: {
      en: "Once you have steady daily downloads, paywall testing often lifts revenue 30–80%.",
      zh: "有稳定自然下载后接入，调一轮付费墙转化率常能直接涨 30–80%。",
    },
    popularityScore: 52000,
    popularityLabel: "Top Paywall A/B",
  },
  {
    id: "astro-aso",
    category: "ios",
    name: "Astro ASO",
    url: "https://tryastro.app",
    badge: { en: "App Store SEO", zh: "iOS 关键词 ASO" },
    freeTier: { en: "Indie-friendly macOS app", zh: "独立开发者最爱 ASO 工具" },
    summary: {
      en: "Track App Store keyword popularity vs difficulty across US/CN/JP/KR stores on macOS.",
      zh: "查美区/国区/日韩区关键词热度与竞争度，精准优化标题、副标题与 100 字关键词栏。",
    },
    whenToUse: {
      en: "Localize EN + ZH + JA + KO; organic App Store search is free compounding traffic.",
      zh: "发版即做好中/英/日/韩元数据，App Store 自然搜索是最稳的免费流量。",
    },
    popularityScore: 41000,
    popularityLabel: "Top Indie ASO",
  },
  {
    id: "telemetrydeck",
    category: "ios",
    name: "TelemetryDeck",
    url: "https://telemetrydeck.com",
    badge: { en: "Privacy iOS Analytics", zh: "零隐私弹窗埋点" },
    freeTier: { en: "100k signals/mo Free", zh: "每月 10 万次事件免费" },
    summary: {
      en: "Lightweight, GDPR-compliant Swift analytics that never triggers invasive ATT tracking popups.",
      zh: "专为 Swift/iOS 设计的轻量零隐私追踪埋点，不触发讨厌的 ATT 授权弹窗。",
    },
    whenToUse: {
      en: "Track 3 funnels: onboarding completion, paywall view→trial, and Day-7 retention.",
      zh: "重点埋 3 个漏斗：引导页完成率、Paywall 曝光→试用率、7 日核心留存。",
    },
    popularityScore: 32000,
    popularityLabel: "5k+ iOS Apps",
  },

  // ===================== AI API & Cost Control =====================
  {
    id: "deepseek-api",
    category: "ai_cost",
    name: "DeepSeek API (V3 / R1)",
    url: "https://platform.deepseek.com",
    badge: { en: "Best Cost/Perf", zh: "极致性价比主力" },
    freeTier: { en: "Ultra-low token + Cache", zh: "超低单价 + 前缀缓存" },
    summary: {
      en: "Fraction of flagship pricing (<$0.001/call) with crisp Chinese/English copy & strict JSON output.",
      zh: "单次调用不到半分钱，中英双语质量极佳、JSON 稳定，是独立 SaaS 控本首选。",
    },
    whenToUse: {
      en: "Default engine for agents, copywriting, translation & daily scheduled curation.",
      zh: "站内 Agent、文案生成、双语翻译、每日自动采集评分的首选主力模型。",
    },
    popularityScore: 95000,
    popularityLabel: "Top #1 Cost/Perf",
  },
  {
    id: "gemini-flash",
    category: "ai_cost",
    name: "Gemini Flash / Flash-Lite",
    url: "https://ai.google.dev",
    badge: { en: "Fast Multimodal", zh: "高速多模态低成本" },
    freeTier: { en: "Generous free tier", zh: "开发者免费额度充裕" },
    summary: {
      en: "Sub-second latency with native vision, audio, and 1M context window at ultra-low cost.",
      zh: "延迟极低且原生支持图片/音频/百万级长上下文，适合 OCR、语音评分和实时交互。",
    },
    whenToUse: {
      en: "Route high-frequency vision/audio/extraction requests here before touching heavy models.",
      zh: "图片理解、英语口语/听力辅助、高频结构化提取优先走 Flash 系列。",
    },
    popularityScore: 86000,
    popularityLabel: "Top Multimodal",
  },
  {
    id: "vercel-ai-sdk",
    category: "ai_cost",
    name: "Vercel AI SDK",
    url: "https://sdk.vercel.ai",
    badge: { en: "Unified TS AI SDK", zh: "AI 全栈开发标配" },
    freeTier: { en: "100% Open Source", zh: "开源免费" },
    summary: {
      en: "Unified streaming, tool calling, structured JSON output, and 1-line provider switching.",
      zh: "一套 TypeScript API 统一流式输出、Tool Calling 与结构化对象生成，随时无缝换模型。",
    },
    whenToUse: {
      en: "Use in Next.js to avoid vendor lock-in and route Free vs Pro users to different models.",
      zh: "Next.js 接 AI 必用，按 Free/Pro 分层路由模型轻松保住 80%+ 毛利率。",
    },
    popularityScore: 72000,
    popularityLabel: "2M+ wk npm",
    installCmd: "npm i ai",
  },
  {
    id: "openrouter",
    category: "ai_cost",
    name: "OpenRouter",
    url: "https://openrouter.ai",
    badge: { en: "Multi-Model Gateway", zh: "多模型统一网关" },
    freeTier: { en: "Pay-as-you-go · 300+ models", zh: "按量付费 · 300+ 模型" },
    summary: {
      en: "One OpenAI-compatible API key to access DeepSeek, Claude, Gemini & GPT with automatic fallback.",
      zh: "一把 Key 统一调用全球 300+ 大模型，某家限流宕机时自动切备选模型兜底。",
    },
    whenToUse: {
      en: "Ideal when you want instant A/B price comparison across providers without managing 5 keys.",
      zh: "不想管 5 个平台账单又想随时比价切便宜模型时直接接 OpenRouter。",
    },
    popularityScore: 61000,
    popularityLabel: "300+ Models",
  },
  {
    id: "helicone",
    category: "ai_cost",
    name: "Helicone",
    url: "https://helicone.ai",
    badge: { en: "LLM Cost Observability", zh: "AI 账单与缓存监控" },
    freeTier: { en: "10k requests/mo Free", zh: "每月 1 万次请求免费" },
    summary: {
      en: "1-line proxy that tracks exact LLM cost per user, caches repeated prompts & alerts on spikes.",
      zh: "改 1 行 Base URL 就能看清每个用户花了多少 Token 钱，并自动缓存重复请求省账单。",
    },
    whenToUse: {
      en: "Wire up once your AI feature gets real traffic so power users never turn margins negative.",
      zh: "AI 功能有真实日活后接入，一眼找出羊毛党和最烧钱的接口。",
    },
    popularityScore: 38000,
    popularityLabel: "★ 4k+ GitHub",
  },

  // ===================== Ops, Monitoring & Risk =====================
  {
    id: "sentry-monitoring",
    category: "ops_risk",
    name: "Sentry",
    url: "https://sentry.io",
    badge: { en: "Crash & Error Tracking", zh: "报错与白屏监控" },
    freeTier: { en: "5,000 errors/mo Free", zh: "每月 5,000 条报错免费" },
    summary: {
      en: "Captures silent frontend JS crashes, API 500s, and webhook failures with exact source maps.",
      zh: "捕获 Vercel 免费日志看不到的浏览器白屏崩溃与 API 500，附带源码行号自动发告警。",
    },
    whenToUse: {
      en: "Essential once paying users arrive — never wait for angry emails to learn checkout broke.",
      zh: "一旦有真实付费用户强烈建议接，第一时间知道线上报错。",
    },
    popularityScore: 91000,
    popularityLabel: "★ 40k+ GitHub",
    installCmd: "npx @sentry/wizard@latest -i nextjs",
  },
  {
    id: "posthog",
    category: "ops_risk",
    name: "PostHog",
    url: "https://posthog.com",
    badge: { en: "Funnel & Session Replay", zh: "转化漏斗与录屏" },
    freeTier: { en: "1M events/mo Free", zh: "每月 100 万事件免费" },
    summary: {
      en: "Product analytics, conversion funnels, session replays, and feature flags in one free-tier suite.",
      zh: "集产品漏斗分析、用户操作录屏与灰度开关为一体，免费额度极其慷慨。",
    },
    whenToUse: {
      en: "Use when optimizing onboarding drop-off and pricing page conversion.",
      zh: "想看清用户为什么点进定价页却没付款，直接看 PostHog 漏斗和录屏。",
    },
    popularityScore: 79000,
    popularityLabel: "★ 26k+ GitHub",
    installCmd: "npm i posthog-js",
  },
  {
    id: "vercel-analytics",
    category: "ops_risk",
    name: "Vercel Analytics",
    url: "https://vercel.com/analytics",
    badge: { en: "Zero-Config Traffic", zh: "1 行代码流量统计" },
    freeTier: { en: "Included on Hobby", zh: "Hobby 免费内置" },
    summary: {
      en: "Privacy-friendly PV/UV, referrers, countries & Core Web Vitals with zero cookie banners.",
      zh: "1 行代码接入，免 Cookie 弹窗直接看访客来源、国家分布与首屏速度。",
    },
    whenToUse: {
      en: "Add on Day 1 to every Next.js project deployed on Vercel.",
      zh: "所有 Vercel 项目第 1 天顺手加上，零配置立即可看。",
    },
    popularityScore: 71000,
    popularityLabel: "Built-in Free",
    installCmd: "npm i @vercel/analytics",
  },
  {
    id: "uptimerobot",
    category: "ops_risk",
    name: "UptimeRobot",
    url: "https://uptimerobot.com",
    badge: { en: "24/7 Free Uptime Ping", zh: "免费 24/7 宕机告警" },
    freeTier: { en: "50 monitors Free (5 min)", zh: "免费监控 50 个接口" },
    summary: {
      en: "Pings your /api/health endpoint every 5 minutes and emails you instantly if your site or DB drops.",
      zh: "填上 /api/health 地址每 5 分钟探活一次，网站或 Supabase 异常立刻发邮件提醒。",
    },
    whenToUse: {
      en: "Takes 30 seconds to set up — zero code, catches overnight outages automatically.",
      zh: "上线当天花 30 秒配好，彻底告别“网站挂了一周自己不知道”。",
    },
    popularityScore: 63000,
    popularityLabel: "2M+ Users",
  },
  {
    id: "betterstack",
    category: "ops_risk",
    name: "Better Stack",
    url: "https://betterstack.com",
    badge: { en: "Status Page & Logs", zh: "高颜值状态页与告警" },
    freeTier: { en: "10 monitors + Status Page", zh: "10 探活 + 免费状态页" },
    summary: {
      en: "High-craft uptime monitoring, Slack/Telegram alerts, and a clean public status.yourdomain.com page.",
      zh: "颜值最高的宕机监控与公开状态页，支持 Telegram / Slack 秒级告警。",
    },
    whenToUse: {
      en: "Upgrade from UptimeRobot when you want a sleek public status page for B2B buyers.",
      zh: "做 B2B SaaS 需要对外展示专业 `status.yourdomain.com` 状态页时首选。",
    },
    popularityScore: 54000,
    popularityLabel: "Top Status Page",
  },
  {
    id: "plausible",
    category: "ops_risk",
    name: "Plausible Analytics",
    url: "https://plausible.io",
    badge: { en: "Privacy Open Analytics", zh: "开源隐私统计" },
    freeTier: { en: "Open Source / $9 Cloud", zh: "可自托管 / 云版 $9 起" },
    summary: {
      en: "Lightweight (<1KB) GDPR-compliant web analytics with shareable public traffic dashboards.",
      zh: "不到 1KB 极简开源统计，支持公开流量仪表盘用来 Build in Public 秀增长。",
    },
    whenToUse: {
      en: "Great if you want EU privacy compliance and a public live traffic link.",
      zh: "出海欧美重隐私合规、或想公开透明展示网站实时流量时很加分。",
    },
    popularityScore: 49000,
    popularityLabel: "★ 22k+ GitHub",
  },
  {
    id: "cloudflare-turnstile",
    category: "ops_risk",
    name: "Cloudflare Turnstile",
    url: "https://www.cloudflare.com/products/turnstile/",
    badge: { en: "Zero-Friction Anti-Bot", zh: "无感人机防刷" },
    freeTier: { en: "1M verifications/mo Free", zh: "每月 100 万次免费" },
    summary: {
      en: "Invisible CAPTCHA alternative that stops automated bots from draining free AI credits or spamming forms.",
      zh: "告别烦人的选红绿灯验证码，无感拦截批量脚本注册和恶意刷 AI 免费额度。",
    },
    whenToUse: {
      en: "Add to signup, newsletter, and free AI generator forms.",
      zh: "免费工具被脚本刷爆时立刻套上，对真实用户几乎零打扰。",
    },
    popularityScore: 46000,
    popularityLabel: "1M Free/mo",
  },
  {
    id: "stripe-radar",
    category: "ops_risk",
    name: "Stripe Radar",
    url: "https://stripe.com/radar",
    badge: { en: "Dispute & Fraud Shield", zh: "拒付风控盾牌" },
    freeTier: { en: "Built into Stripe", zh: "Stripe 内置风控" },
    summary: {
      en: "ML fraud scoring + 3DS rules to block stolen cards and keep dispute rate safely below 0.75%.",
      zh: "自动拦截盗刷黑卡，开启 3DS 规则把 Stripe 争议拒付率稳稳压在 0.75% 红线以下。",
    },
    whenToUse: {
      en: "Turn on 3DS rules immediately if you sell AI credits or one-time digital packs.",
      zh: "卖 AI 额度或一次性数字商品必开，防止被盗刷连带封号。",
    },
    popularityScore: 42000,
    popularityLabel: "<0.75% Red Line",
  },

  // ===================== Design & UI =====================
  {
    id: "tailwind-css",
    category: "design",
    name: "Tailwind CSS",
    url: "https://tailwindcss.com",
    badge: { en: "CSS Engine", zh: "样式底座" },
    freeTier: { en: "100% Open Source", zh: "开源免费" },
    summary: {
      en: "Utility-first CSS with effortless dark mode and responsive breakpoints — AI models write it flawlessly.",
      zh: "原子化样式 + 极简亮暗双色与响应式写法，AI 编程生成准确率 99%。",
    },
    whenToUse: {
      en: "Default styling layer for every modern React / Next.js indie product.",
      zh: "现代独立 Web 产品的绝对默认样式底座。",
    },
    popularityScore: 88000,
    popularityLabel: "★ 88k GitHub",
  },
  {
    id: "shadcn-ui",
    category: "design",
    name: "shadcn/ui",
    url: "https://ui.shadcn.com",
    badge: { en: "Component Standard", zh: "组件库第一名" },
    freeTier: { en: "100% Open Source", zh: "开源免费" },
    summary: {
      en: "Copy-paste accessible React components you own completely — zero runtime bloat, instant Linear polish.",
      zh: "源码直接进项目、完全可控、无障碍完备，是现代商业 SaaS 的审美基准线。",
    },
    whenToUse: {
      en: "Pair with Lucide icons + monospace numbers to ship Linear/Vercel-grade UI in 1 day.",
      zh: "搭配 Lucide 图标 + 等宽数字字体，1 天搭出成熟商业软件质感。",
    },
    popularityScore: 86000,
    popularityLabel: "★ 86k GitHub",
    installCmd: "npx shadcn@latest init",
  },
  {
    id: "magic-ui",
    category: "design",
    name: "Magic UI",
    url: "https://magicui.design",
    badge: { en: "Animated Blocks", zh: "动效组件库" },
    freeTier: { en: "50+ Core Blocks Free", zh: "50+ 核心动效免费" },
    summary: {
      en: "Ready-made Bento grids, marquees, border beams & animated numbers built on shadcn/Tailwind.",
      zh: "基于 Tailwind/shadcn 的 Bento Grid、流光边框、动态数字与跑马灯，落地页提质利器。",
    },
    whenToUse: {
      en: "Pick 1–2 subtle accents for your hero section without overdoing animations.",
      zh: "首页克制点缀 1–2 处即可，高级又不拖慢加载速度。",
    },
    popularityScore: 58000,
    popularityLabel: "★ 17k+ GitHub",
    installCmd: "npx shadcn@latest add @magicui/bento-grid",
  },
  {
    id: "21st-dev",
    category: "design",
    name: "21st.dev",
    url: "https://21st.dev",
    badge: { en: "AI UI Registry", zh: "高审美组件市场" },
    freeTier: { en: "Open Registry Free", zh: "大量开源组件免费" },
    summary: {
      en: "Community registry of high-craft hero sections, pricing tables & interactive cards with 1-click CLI install.",
      zh: "高质量 shadcn/Tailwind 落地页组件市场（定价表、Hero、交互卡片），支持 CLI 一键装进项目。",
    },
    whenToUse: {
      en: "When you want a polished pricing section or bento showcase in 5 minutes.",
      zh: "想 5 分钟把定价页、案例区做出设计师水准，直接挑现成组件改字。",
    },
    popularityScore: 51000,
    popularityLabel: "Top UI Market",
  },
  {
    id: "aceternity-ui",
    category: "design",
    name: "Aceternity UI",
    url: "https://ui.aceternity.com",
    badge: { en: "Hero Visual Effects", zh: "炫酷首屏动效" },
    freeTier: { en: "Core Components Free", zh: "核心组件免费复制" },
    summary: {
      en: "Spotlight heroes, 3D hover cards, and glowing grids tailored for developer & AI product launches.",
      zh: "聚光灯首屏、3D 悬浮卡片与网格背景，非常适合开发者工具与 AI 新品发布页。",
    },
    whenToUse: {
      en: "Use on dark-mode developer/AI launch pages to stand out on Product Hunt.",
      zh: "深色极客风产品首发 PH 时用来拉高第一眼视觉冲击力。",
    },
    popularityScore: 47000,
    popularityLabel: "Top Launch UI",
  },
  {
    id: "mobbin",
    category: "design",
    name: "Mobbin",
    url: "https://mobbin.com",
    badge: { en: "Real App Reference", zh: "顶尖产品截屏库" },
    freeTier: { en: "Free browsing tier", zh: "免费浏览参考" },
    summary: {
      en: "Search 300k+ real screenshots of top-grossing iOS & Web apps (onboarding, paywalls, settings).",
      zh: "收录 30 万+ 全球最赚钱 iOS 与 Web 应用的真实截屏（引导页、付费墙、设置页）。",
    },
    whenToUse: {
      en: "Always study 5 proven winners on Mobbin before designing your paywall or onboarding.",
      zh: "画 Paywall 和新手引导前先看 5 个赚钱标杆的真图，转化率直接翻倍。",
    },
    popularityScore: 44000,
    popularityLabel: "300k+ Screens",
  },
  {
    id: "v0-vercel",
    category: "design",
    name: "v0 by Vercel",
    url: "https://v0.dev",
    badge: { en: "AI UI Generator", zh: "AI 快速出原型" },
    freeTier: { en: "Free monthly credits", zh: "每月免费生成额度" },
    summary: {
      en: "Generate clean React + Tailwind + shadcn/ui layouts from text prompts or reference screenshots.",
      zh: "用一句话或参考截图直接生成干净的 React + Tailwind + shadcn/ui 代码。",
    },
    whenToUse: {
      en: "Great for rapidly prototyping 3 hero/pricing layout variations in 10 minutes.",
      zh: "10 分钟内快速对比 3 套首屏或定价页布局方案时特别好用。",
    },
    popularityScore: 40000,
    popularityLabel: "1M+ UI Gens",
  },

  // ===================== Agent Skills & MCP (1 per card, ranked!) =====================
  {
    id: "skill-obra-superpowers",
    category: "skills",
    name: "obra/superpowers",
    url: "https://github.com/obra/superpowers",
    badge: { en: "Engineering Workflow", zh: "工程工作流天花板" },
    freeTier: { en: "Open Source · Skill Pack", zh: "开源免费" },
    summary: {
      en: "Turns Claude Code & Cursor into a disciplined engineer: brainstorming, written plans, TDD & debugging loops.",
      zh: "X 与 GitHub 口碑第一的 Agent 工程套件，强制先规划、再 TDD、再系统排错，彻底告别乱改代码。",
    },
    whenToUse: {
      en: "Install globally before any non-trivial feature — cuts AI regressions by 70%.",
      zh: "独立开发者全局必装，做复杂功能和大重构能减少 70% 返工。",
    },
    popularityScore: 99000,
    popularityLabel: "★ 35k+ · Top #1 Skill",
    installCmd: "npx skills add obra/superpowers",
  },
  {
    id: "mcp-playwright",
    category: "skills",
    name: "Playwright MCP",
    url: "https://github.com/microsoft/playwright-mcp",
    badge: { en: "Browser QA MCP", zh: "浏览器自动验收 MCP" },
    freeTier: { en: "Microsoft Open Source", zh: "微软官方开源" },
    summary: {
      en: "Gives your AI agent a real browser to click UI, test signup/checkout flows, and catch console/mobile bugs.",
      zh: "让 AI 自己开浏览器点按钮、测登录/支付闭环、抓控制台报错与 390px 手机端布局。",
    },
    whenToUse: {
      en: "Run autonomous E2E verification before every production deploy without a QA team.",
      zh: "单人开发没有测试团队时，上线前让 AI 自动点一遍核心路径。",
    },
    popularityScore: 94000,
    popularityLabel: "★ 28k+ · Top #1 MCP",
    installCmd: "npx @playwright/mcp@latest",
  },
  {
    id: "mcp-context7",
    category: "skills",
    name: "Context7 MCP",
    url: "https://github.com/upstash/context7",
    badge: { en: "Live Docs MCP", zh: "最新文档防幻觉 MCP" },
    freeTier: { en: "Free Open MCP", zh: "免费开源" },
    summary: {
      en: "Injects up-to-date, version-accurate docs for Next.js, Supabase, Stripe & Tailwind straight into agent context.",
      zh: "实时拉取 Next.js / Supabase / Stripe / Tailwind 最新版本官方文档，彻底根治 AI 写废弃旧 API。",
    },
    whenToUse: {
      en: "Keep enabled in every Cursor / Claude Code workspace — ultra lightweight and saves hours.",
      zh: "每个开发工作区都建议常驻，极省 Token 且大幅降低 API 报错。",
    },
    popularityScore: 90000,
    popularityLabel: "★ 25k+ · Top Docs MCP",
    installCmd: "npx -y @upstash/context7-mcp",
  },
  {
    id: "mcp-github",
    category: "skills",
    name: "GitHub MCP Server",
    url: "https://github.com/github/github-mcp-server",
    badge: { en: "Official Repo MCP", zh: "GitHub 官方 MCP" },
    freeTier: { en: "100% Open Source", zh: "官方开源免费" },
    summary: {
      en: "Official MCP for searching codebases, reviewing PRs, triaging issues, and inspecting GitHub Actions.",
      zh: "GitHub 官方 MCP，让 AI 直接查仓库代码、管 Issue/PR、看 CI 构建日志并自动化发版。",
    },
    whenToUse: {
      en: "Essential for automating PR reviews, changelogs, and release workflows.",
      zh: "管理多仓库、自动写 Release Notes 与排查 CI 失败时效率极高。",
    },
    popularityScore: 87000,
    popularityLabel: "★ 22k+ GitHub",
    installCmd: "gh extension install github/gh-mcp",
  },
  {
    id: "mcp-supabase",
    category: "skills",
    name: "Supabase MCP",
    url: "https://supabase.com/docs/guides/getting-started/mcp",
    badge: { en: "Database MCP", zh: "Supabase 官方 MCP" },
    freeTier: { en: "Official Free MCP", zh: "官方免费" },
    summary: {
      en: "Inspect Postgres tables, audit RLS policies, run migrations & read database logs directly from your IDE.",
      zh: "让 AI 直接看表结构、审计 RLS 安全策略、写 SQL 迁移与查数据库日志（日常建议只读模式）。",
    },
    whenToUse: {
      en: "Scope to one project in read-only mode by default; huge timesaver for RLS & schema work.",
      zh: "查表结构、排查 RLS 报错或写锁权触发器时省去反复切网页后台。",
    },
    popularityScore: 82000,
    popularityLabel: "Official DB MCP",
    installCmd: "npx -y @supabase/mcp-server-supabase@latest --read-only",
  },
  {
    id: "skill-awesome-claude-code",
    category: "skills",
    name: "hesreallyhim/awesome-claude-code",
    url: "https://github.com/hesreallyhim/awesome-claude-code",
    badge: { en: "Claude Code Index", zh: "Claude Code 生态宝库" },
    freeTier: { en: "Open Source Index", zh: "开源持续更新" },
    summary: {
      en: "The largest community directory of Claude Code skills, hooks, slash commands & status lines.",
      zh: "全网最全的 Claude Code Skills、Hooks、自定义斜杠命令与效率插件精选库。",
    },
    whenToUse: {
      en: "Browse here for pre-commit hooks, auto-test commands & custom workflows.",
      zh: "想给 Claude Code 配自动检查 Hooks 和效率命令时必逛。",
    },
    popularityScore: 78000,
    popularityLabel: "★ 18k+ GitHub",
  },
  {
    id: "skill-ui-ux-pro-max",
    category: "skills",
    name: "ui-ux-pro-max",
    url: "https://skills.sh",
    badge: { en: "UI/UX Design Skill", zh: "前端设计审美 Skill" },
    freeTier: { en: "Open Skill · skills.sh", zh: "开源可装" },
    summary: {
      en: "50+ visual styles, 161 curated color palettes, 57 font pairings & 99 UX guidelines for Web and iOS.",
      zh: "内置 50+ 设计风格、161 套配色、57 组字体搭配与 99 条 UX 规范，彻底告别廉价 AI 模板感。",
    },
    whenToUse: {
      en: "Trigger before creating or redesigning any landing page, dashboard, or mobile screen.",
      zh: "新建落地页、工作台或做大改版前触发，瞬间拉高审美下限。",
    },
    popularityScore: 75000,
    popularityLabel: "Top Design Skill",
    installCmd: "npx skills add ui-ux-pro-max",
  },
  {
    id: "skill-vercel-react",
    category: "skills",
    name: "vercel-react-best-practices",
    url: "https://github.com/vercel-labs/agent-skills",
    badge: { en: "Next.js Perf Skill", zh: "Vercel 官方性能 Skill" },
    freeTier: { en: "Vercel Open Source", zh: "Vercel 官方开源" },
    summary: {
      en: "Official Vercel Engineering rules to eliminate React waterfalls, oversized client bundles & slow SSR.",
      zh: "Vercel 工程团队官方出品，自动审查 Next.js 请求瀑布、客户端包体积与渲染性能。",
    },
    whenToUse: {
      en: "Run when refactoring Next.js pages or optimizing Core Web Vitals.",
      zh: "优化 Next.js 首屏速度与重构核心页面时必触发。",
    },
    popularityScore: 73000,
    popularityLabel: "Vercel Official",
    installCmd: "npx skills add vercel-labs/agent-skills",
  },
  {
    id: "mcp-firecrawl",
    category: "skills",
    name: "Firecrawl MCP",
    url: "https://github.com/mendableai/firecrawl-mcp-server",
    badge: { en: "Web Research MCP", zh: "全网抓取调研 MCP" },
    freeTier: { en: "500 pages Free", zh: "免费 500 页抓取" },
    summary: {
      en: "Crawls and converts any live competitor site, pricing page, or docs into clean LLM-ready Markdown.",
      zh: "把任意竞品官网、定价页或技术文档干净转成 Markdown 喂给 AI 做深度调研。",
    },
    whenToUse: {
      en: "Use for automated competitor teardowns, SEO audits & live web research.",
      zh: "做竞品拆解、SEO 竞品对比与实时网页信息提取时非常强。",
    },
    popularityScore: 69000,
    popularityLabel: "★ 15k+ Ecosystem",
    installCmd: "npx -y firecrawl-mcp",
  },
  {
    id: "skill-awesome-agent-skills",
    category: "skills",
    name: "JackyST0/awesome-agent-skills",
    url: "https://github.com/JackyST0/awesome-agent-skills",
    badge: { en: "Cross-IDE Index", zh: "全平台 Skills 导航" },
    freeTier: { en: "Open Source Index", zh: "开源持续更新" },
    summary: {
      en: "Curated catalog of verified SKILL.md packs for Claude Code, Cursor & Copilot sorted by domain.",
      zh: "跨 Claude Code / Cursor / Copilot 的高质量 Skills 分类索引库，覆盖开发、测试、设计、写作。",
    },
    whenToUse: {
      en: "Your bookmarkable hub whenever you want a vetted Skill for a new workflow.",
      zh: "需要某个垂直领域的现成 Skill 时先来这里淘。",
    },
    popularityScore: 65000,
    popularityLabel: "100+ Verified Skills",
  },
  {
    id: "skill-mattpocock",
    category: "skills",
    name: "mattpocock/skills",
    url: "https://github.com/mattpocock/skills",
    badge: { en: "TypeScript Skills", zh: "TS 与架构实战" },
    freeTier: { en: "Open Source · GitHub", zh: "开源免费" },
    summary: {
      en: "Pragmatic everyday engineering skills from Matt Pocock keeping AI diffs tight and TypeScript clean.",
      zh: "TypeScript 大神 Matt Pocock 自用工程 Skills，专治 AI 过度抽象和乱改无关文件。",
    },
    whenToUse: {
      en: "Ideal for Next.js / TypeScript solo founders maintaining long-term codebases.",
      zh: "写 TypeScript SaaS 时常驻，保持代码长期干净可控。",
    },
    popularityScore: 62000,
    popularityLabel: "Top TS Skills",
    installCmd: "npx skills add mattpocock/skills",
  },
  {
    id: "skill-taste-design",
    category: "skills",
    name: "Leonxlnx/taste-skill",
    url: "https://github.com/Leonxlnx/taste-skill",
    badge: { en: "Anti-Slop UI Skill", zh: "反 AI 味审美 Skill" },
    freeTier: { en: "Open Source · GitHub", zh: "开源免费" },
    summary: {
      en: "Strict typography, spacing & art-direction constraints so AI stops generating purple-gradient slop.",
      zh: "强约束字号层级、留白节奏与克制配色，专门消除 AI 前端廉价紫渐变感。",
    },
    whenToUse: {
      en: "Pair with shadcn/ui when building SaaS landing pages and pricing tables.",
      zh: "搭配 shadcn/ui 做官网首屏和定价页，质感立刻提一档。",
    },
    popularityScore: 58000,
    popularityLabel: "Trending UI Skill",
  },
  {
    id: "skill-seo-audit",
    category: "skills",
    name: "seo-audit",
    url: "https://skills.sh",
    badge: { en: "Technical SEO Skill", zh: "SEO 体检 Skill" },
    freeTier: { en: "Open Skill · skills.sh", zh: "开源可装" },
    summary: {
      en: "Audits meta tags, canonical URLs, sitemaps, structured JSON-LD, Core Web Vitals & internal links.",
      zh: "上线前自动扫描 Meta 标签、Sitemap、JSON-LD 结构化数据与内链缺陷。",
    },
    whenToUse: {
      en: "Run right before submitting your sitemap to Google Search Console.",
      zh: "提交 Google Search Console 前必跑一遍，确保零收录硬伤。",
    },
    popularityScore: 55000,
    popularityLabel: "Top SEO Skill",
    installCmd: "npx skills add seo-audit",
  },
  {
    id: "skill-systematic-debugging",
    category: "skills",
    name: "systematic-debugging",
    url: "https://github.com/obra/superpowers",
    badge: { en: "Root-Cause Debug", zh: "系统化排错 Skill" },
    freeTier: { en: "Open Skill", zh: "开源可装" },
    summary: {
      en: "Forces agents to reproduce errors and prove root cause before proposing any fix — zero blind guessing.",
      zh: "强制 AI 先复现报错、查日志定位根因再改代码，杜绝盲猜越改越乱。",
    },
    whenToUse: {
      en: "Invoke on any flaky auth, webhook, build, or production bug.",
      zh: "遇到鉴权、支付 Webhook 或诡异线上 Bug 时第一时间触发。",
    },
    popularityScore: 52000,
    popularityLabel: "Core Debug Skill",
  },
  {
    id: "skill-humanizer",
    category: "skills",
    name: "humanizer / humanizer-zh",
    url: "https://skills.sh",
    badge: { en: "Anti-AI-Fluff Copy", zh: "中英去 AI 味 Skill" },
    freeTier: { en: "Open Skill · skills.sh", zh: "开源可装" },
    summary: {
      en: "Strips corporate AI tells ('delve', 'revolutionary', forced triads) so launch posts sound genuinely human.",
      zh: "专门去除中英文发帖文案里的“翻译腔、排比套话、营销虚词”，像真创始人说话。",
    },
    whenToUse: {
      en: "Always run on Show HN, Reddit, V2EX & X launch posts before hitting publish.",
      zh: "发 Show HN / Reddit / V2EX / 小红书之前过一遍，防被社区群嘲。",
    },
    popularityScore: 49000,
    popularityLabel: "Top Copy Skill",
    installCmd: "npx skills add humanizer",
  },
  {
    id: "skill-verification",
    category: "skills",
    name: "verification-before-completion",
    url: "https://github.com/obra/superpowers",
    badge: { en: "Release Gate Skill", zh: "交付前实测门禁" },
    freeTier: { en: "Open Skill", zh: "开源可装" },
    summary: {
      en: "Requires concrete build, test, and live HTTP verification evidence before claiming any task is done.",
      zh: "强制 AI 在宣称“已修复/已完成”前必须跑完构建、测试并给出真实输出证据。",
    },
    whenToUse: {
      en: "Keep active on every production SaaS repo to eliminate half-tested commits.",
      zh: "生产项目常驻，彻底杜绝 AI “以为修好了其实没跑通”。",
    },
    popularityScore: 46000,
    popularityLabel: "QA Guardrail",
  },
  {
    id: "skill-wshobson-agents",
    category: "skills",
    name: "wshobson/agents",
    url: "https://github.com/wshobson/agents",
    badge: { en: "Cross-IDE Agents", zh: "跨 IDE 复用套件" },
    freeTier: { en: "Open Source · GitHub", zh: "开源免费" },
    summary: {
      en: "Write reusable Markdown agents once and compile across Claude Code, Cursor, Codex & OpenCode.",
      zh: "一套 Markdown 规则同时适配 Claude Code / Cursor / Codex，切换工具零迁移成本。",
    },
    whenToUse: {
      en: "Best if you switch between Cursor and Claude Code across different projects.",
      zh: "同时在用 Cursor 和 Claude Code 的多工具独立开发者必看。",
    },
    popularityScore: 43000,
    popularityLabel: "Multi-IDE Pack",
  },
  {
    id: "skill-saas-growth",
    category: "skills",
    name: "saas-indie-growth-playbook",
    url: "https://indiehackers.cv/launch",
    badge: { en: "Web SaaS Playbook", zh: "出海 SaaS 全链路" },
    freeTier: { en: "Indie Playbook Skill", zh: "实战沉淀复用" },
    summary: {
      en: "Encodes end-to-end Web SaaS build & launch: Stripe/Creem, legal pages, SEO, cold-start & anti-abuse.",
      zh: "把出海 Web SaaS 从定位、Stripe/Creem 收款、合规页、SEO 到冷启动全流程沉淀为 Skill。",
    },
    whenToUse: {
      en: "Invoke when planning, auditing, or monetizing any new Next.js SaaS.",
      zh: "每开一个新 Web SaaS 站点时触发，确保零漏项一次上线。",
    },
    popularityScore: 40000,
    popularityLabel: "Indie SaaS SOP",
  },
  {
    id: "skill-ios-growth",
    category: "skills",
    name: "ios-indie-growth-playbook",
    url: "https://indiehackers.cv/launch",
    badge: { en: "iOS Monetization", zh: "iOS 独立变现全链路" },
    freeTier: { en: "Indie Playbook Skill", zh: "实战沉淀复用" },
    summary: {
      en: "Covers StoreKit 2 paywalls, ASO localization, review diversion, Apple 3.1.2/4.3 checks & viral share cards.",
      zh: "覆盖 StoreKit 2 付费墙、4 国 ASO、爽点好评防差评、苹果防拒审清单与裂变卡片。",
    },
    whenToUse: {
      en: "Invoke before shipping or monetizing any SwiftUI / iOS indie app.",
      zh: "每次做 iOS 独立 App 上架和加内购前触发，一次过审率极高。",
    },
    popularityScore: 39000,
    popularityLabel: "Indie iOS SOP",
  },
];

export const AI_COST_RULES: { title: BilingualText; detail: BilingualText }[] = [
  {
    title: { en: "1. Tiered Model Routing", zh: "1. 分层模型路由（省 80% 账单）" },
    detail: {
      en: "Use DeepSeek / Gemini Flash-Lite for 90% of routine extraction, copy & classification; reserve heavy reasoning models only for paid Pro flows.",
      zh: "90% 的提取、翻译、常规文案用 DeepSeek / Gemini Flash-Lite；高单价推理模型只留给付费 Pro 核心功能。",
    },
  },
  {
    title: { en: "2. Scheduled Batch > Real-Time", zh: "2. 定时批处理替代实时高频调用" },
    detail: {
      en: "Pre-compute daily digests, summaries, and scores via Cron jobs and cache results in Postgres instead of calling LLMs on every page view.",
      zh: "能用 Cron 每天定时生成入库的内容（如每日精选、周报摘要），绝不在用户每次刷新页面时实时调 API。",
    },
  },
  {
    title: { en: "3. Prompt Caching & Token Caps", zh: "3. 稳定系统提示词 + 严格 Token 上限" },
    detail: {
      en: "Keep system prompts static to hit automatic prefix caching, trim user input length, and enforce strict JSON schemas with max_tokens.",
      zh: "固定 System Prompt 吃满前缀缓存折扣，截断超长用户输入，强制结构化 JSON 输出并限制 max_tokens。",
    },
  },
  {
    title: { en: "4. Server-Side Auth & Quotas", zh: "4. 强制登录鉴权 + 服务端配额限流" },
    detail: {
      en: "Never expose unauthenticated AI endpoints; enforce per-user daily/monthly quotas on the server so bots or abusers can't drain your balance.",
      zh: "所有 AI 接口必须校验登录（401），按 Free / Pro 在服务端限制每日调用次数，彻底杜绝被脚本刷爆账单。",
    },
  },
];

export const IOS_INDIE_PLAYBOOK: { title: BilingualText; detail: BilingualText }[] = [
  {
    title: { en: "Small Business Program (15%)", zh: "申请苹果 15% 小型企业费率" },
    detail: {
      en: "Annual App Store revenue under $1M qualifies for 15% commission instead of 30% — apply immediately after joining Apple Developer.",
      zh: "年营收 100 万美元以下可从 30% 抽成降到 15%，注册开发者账号后第一时间申请。",
    },
  },
  {
    title: { en: "Local-First + Free Trial Paywall", zh: "本地优先 + 首屏引导免费试用" },
    detail: {
      en: "Use SwiftData + iCloud for near-zero server costs, and show a clear annual-with-7-day-trial paywall right after onboarding.",
      zh: "SwiftData + iCloud 几乎零运维成本；新手引导结束即展示“年付 7 天免费试用”Paywall，转化率最高。",
    },
  },
  {
    title: { en: "Review Prompt & Feedback Diversion", zh: "爽点好评弹窗 + 差评分流" },
    detail: {
      en: "Trigger SKStoreReviewController right after a win; route unhappy users to an in-app feedback email so 1-star rants stay off the App Store.",
      zh: "仅在用户完成核心任务后轻弹评分；不满意先引导发邮件反馈，把 4.8★ 评分稳稳护住。",
    },
  },
  {
    title: { en: "App Review Anti-Rejection Checklist", zh: "提审防拒审核心清单" },
    detail: {
      en: "Include visible Restore Purchases button, subscription duration/price/auto-renew copy, Privacy & Terms links, and demo account if login is required.",
      zh: "必带「恢复购买」按钮、清晰的订阅周期与自动续费说明、隐私与条款链接，以及可供审核员直接体验的测试路径。",
    },
  },
];

export const RISK_OPS_PLAYBOOK: {
  title: BilingualText;
  detail: BilingualText;
}[] = [
  {
    title: {
      en: "1. Stripe Disputes & Account Freeze (<0.75%)",
      zh: "1. 防 Stripe 拒付争议与封号（红线 <0.75%）",
    },
    detail: {
      en: "Enable Stripe Radar 3DS rules, send clear receipts with your brand descriptor, offer fast self-serve refunds, and keep a backup MoR rail (Creem/Paddle) ready.",
      zh: "开启 Stripe Radar 3DS 风控、把账单商户名写成你的产品域名防误认盗刷、提供爽快自助退款，并预备 Creem/Paddle 备用通道防单点冻结。",
    },
  },
  {
    title: {
      en: "2. Multi-Account & Free-Tier Abuse",
      zh: "2. 防羊毛党多账号白嫖 AI 额度",
    },
    detail: {
      en: "Require verified login (401) on all AI endpoints, block disposable email domains, enforce server-side IP/user rate limits, and never grant huge free token balances.",
      zh: "所有 AI 接口强制 `401` 鉴权，封禁常见临时邮箱域名，在服务端按用户+IP 双重限流，免费档只给够体验“核心爽点”的最小额度。",
    },
  },
  {
    title: {
      en: "3. Secret Hygiene & Fast Rotation",
      zh: "3. 密钥隔离与泄露应急轮换",
    },
    detail: {
      en: "Never commit .env files or print keys in logs/CLI args; lock DB billing columns with Postgres triggers, and know how to rotate API + webhook secrets in 5 minutes.",
      zh: "绝不提交 .env 或在日志/命令行参数里回显密钥；数据库用触发器锁死会员字段；一旦怀疑泄露，第一时间同时轮换 API Key 和 Webhook 签名密钥。",
    },
  },
  {
    title: {
      en: "4. Cross-Border Tax, EU DSA & App Review",
      zh: "4. 跨境税务、欧盟 DSA 与平台审核",
    },
    detail: {
      en: "Use MoR (Creem/Paddle) to offload global VAT; complete Apple EU DSA trader info; add Report/Block for UGC & AI content to pass App Store 4.3 / 2.1 / 3.1.2 checks.",
      zh: "无海外公司用 MoR 自动代缴全球税；iOS 尽早完善欧盟 DSA 交易者信息；含 UGC 或 AI 生成内容务必补齐举报/屏蔽按钮防苹果拒审。",
    },
  },
  {
    title: {
      en: "5. 24/7 Health Checks & Email Deliverability",
      zh: "5. 24/7 探活告警与邮件到达率",
    },
    detail: {
      en: "Expose /api/health to Better Stack/UptimeRobot, wire Sentry for crashes, and verify DKIM/SPF/DMARC + real reply_to + one-click unsubscribe on your sending domain.",
      zh: "给每个项目暴露 /api/health 接 Better Stack/UptimeRobot，报错接 Sentry；发信域名配齐 DKIM/SPF/DMARC + 真实 reply_to + 一键退订防进垃圾箱。",
    },
  },
  {
    title: {
      en: "6. Beat AI Commoditization & Solo Burnout",
      zh: "6. 对抗 AI 套壳同质化与防个人倦怠",
    },
    detail: {
      en: "Compete on niche workflow depth, design craft & distribution rather than raw prompts; stop refreshing Stripe every hour and automate repetitive support with clear FAQs.",
      zh: "纯套壳几天就被抄，护城河在于细分工作流、好审美与稳定分发渠道；减少焦虑刷看板，用清晰 FAQ 和自助账单门户把时间还给产品迭代。",
    },
  },
];

export const CHANNEL_PLAYBOOK: ChannelPlaybookItem[] = [
  // Global Channels
  {
    id: "ch-ph",
    region: "global",
    name: "Product Hunt",
    url: "https://www.producthunt.com",
    bestFor: {
      en: "Developer tools, AI SaaS, design & productivity products",
      zh: "出海 SaaS、AI 工具、设计/效率类产品拿首批曝光与高权重外链",
    },
    playbook: {
      en: "Launch Tue–Thu 00:01 PT, prepare 1270×760 visuals + 30s GIF, post a genuine Maker First Comment explaining the story & pricing, and reply to every comment within 15 min.",
      zh: "选周二至周四美西 00:01 发布，准备 1270×760 宣传图 + 30 秒动图，第一时间发真诚的 Maker 首评讲清痛点与定价，15 分钟内回复每一条评论。",
    },
    avoid: {
      en: "Never buy upvotes or DM strangers asking for votes — PH's anti-spam filter strips them instantly.",
      zh: "切忌刷票或私信陌生人拉票，PH 反作弊算法会直接清票降权。",
    },
    cadence: { en: "Major launches / v2.0 milestones", zh: "大版本发布 / v2.0 里程碑" },
  },
  {
    id: "ch-hn",
    region: "global",
    name: "Hacker News (Show HN)",
    url: "https://news.ycombinator.com/show",
    bestFor: {
      en: "Dev tools, open-source, technical SaaS, engineering-heavy apps",
      zh: "开发者工具、开源项目、技术含量高的 SaaS，转化极客付费用户极强",
    },
    playbook: {
      en: "Use plain factual title 'Show HN: Name – what it does'. Make it tryable in 1 click without signup wall, and write a candid technical comment about architecture & trade-offs.",
      zh: "标题去营销味（Show HN: 产品名 – 一句话事实描述），尽量免登录直接可试玩，在评论区坦诚分享架构取舍与踩坑。",
    },
    avoid: {
      en: "No buzzwords ('revolutionary AI-powered'), no login wall on landing page, no asking friends to upvote.",
      zh: "忌夸大形容词（颠覆/革命性）、忌一进来就强制登录、忌叫人刷赞。",
    },
    cadence: { en: "1x per major technical release", zh: "每次硬核技术版本 1 次" },
  },
  {
    id: "ch-reddit",
    region: "global",
    name: "Reddit (Niche Subreddits)",
    url: "https://www.reddit.com",
    bestFor: {
      en: "Hyper-specific niches (r/TeslaModel3, r/EnglishLearning, r/SideProject, r/SaaS)",
      zh: "几乎所有垂直细分产品（如特斯拉车主、英语学习、效率工具、r/SideProject）",
    },
    playbook: {
      en: "Share a genuinely helpful teardown or story first; mention your tool naturally only when relevant, or use designated feedback threads (Share Your Project).",
      zh: "先在目标细分板块发干货经验/对比评测，或趁别人求助时真诚推荐；发自己项目要讲真实故事并诚恳求 Roast/建议。",
    },
    avoid: {
      en: "Never spam bare links from a brand-new 0-karma account — instant shadowban.",
      zh: "严禁 0 积分新号直接甩链接硬广，极易被板块直接删帖封号。",
    },
    cadence: { en: "Ongoing helpful replies + 1–2x/mo story posts", zh: "日常真诚回复 + 每月 1–2 篇故事帖" },
  },
  {
    id: "ch-x",
    region: "global",
    name: "X (Twitter · Build in Public)",
    url: "https://x.com",
    bestFor: {
      en: "Founder brand, indie community, dev/AI/iOS makers, viral share cards",
      zh: "个人 IP 沉淀、独立开发圈连接、周五战报与病毒式分享卡片",
    },
    playbook: {
      en: "Post concrete progress with screenshots/metrics (first $1, shipping a fix, real lessons). Reply thoughtfully under larger accounts in your niche daily.",
      zh: "发带真实截图与数据的进展（第一美元、解决某个具体 bug、上线实录），每天在细分赛道大号评论区留高质量回复。",
    },
    avoid: {
      en: "Don't only talk to other indie hackers if your actual buyers are non-tech users.",
      zh: "如果你的付费客户不是开发者，别只困在 #buildinpublic 同温层里自嗨。",
    },
    cadence: { en: "3–5x/week + Friday Digest", zh: "每周 3–5 条 + 每周五战报" },
  },
  {
    id: "ch-seo-aso",
    region: "global",
    name: "Google SEO & App Store ASO",
    url: "https://search.google.com/search-console",
    bestFor: {
      en: "Compounding 24/7 free organic traffic for Web SaaS & iOS Apps",
      zh: "Web SaaS 与 iOS App 最稳的 24 小时免费自然流量底座",
    },
    playbook: {
      en: "Web: submit sitemap to GSC on Day 1, build 'X vs Y' comparison pages & free mini-tools, get 20+ directory backlinks. iOS: localize EN/ZH/JA/KO titles & target medium-competition keywords.",
      zh: "Web：第 1 天交 GSC sitemap，做竞品对比页 + 免费小工具 + 60+ 导航站外链；iOS：做好中/英/日/韩元数据本地化，专攻中等竞争度长尾词。",
    },
    avoid: {
      en: "Don't stuff generic keywords ('AI assistant') or wait 3 months to submit sitemap.",
      zh: "别去卷超级大词（如 AI Assistant），也别上线几个月后才想起来提交索引。",
    },
    cadence: { en: "Weekly content / monthly ASO keyword refresh", zh: "每周新内容 / 每月调一次 ASO 词" },
  },

  // Chinese Channels
  {
    id: "ch-v2ex",
    region: "cn",
    name: "V2EX（/go/create 分享创造）",
    url: "https://www.v2ex.com/go/create",
    bestFor: {
      en: "Chinese developers, iOS apps, SaaS utilities & open-source tools",
      zh: "中文程序员、高效工具、iOS 独立 App、开源项目首批种子用户",
    },
    playbook: {
      en: "Post in /go/create: explain why you built it, tech stack, live demo link, and give away 10–20 Pro redeem codes in the comments to spark genuine feedback.",
      zh: "发在「分享创造」节点：讲清自己遇到的痛点、技术栈、在线体验地址，并在评论区抽送 10–20 个 Pro/App 兑换码，互动与转化率极高。",
    },
    avoid: {
      en: "Never write soft-ad PR tone or hide paid walls without explaining clearly.",
      zh: "忌公众号软文腔、忌隐瞒收费点，V 友非常看重真诚与直接给体验。",
    },
    cadence: { en: "Launch v1.0 & major milestones", zh: "首发与大版本迭代" },
  },
  {
    id: "ch-jike",
    region: "cn",
    name: "即刻（独立开发者圈子）",
    url: "https://web.okjike.com",
    bestFor: {
      en: "Chinese indie makers, early adopters, iOS apps & Build in Public logs",
      zh: "中文独立开发圈、早期尝鲜用户、iOS App 与出海 SaaS 交流",
    },
    playbook: {
      en: "Post in '独立开发者' / '出海去' topics with clean product screenshots, real numbers, and honest lessons. Great for finding first beta testers and peers.",
      zh: "发在「独立开发者」「出海去」等圈子，配高清产品图/实录卡片 + 真实复盘，最容易收获第一批高质量反馈和同行转发。",
    },
    avoid: {
      en: "Avoid pure link drops without context or screenshots.",
      zh: "不要只丢一条干巴巴的链接，带图 + 真实经历互动高 5 倍。",
    },
    cadence: { en: "1–3x/week progress & launches", zh: "每周 1–3 条进展与发版记录" },
  },
  {
    id: "ch-xhs",
    region: "cn",
    name: "小红书（痛点场景图文）",
    url: "https://www.xiaohongshu.com",
    bestFor: {
      en: "Consumer iOS apps (English learning, habits, Tesla/car, journaling, personal finance)",
      zh: "消费级 iOS App（英语学习、习惯/时间线、特斯拉车主、个人记账、生活效率）转化极强",
    },
    playbook: {
      en: "Lead with a relatable pain-point cover ('How I solved X in 5 mins'), show real app screenshots in slides 2–4, and guide interested readers naturally in comments/profile.",
      zh: "首图打具体场景痛点（别一上来像广告），第 2–4 张放真实使用效果和界面截图，在评论区自然答疑引导搜 App Store 名称。",
    },
    avoid: {
      en: "Never put external URLs or QR codes directly in posts — triggers instant traffic throttling.",
      zh: "严禁正文直接放外链/二维码/硬广导流词，会被立刻限流；引导搜索 App 名称最安全。",
    },
    cadence: { en: "2–4 scenario posts/week", zh: "每周 2–4 篇不同痛点场景图文" },
  },
  {
    id: "ch-sspai-ruanyf",
    region: "cn",
    name: "少数派 / 阮一峰科技爱好者周刊",
    url: "https://github.com/ruanyf/weekly/issues",
    bestFor: {
      en: "Polished indie iOS/Mac apps, open-source projects & thoughtful web tools",
      zh: "精致 iOS/Mac 独立 App、开源项目、高质感 Web 工具拿精准长尾流量",
    },
    playbook: {
      en: "Submit open-source or useful tools to ruanyf/weekly GitHub Issues; pitch a 'How I built X' workflow article to sspai for high-intent paying readers.",
      zh: "开源/实用工具可去 ruanyf/weekly 提 Issue 自荐；精致效率 App 可向少数派投稿「幕后开发与使用场景」长文，读者付费意愿极高。",
    },
    avoid: {
      en: "Don't submit half-baked demos — editors only pick clean, ready-to-use products.",
      zh: "半成品不要投，编辑只收录体验完整、设计干净的成熟作品。",
    },
    cadence: { en: "1x per polished product", zh: "产品打磨成熟后投稿 1 次" },
  },
];
