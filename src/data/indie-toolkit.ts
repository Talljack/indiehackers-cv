export interface BilingualText {
  en: string;
  zh: string;
}

export interface RoadmapTask {
  id: string;
  title: BilingualText;
  tip: BilingualText;
  actionHref?: string;
  actionTab?: "roadmap" | "stack" | "directories" | "copy" | "poster";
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
  | "global"
  | "ios"
  | "ai_cost"
  | "design"
  | "skills";

export interface ToolkitItem {
  id: string;
  category: ToolkitCategory;
  name: string;
  url: string;
  badge: BilingualText;
  freeTier: BilingualText;
  summary: BilingualText;
  whenToUse: BilingualText;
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
      en: "Trap: Building a two-sided marketplace or free utility with no clear buyer.",
      zh: "避坑：新手最容易掉进「双边市场冷启动」和「纯免费工具难变现」两个坑。",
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
          zh: "重点看工具效率、细分 SaaS、垂直 iOS App 的定价与客单价。",
        },
        actionHref: "/#directory",
        actionLabel: { en: "Browse Projects", zh: "逛项目库" },
      },
      {
        id: "val-2",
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
        id: "val-3",
        title: {
          en: "Define a 1-sentence value prop & paid tier on Day 1",
          zh: "第 1 天就写清一句话定位和收费点（别等有流量再想变现）",
        },
        tip: {
          en: "Format: [Who] gets [Outcome] in [Time] without [Pain].",
          zh: "模板：帮【谁】在【多短时间】内解决【什么具体痛点】，Pro 卖什么权益。",
        },
      },
      {
        id: "val-4",
        title: {
          en: "Ship a 48-hour MVP or clickable waitlist page",
          zh: "48 小时内做出可体验 MVP 或带预约表单的落地页",
        },
        tip: {
          en: "Cut 80% of nice-to-have settings; keep only the single aha-moment loop.",
          zh: "砍掉 80% 边角设置，只保留让用户眼前一亮的 1 个核心闭环。",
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
          en: "Set 3-tier pricing: Monthly + Annual (save 35%+) + Early Lifetime",
          zh: "设计三档定价锚点：月付 + 年付（最划算）+ 早期 Lifetime 买断",
        },
        tip: {
          en: "Lifetime deals generate fast early cashflow and loyal evangelists.",
          zh: "冷启动期给前 100 名用户推买断价，最容易快速拿到第一批现金流和种子口碑。",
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
          en: "Pre-launch 24h check: OG cards, favicon, mobile layout & GSC sitemap",
          zh: "上线前 24h 体检：分享 OG 海报、真实图标、手机端适配、提交 Google Search Console",
        },
        tip: {
          en: "Submit /sitemap.xml to GSC on Day 1 so Google starts indexing immediately.",
          zh: "第 1 天就把 sitemap.xml 交到 Google Search Console，别等一个月后才想起来。",
        },
      },
      {
        id: "ln-2",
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
        id: "ln-3",
        title: {
          en: "Publish native launch posts across PH, Show HN, Reddit, X, V2EX & Jike",
          zh: "按平台语境发首发帖（PH / Show HN / Reddit / X / V2EX / 即刻 / 小红书）",
        },
        tip: {
          en: "V2EX loves promo code giveaways; Show HN loves tech architecture; XHS loves visual pain-point stories.",
          zh: "V2EX 适合评论区送码、Show HN 讲技术取舍、小红书用真实痛点图文引流。",
        },
        actionTab: "copy",
        actionLabel: { en: "Generate Copy", zh: "生成 6 平台文案" },
      },
      {
        id: "ln-4",
        title: {
          en: "Prepare 1270×760 gallery visuals & 30s demo GIF",
          zh: "准备 1270×760 PH 宣传图与 30 秒核心操作录屏 GIF",
        },
        tip: {
          en: "Show the output in the first 3 seconds — never start with a login screen.",
          zh: "前 3 秒直接展示结果和爽点，千万别从登录注册页开始录。",
        },
        actionTab: "poster",
        actionLabel: { en: "Make PH Poster", zh: "生成宣传图" },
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
          en: "Capture emails & automate weekly lifecycle / digest emails",
          zh: "做好邮件留存：首页 Newsletter 捕获 + 欢迎信 + 试用期提醒 + 每周精选",
        },
        tip: {
          en: "Own your audience via Resend instead of relying 100% on social algorithms.",
          zh: "社交平台算法会变，邮箱列表是你真正带得走的私域资产。",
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
          en: "Cross-promote your own apps inside settings / footers (zero-CAC growth)",
          zh: "在自己多款 App 设置页 / 网站页脚做「More Apps」零成本交叉导流",
        },
        tip: {
          en: "Every new app lifts your entire portfolio when users already trust your taste.",
          zh: "老用户最容易为你的下一款作品买单，iOS 独立开发者尤其有效。",
        },
      },
      {
        id: "sc-2",
        title: {
          en: "Publish your verified Proof-of-Work CV & ship weekly Friday Digests",
          zh: "把所有已发版作品沉淀到个人 CV，坚持每周五发 Build in Public 战报",
        },
        tip: {
          en: "A verified portfolio attracts sponsors, acquirers, and high-ticket consulting.",
          zh: "一份带真实作品与收入验真的主页，会自动吸来赞助商、收购方与合作机会。",
        },
        actionHref: "/dashboard",
        actionLabel: { en: "Open Studio", zh: "去工作台" },
      },
      {
        id: "sc-3",
        title: {
          en: "Know Micro-SaaS exit math (3x–5x ARR) & keep clean financials",
          zh: "了解 Micro-SaaS 退出估值（通常 3x–5x ARR），保持账目与代码交接清晰",
        },
        tip: {
          en: "Clean Stripe metrics, low support overhead & clear docs maximize exit multiple.",
          zh: "低客服负担 + 清晰文档 + 可验证收入曲线，决定你的项目能不能卖出高倍数。",
        },
        actionHref: "/for-sale",
        actionLabel: { en: "For-Sale Room", zh: "看尽调市场" },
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
  // Global & Payments
  {
    id: "nextjs-vercel",
    category: "global",
    name: "Next.js + Vercel",
    url: "https://vercel.com",
    badge: { en: "Web Stack", zh: "Web 主力栈" },
    freeTier: { en: "Hobby Free (2 Crons)", zh: "Hobby 免费（含 2 个 Cron）" },
    summary: {
      en: "Full-stack React + API routes + Edge OG images + zero-config global CDN.",
      zh: "前后端一体 + 动态 OG 海报 + 全球 CDN 自动部署，单人开发效率最高。",
    },
    whenToUse: {
      en: "Default choice for 90% of Web SaaS, directories, and AI web apps.",
      zh: "90% Web SaaS、目录站、AI 工具站的默认首选。",
    },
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
      zh: "一站解决 Postgres、Google/GitHub/邮箱登录、RLS 权限隔离和头像存储。",
    },
    whenToUse: {
      en: "Always enable RLS + trigger guards on privileged billing columns.",
      zh: "务必开启 RLS，并用触发器锁死 plan 等付费字段防止客户端篡改。",
    },
  },
  {
    id: "resend",
    category: "global",
    name: "Resend",
    url: "https://resend.com",
    badge: { en: "Transactional & Digest Email", zh: "出海邮件引擎" },
    freeTier: { en: "3,000 emails/mo Free", zh: "每月 3,000 封免费" },
    summary: {
      en: "Modern email API with easy DKIM/SPF domain verification and high inbox placement.",
      zh: "配好自有域名 DKIM/SPF 后到达率极高，适合欢迎信、商机提醒与每周战报。",
    },
    whenToUse: {
      en: "Always set a real reply_to inbox and RFC 8058 one-click unsubscribe.",
      zh: "记得配置真实 reply_to 邮箱与一键退订链接，防止进垃圾箱。",
    },
  },
  {
    id: "stripe-creem",
    category: "global",
    name: "Stripe / Creem / Paddle",
    url: "https://stripe.com",
    badge: { en: "Global USD Billing", zh: "全球美金收款" },
    freeTier: { en: "Pay-as-you-go only", zh: "无月租，成交才扣手续费" },
    summary: {
      en: "Accept global cards & Apple Pay with webhooks and self-serve billing portals.",
      zh: "接 Checkout + Webhook 自动开通会员，配 Billing Portal 让用户自助管订阅。",
    },
    whenToUse: {
      en: "Use MoR (Creem/Paddle) if you don't have a US/HK company yet.",
      zh: "前期没海外主体直接上 Creem/Paddle，跑出稳定 MRR 后再考虑 Stripe。",
    },
  },

  // iOS Indie
  {
    id: "swiftui-swiftdata",
    category: "ios",
    name: "SwiftUI + SwiftData / CloudKit",
    url: "https://developer.apple.com/xcode/swiftui/",
    badge: { en: "Native iOS Stack", zh: "原生 iOS 标配" },
    freeTier: { en: "Built-in · Zero Server Cost", zh: "零服务器成本 · iCloud 免费同步" },
    summary: {
      en: "Build silky native iOS apps with local-first storage and free iCloud sync.",
      zh: "本地优先架构 + 免费 iCloud 同步，用户越多服务器成本几乎还是 0。",
    },
    whenToUse: {
      en: "Ideal for utility, habit, journaling, learning, and Tesla/car companion apps.",
      zh: "效率、习惯、记录、英语学习、车载等垂直工具 App 利润率最高。",
    },
  },
  {
    id: "storekit2-rc",
    category: "ios",
    name: "StoreKit 2 + RevenueCat",
    url: "https://www.revenuecat.com",
    badge: { en: "iOS Paywall & IAP", zh: "iOS 订阅变现" },
    freeTier: { en: "Free up to $2.5k MTR", zh: "月营收 $2.5k 以下免费" },
    summary: {
      en: "Subscription paywalls, free trials, remote paywall A/B tests, and MRR analytics.",
      zh: "快速上免费试用 Paywall、远程实验定价、实时看板与 Webhook 回调。",
    },
    whenToUse: {
      en: "Always include Restore Purchases + clear auto-renewal terms to pass App Review.",
      zh: "切记加「恢复购买」按钮和清晰续费说明，并申请苹果 15% 小型企业费率。",
    },
  },
  {
    id: "astro-aso",
    category: "ios",
    name: "Astro / AppFigures ASO",
    url: "https://tryastro.app",
    badge: { en: "App Store SEO", zh: "iOS 关键词 ASO" },
    freeTier: { en: "Low-cost indie plans", zh: "独立开发者友好定价" },
    summary: {
      en: "Track App Store keyword popularity vs difficulty and optimize localized metadata.",
      zh: "查美区/国区/日区关键词热度与竞争度，精准优化标题、副标题与关键词栏。",
    },
    whenToUse: {
      en: "Localize at least EN + ZH + JA; organic App Store search is free compounding traffic.",
      zh: "发版即做好中/英/日三语元数据，App Store 自然搜索是最稳的免费流量。",
    },
  },
  {
    id: "telemetrydeck",
    category: "ios",
    name: "TelemetryDeck",
    url: "https://telemetrydeck.com",
    badge: { en: "Privacy iOS Analytics", zh: "隐私友好埋点" },
    freeTier: { en: "100k signals/mo Free", zh: "每月 10 万次事件免费" },
    summary: {
      en: "Lightweight, GDPR-compliant analytics without invasive tracking dialogs (ATT).",
      zh: "无需弹讨厌的 ATT 追踪授权窗，轻量统计留存、Paywall 转化与核心功能使用率。",
    },
    whenToUse: {
      en: "Track onboarding drop-off, paywall view-to-trial rate, and feature usage.",
      zh: "重点埋 3 个漏斗：引导页完成率、Paywall 曝光→试用率、核心动作留存。",
    },
  },

  // AI API & Cost Control
  {
    id: "deepseek-api",
    category: "ai_cost",
    name: "DeepSeek API (V3 / R1)",
    url: "https://platform.deepseek.com",
    badge: { en: "Best Cost/Performance", zh: "极致性价比主力" },
    freeTier: { en: "Ultra-low token pricing + Cache", zh: "超低单价 + 自动上下文缓存" },
    summary: {
      en: "Fraction of flagship pricing with strong Chinese/English copywriting & JSON output.",
      zh: "中英双语质量极佳、JSON 稳定，价格只有旗舰模型的零头，适合批量生成与日常功能。",
    },
    whenToUse: {
      en: "Default engine for copywriting, summarization, translation & scheduled curation.",
      zh: "文案润色、双语翻译、每日自动采集评分的首选主力模型。",
    },
  },
  {
    id: "gemini-flash",
    category: "ai_cost",
    name: "Gemini Flash / Flash-Lite",
    url: "https://ai.google.dev",
    badge: { en: "Fast Multimodal & Cheap", zh: "高速多模态低成本" },
    freeTier: { en: "Generous free tier", zh: "开发者免费额度充裕" },
    summary: {
      en: "Sub-second latency for vision, audio, structured extraction, and high-volume tasks.",
      zh: "延迟极低且原生支持图片/音频/长上下文，非常适合 OCR、语音评分和实时交互。",
    },
    whenToUse: {
      en: "Route high-frequency / vision / audio requests here before touching heavy models.",
      zh: "图片理解、英语口语/听力辅助、高频结构化提取优先走 Flash 系列。",
    },
  },
  {
    id: "openrouter-aisdk",
    category: "ai_cost",
    name: "Vercel AI SDK + OpenRouter",
    url: "https://sdk.vercel.ai",
    badge: { en: "Model Routing & Fallbacks", zh: "多模型路由与兜底" },
    freeTier: { en: "Open Source SDK", zh: "开源免费" },
    summary: {
      en: "Unified streaming, tool-calling, structured output & instant provider fallback.",
      zh: "一套代码切换 DeepSeek / Gemini / Claude / OpenAI，某家限流时自动无缝切备选。",
    },
    whenToUse: {
      en: "Avoid vendor lock-in and route Free users to cheap models, Pro users to top models.",
      zh: "按 Free/Pro 分层路由模型，既保住体验又把单用户 AI 成本死死锁在毛利线内。",
    },
  },

  // Design & UI Components
  {
    id: "shadcn-ui",
    category: "design",
    name: "shadcn/ui + Tailwind CSS",
    url: "https://ui.shadcn.com",
    badge: { en: "UI Foundation", zh: "组件库首选" },
    freeTier: { en: "100% Open Source", zh: "完全开源免费" },
    summary: {
      en: "Copy-paste accessible React components you own completely — zero runtime bloat.",
      zh: "源码直接进项目、完全可控、无障碍规范完备，是现代独立 SaaS 的审美基准线。",
    },
    whenToUse: {
      en: "Start every Next.js SaaS with shadcn/ui + Lucide icons + crisp monospace numbers.",
      zh: "搭配 Lucide 图标 + 等宽数字字体，1 天搭出 Linear / Vercel 级别的精致界面。",
    },
  },
  {
    id: "magic-aceternity",
    category: "design",
    name: "Magic UI / Aceternity UI",
    url: "https://magicui.design",
    badge: { en: "Landing Polish", zh: "落地页动效组件" },
    freeTier: { en: "Core blocks Free", zh: "核心动效组件免费" },
    summary: {
      en: "Bento grids, spotlight cards, animated marquees, and crisp SaaS hero components.",
      zh: "现成的 Bento Grid、聚光灯卡片、流光边框、动态跑马灯，让首页告别简陋模板感。",
    },
    whenToUse: {
      en: "Use sparingly (1–2 hero accents) so the page feels crafted without slowing down.",
      zh: "克制使用 1–2 处点睛即可，避免满屏炫技动效影响加载速度和可读性。",
    },
  },
  {
    id: "v0-figma",
    category: "design",
    name: "v0 / Mobbin / Nano Banana",
    url: "https://mobbin.com",
    badge: { en: "Design Inspiration & Assets", zh: "设计参考与配图" },
    freeTier: { en: "Freemium", zh: "免费额度可用" },
    summary: {
      en: "Study real top-grossing iOS/Web paywalls on Mobbin; generate icons & covers with AI.",
      zh: "在 Mobbin 抄顶尖盈利 App 的引导页与 Paywall，用 AI 图像模型快速生成图标和海报。",
    },
    whenToUse: {
      en: "Never design a paywall or onboarding from scratch — study 5 proven winners first.",
      zh: "做 Paywall 和首屏前先看 5 个同类赚钱产品的真实截屏，转化率直接翻倍。",
    },
  },

  // Agent Skills
  {
    id: "skill-ui-ux",
    category: "skills",
    name: "ui-ux-pro-max / gemini-frontend-design",
    url: "https://skills.sh",
    badge: { en: "Design Skill", zh: "前端审美 Skill" },
    freeTier: { en: "Open Skill", zh: "开源可装" },
    summary: {
      en: "Gives AI coding agents curated palettes, typography pairings, Bento layouts & UX guardrails.",
      zh: "解决 AI 写前端“千篇一律紫渐变”的通病，内置 50+ 风格、配色、字体与交互规范。",
    },
    whenToUse: {
      en: "Invoke before building any landing page, dashboard, or redesign.",
      zh: "每次新建落地页、工作台或做 UI 改版前先触发，审美下限极高。",
    },
  },
  {
    id: "skill-growth-playbooks",
    category: "skills",
    name: "saas-indie-growth-playbook & ios-indie-growth-playbook",
    url: "https://skills.sh",
    badge: { en: "Monetization Skill", zh: "出海变现 Skill" },
    freeTier: { en: "Reusable Playbook", zh: "个人可沉淀复用" },
    summary: {
      en: "Encodes end-to-end SaaS/iOS monetization: StoreKit 2 / Stripe, ASO, review diversion, SEO & launch.",
      zh: "把独立开发全流程（收款、Paywall、ASO、SEO、合规页、冷启动清单）写成可复用 Skill。",
    },
    whenToUse: {
      en: "Keep updating your own growth Skill after every launch — it compounds across every app.",
      zh: "每发完一个产品就把踩坑经验补进自己的 Skill，越做越快、绝不踩第二次坑。",
    },
  },
  {
    id: "skill-react-seo",
    category: "skills",
    name: "vercel-react-best-practices & seo-audit",
    url: "https://skills.sh",
    badge: { en: "Perf & SEO Skill", zh: "性能与 SEO Skill" },
    freeTier: { en: "Open Skill", zh: "开源可装" },
    summary: {
      en: "Eliminates Next.js waterfalls, bloated bundles, missing OG/canonical tags & crawl errors.",
      zh: "上线前自动扫描 Next.js 性能瀑布、Meta/OG 标签、Sitemap 与结构化数据问题。",
    },
    whenToUse: {
      en: "Run as a pre-launch audit right before submitting to Google Search Console.",
      zh: "上线前跑一遍体检，确保首屏速度和 Google 收录零硬伤。",
    },
  },
  {
    id: "skill-humanizer-debug",
    category: "skills",
    name: "humanizer / systematic-debugging / verification-before-completion",
    url: "https://skills.sh",
    badge: { en: "Quality & Copy Skill", zh: "去 AI 味与工程质量" },
    freeTier: { en: "Open Skill", zh: "开源可装" },
    summary: {
      en: "Removes AI-sounding marketing fluff from launch posts and enforces real root-cause verification.",
      zh: "humanizer 专门去除推广文案的“AI 翻译腔”；后两个强制 AI 先复现根因、实测通过再交付。",
    },
    whenToUse: {
      en: "Essential when drafting PH/HN/Reddit posts and shipping solo without a QA team.",
      zh: "发社区帖前去 AI 味防被群嘲；写复杂支付/鉴权逻辑时防 AI 瞎猜乱改。",
    },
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
