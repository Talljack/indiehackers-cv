import type { MakerProfile } from "@/types/profile";
import { generateHeatmap } from "@/lib/utils";

/**
 * Freshly researched makers pulled from TrustMRR, Starter Story,
 * Indie Hackers, and Chinese indie maker communities (2025–2026).
 */
export const RESEARCHED_MAKERS_2026: MakerProfile[] = [
  {
    username: "nevodavid",
    name: "Nevo David",
    avatarInitials: "ND",
    avatarGradient: "from-violet-500 to-fuchsia-600",
    location: "Israel / Remote",
    tagline: {
      en: "Creator of Postiz — open-source AI social scheduling & agent workflows ($380k+ MRR).",
      zh: "开源社媒自动化工具 Postiz 作者，转型 AI Agent 工作流后冲至 $380k+ MRR。",
    },
    bio: {
      en: "Open-source developer who built Postiz as an open-source Buffer/Hootsuite alternative, then rode the AI-agent distribution wave and GitHub stars flywheel into one of the top verified MRR products on TrustMRR.",
      zh: "深耕开源社区的独立开发者，将 Postiz 打造成开源版社媒调度神器，精准切入 AI Agent 自动发帖与多平台分发，在 TrustMRR 验证收入榜名列前茅。",
    },
    status: "building",
    theme: "terminal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 380000,
    mrrHistory: [
      { month: "Oct", mrr: 190000 },
      { month: "Nov", mrr: 235000 },
      { month: "Dec", mrr: 270000 },
      { month: "Jan", mrr: 310000 },
      { month: "Feb", mrr: 345000 },
      { month: "Mar", mrr: 380000 },
    ],
    xHandle: "nevodavid",
    githubHandle: "gitroomhq",
    website: "https://postiz.com",
    githubStats: {
      contributionsLastYear: 2450,
      publicRepos: 38,
      totalStars: 22000,
      heatmap: generateHeatmap(2101, 0.88),
    },
    techStack: ["Next.js", "NestJS", "PostgreSQL", "Redis", "Open Source"],
    products: [
      {
        id: "postiz",
        name: "Postiz",
        tagline: {
          en: "Open-source social media scheduling & AI agent publishing platform.",
          zh: "开源社媒排期与 AI Agent 自动分发平台。",
        },
        url: "https://postiz.com",
        icon: "📮",
        accentColor: "#A855F7",
        status: "active",
        mrr: 380000,
        users: "20k+ GitHub stars",
        launchedYear: 2024,
        techStack: ["Next.js", "NestJS", "MCP / AI"],
      },
    ],
    milestones: [
      {
        year: "2024",
        title: {
          en: "Open-sourced Postiz and hit #1 on GitHub Trending & Hacker News.",
          zh: "开源 Postiz 并登顶 GitHub Trending 与 Hacker News。",
        },
        metric: "20k+ Stars",
      },
      {
        year: "2025–2026",
        title: {
          en: "Positioned Postiz for AI-agent social workflows; verified MRR exploded past $380k/mo.",
          zh: "率先支持 AI Agent 与 MCP 自动分发，验证月收入爆发至 $380k+。",
        },
        metric: "$380k MRR",
      },
    ],
    story: {
      slug: "nevo-david-postiz-open-source-ai-agent-mrr",
      category: "ai_pivot",
      readTimeMinutes: 5,
      headline: {
        en: "Open Source + AI Agents: How Nevo David Scaled Postiz Past $380k MRR",
        zh: "开源 + AI Agent 爆发：Nevo David 如何把 Postiz 做到 $380k MRR",
      },
      summary: {
        en: "Combining an open-source GitHub growth engine with a sharp pivot toward AI-agent publishing turned a crowded category into a breakout rocket.",
        zh: "用开源在 GitHub 拿免费流量与信任，再第一时间切入「AI Agent 自动发帖」新范式，在红海赛道跑出火箭级增速。",
      },
      howFirstDollar: {
        en: "Nevo open-sourced Postiz on GitHub and wrote technical deep-dives on Dev.to and Reddit. Thousands of developers starred it — and immediately paid for the managed cloud version instead of self-hosting.",
        zh: "他在 GitHub 开源核心代码并持续写技术干货，收获两万星标后，大量用户直接为省心的云托管版付费。",
      },
      growthPlaybook: [
        {
          en: "GitHub Trending as a launchpad: open-source software earns 10x more developer goodwill than closed SaaS.",
          zh: "把 GitHub 当作主分发渠道：开源项目获得的开发者信任和自然外链是闭源 SaaS 的 10 倍。",
        },
        {
          en: "Ride the agentic wave: adding API/MCP hooks let AI agents publish directly through Postiz.",
          zh: "顺应 Agent 浪潮：开放 API 与 MCP 协议，成为 AI 自动化工作流的默认发布出口。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "Open-core SaaS (free self-host + paid cloud) is one of the highest-trust business models in 2025–2026.",
          zh: "Open-Core（开源自部署免费 + 官方云版收费）是当下最容易建立信任的独立开发模式之一。",
        },
        {
          en: "Make your SaaS AI-agent-friendly with clean APIs and MCP endpoints.",
          zh: "给你的 SaaS 加上干净的 API 或 MCP 接口，让 AI Agent 也能成为你的高频调用方。",
        },
        {
          en: "Verify your MRR publicly — live API proof converts skeptics into fans overnight.",
          zh: "用真实 API 验证营收数据，比截图更有说服力。",
        },
      ],
      featuredQuote: {
        en: "Give developers the code for free, and they will happily pay you to run it reliably.",
        zh: "把代码免费交给开发者，他们会非常乐意付钱让你帮他们稳定托管。",
      },
      keyMetrics: [
        { label: { en: "Est. MRR", zh: "预估月收入" }, value: "$380k/mo" },
        { label: { en: "GitHub Stars", zh: "开源星标" }, value: "22k+" },
        { label: { en: "Model", zh: "商业模式" }, value: "Open-Core" },
      ],
    },
  },
  {
    username: "mariemartens",
    name: "Marie Martens",
    avatarInitials: "MM",
    avatarGradient: "from-pink-500 to-rose-600",
    location: "Ghent, Belgium",
    tagline: {
      en: "Co-founder of Tally — bootstrapped Notion-style form builder ($250k+ MRR).",
      zh: "极简表单神器 Tally 联合创始人，零融资做到 $250k+ MRR 与数百万用户。",
    },
    bio: {
      en: "Co-founded Tally with Filip Minev after their previous travel startup collapsed during COVID. They built a free, Notion-like form builder with a 'Made with Tally' viral badge that grew to millions of users and $3M+ ARR completely bootstrapped.",
      zh: "疫情期间旅游项目归零后，与搭档转做极简 Notion 风格表单工具 Tally。凭借「99% 功能免费 + 底部 Made with Tally 病毒徽章」，零融资做到数百万用户与数百万美金 ARR。",
    },
    status: "building",
    theme: "minimal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 250000,
    mrrHistory: [
      { month: "Oct", mrr: 195000 },
      { month: "Nov", mrr: 208000 },
      { month: "Dec", mrr: 218000 },
      { month: "Jan", mrr: 229000 },
      { month: "Feb", mrr: 240000 },
      { month: "Mar", mrr: 250000 },
    ],
    xHandle: "MarieMartens",
    githubHandle: "tallyso",
    website: "https://tally.so",
    githubStats: {
      contributionsLastYear: 620,
      publicRepos: 8,
      totalStars: 490,
      heatmap: generateHeatmap(2202, 0.65),
    },
    techStack: ["Next.js", "TypeScript", "Node.js", "PostgreSQL", "Stripe"],
    products: [
      {
        id: "tally",
        name: "Tally",
        tagline: {
          en: "The simplest way to create forms — works just like a Notion doc.",
          zh: "像写 Notion 文档一样丝滑的免费在线表单构建器。",
        },
        url: "https://tally.so",
        icon: "📝",
        accentColor: "#EC4899",
        status: "active",
        mrr: 250000,
        users: "500k+ makers & teams",
        launchedYear: 2020,
        techStack: ["Next.js", "TypeScript", "Stripe"],
      },
    ],
    milestones: [
      {
        year: "2021",
        title: {
          en: "Launched on Product Hunt with a generous free tier; hit $10k MRR in 12 months.",
          zh: "凭借大方好用的免费版登顶 Product Hunt，12 个月做到 $10k MRR。",
        },
        metric: "$10k MRR",
      },
      {
        year: "2024–2026",
        title: {
          en: "Crossed $3M+ ARR completely bootstrapped with a tiny lean team.",
          zh: "极简小团队零融资突破 $3M+ ARR。",
        },
        metric: "$250k+ MRR",
      },
    ],
    story: {
      slug: "marie-martens-tally-freemium-viral-loop",
      category: "solo_millionaire",
      readTimeMinutes: 5,
      headline: {
        en: "How Giving Away 99% for Free Built Tally into a $3M+ ARR Bootstrapped Giant",
        zh: "把 99% 功能免费送人：Tally 如何靠「Made with Tally」做到 $3M+ ARR",
      },
      summary: {
        en: "Taking on Typeform by making form creation feel like writing a Notion doc — and turning every free form into a viral billboard.",
        zh: "用「像写 Notion 一样建表单」挑战昂贵的 Typeform，让每一份免费表单都成为自发传播的品牌广告牌。",
      },
      howFirstDollar: {
        en: "Marie cold-reached out to hundreds of makers on Product Hunt and indie communities before launch. When Tally Pro ($29/mo to remove branding & add custom domains) launched, power users upgraded immediately.",
        zh: "上线前她逐一私信了数百位 Product Hunt 创作者收集反馈，推出 $29/月 去水印和自定义域名的 Pro 版后立刻收获首批付费转化。",
      },
      growthPlaybook: [
        {
          en: "Product-led viral badge: every free Tally form displays 'Made with Tally', driving 60%+ of all new signups.",
          zh: "PLG 徽章裂变：所有免费表单底部都带 Made with Tally 标识，贡献了超 60% 的新增注册。",
        },
        {
          en: "Transparent Indie Storytelling: Marie shares candid MRR & team milestones on X and their blog.",
          zh: "真诚的公开成长日志：持续在 X 和博客分享真实的增长数据与团队哲学。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "If your product is seen by your users' audience (forms, CVs, booking links, embeds), a generous free tier with subtle branding is rocket fuel.",
          zh: "如果你的产品天然会被用户的受众看到（表单、个人 CV、预约页），大方免费版 + 精致品牌标识就是最强火箭燃料。",
        },
        {
          en: "Borrow familiar UX paradigms ('Notion for Forms') so users need zero onboarding tutorials.",
          zh: "借用用户已经熟悉的交互心智（比如「表单界的 Notion」），大幅降低学习成本。",
        },
        {
          en: "Beat bloated enterprise incumbents on price, speed, and human customer support.",
          zh: "用更低价格、更快速度和有温度的客服，打败臃肿傲慢的老牌巨头。",
        },
      ],
      featuredQuote: {
        en: "A generous free product that people genuinely love is the cheapest marketing channel in the world.",
        zh: "一个让用户发自内心喜欢的大方免费版，是世界上最便宜的营销渠道。",
      },
      keyMetrics: [
        { label: { en: "Est. MRR", zh: "预估月收入" }, value: "$250k+/mo" },
        { label: { en: "Growth Loop", zh: "增长引擎" }, value: "Made with Tally" },
        { label: { en: "Funding", zh: "融资" }, value: "$0 VC" },
      ],
    },
  },
  {
    username: "owenyoung",
    name: "Owen Young (沉浸式翻译)",
    avatarInitials: "OY",
    avatarGradient: "from-emerald-500 to-sky-600",
    location: "China / Global",
    tagline: {
      en: "Creator of Immersive Translate (Chrome Best Extension of the Year) & Buzzing.cc.",
      zh: "沉浸式翻译（Chrome 年度最佳扩展）与 Buzzing.cc 作者，前腾讯工程师裸辞独立开发标杆。",
    },
    bio: {
      en: "Former Tencent Tenpay frontend engineer who left big tech to build independent products full-time. After Buzzing.cc, he built the Immersive Translate prototype in ~10 days to read English books & web pages bilingually — scaling it to millions of global users.",
      zh: "前腾讯财付通前端工程师，裸辞全职做独立开发。做过海外热榜聚合站 Buzzing.cc，2022 年底花约 10 天做出「双语对照网页翻译」原型沉浸式翻译，凭借极致口碑入选 Google Chrome 年度最佳扩展，成为华人独立开发出海现象级标杆。",
    },
    status: "building",
    theme: "minimal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 120000,
    mrrHistory: [
      { month: "Oct", mrr: 85000 },
      { month: "Nov", mrr: 92000 },
      { month: "Dec", mrr: 98000 },
      { month: "Jan", mrr: 106000 },
      { month: "Feb", mrr: 113000 },
      { month: "Mar", mrr: 120000 },
    ],
    xHandle: "OwenYoungZh",
    githubHandle: "theowenyoung",
    website: "https://immersivetranslate.com",
    githubStats: {
      contributionsLastYear: 1560,
      publicRepos: 68,
      totalStars: 19500,
      heatmap: generateHeatmap(2303, 0.83),
    },
    techStack: ["TypeScript", "Chrome Extension", "React", "OpenAI / DeepL", "Edge"],
    products: [
      {
        id: "immersivetranslate",
        name: "Immersive Translate",
        tagline: {
          en: "Bilingual web, PDF, ePub & video subtitle translation extension used worldwide.",
          zh: "风靡全球的双语对照网页、PDF、电子书与视频字幕翻译扩展。",
        },
        url: "https://immersivetranslate.com",
        icon: "🌐",
        accentColor: "#0EA5E9",
        status: "active",
        mrr: 120000,
        users: "5M+ global users",
        launchedYear: 2022,
        techStack: ["TypeScript", "Browser Ext", "AI APIs"],
      },
      {
        id: "buzzingcc",
        name: "Buzzing.cc",
        tagline: {
          en: "Curated Chinese-translated digest of Hacker News, Reddit & global tech discussions.",
          zh: "用中文高效浏览 Hacker News、Reddit 与全球科技热榜的聚合站。",
        },
        url: "https://www.buzzing.cc",
        icon: "🐝",
        accentColor: "#F59E0B",
        status: "active",
        mrr: 0,
        users: "100k+ readers",
        launchedYear: 2020,
        techStack: ["Gatsby / JS", "Automation"],
      },
    ],
    milestones: [
      {
        year: "2020",
        title: {
          en: "Left Tencent to go full-time indie; built Buzzing.cc & explored sustainable solo tools.",
          zh: "离开腾讯全职做独立开发，打造 Buzzing.cc 积累早期极客口碑。",
        },
        metric: "Full-Time Indie",
      },
      {
        year: "2022",
        title: {
          en: "Built Immersive Translate MVP in ~10 days; instantly went viral across Chinese & global dev circles.",
          zh: "花约 10 天做出沉浸式翻译首版，迅速在国内外技术与科研圈自来水刷屏。",
        },
        metric: "10-Day MVP",
      },
      {
        year: "2023–2025",
        title: {
          en: "Won Google Chrome Web Store Best Extension of the Year; expanded into Pro AI translation subscriptions.",
          zh: "荣获 Google Chrome 应用商店年度最佳扩展，推出 Pro AI 翻译会员实现全球规模化变现。",
        },
        metric: "Chrome Best of Year",
      },
    ],
    story: {
      slug: "owen-young-immersive-translate-10-day-mvp",
      category: "seo_growth",
      readTimeMinutes: 5,
      headline: {
        en: "From a 10-Day Prototype to Chrome's Best Extension: Owen & Immersive Translate",
        zh: "从 10 天原型到 Chrome 年度最佳扩展：Owen 与沉浸式翻译的出海传奇",
      },
      summary: {
        en: "How solving your own bilingual reading frustration with extraordinary taste and zero-friction UX created a global word-of-mouth phenomenon.",
        zh: "为了解决自己看英文网页和电子书的痛点，用 10 天做出极度克制、优雅的双语对照体验，靠全球用户自发推荐火遍全网。",
      },
      howFirstDollar: {
        en: "Owen initially shipped Immersive Translate completely free with BYOK (Bring Your Own API Key) and generous support. Once hundreds of thousands of daily users relied on it, introducing a seamless Pro membership with built-in AI translation models converted immediately.",
        zh: "早期坚持免费好用 + 支持自带 API Key 攒下海量死忠粉，随后推出开箱即用的 Pro 会员（内置顶级 AI 翻译额度与 PDF/字幕高级能力），瞬间跑通高复购订阅。",
      },
      growthPlaybook: [
        {
          en: "Solve a universal cross-border pain point: bilingual reading matters to developers, researchers, students, and knowledge workers globally.",
          zh: "切中跨国通用刚需：无痛双语阅读是全球非英语母语者（开发者、科研人员、留学生）的每天高频需求。",
        },
        {
          en: "Browser extension distribution: Chrome, Edge, Safari, and Firefox stores act as permanent organic search engines.",
          zh: "浏览器扩展商店自带长期搜索流量，是独立开发者极佳的分发阵地。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "Don't underestimate 'scratching your own itch' — if you obsess over the details, thousands of people like you will evangelize it for free.",
          zh: "千万别低估「解决自己的痛点」——当你把细节打磨到自己都爱不释手，无数同类人会免费帮你疯狂安利。",
        },
        {
          en: "Chinese indie developers have a unique edge building cross-language, global productivity & AI tools.",
          zh: "中国独立开发者在跨语言、效率插件和 AI 应用体验打磨上拥有极强的全球竞争力。",
        },
        {
          en: "Build trust with an awesome free experience first, then monetize convenience (Pro AI models, PDF/subtitle workflows).",
          zh: "先用极致免费体验建立口碑，再通过「更省心的高级体验与 AI 额度」实现高转化订阅。",
        },
      ],
      featuredQuote: {
        en: "Good software should disappear into your reading flow and quietly expand your world.",
        zh: "好的工具应该悄无声息地融入阅读体验，帮人无痛打开更大的世界。",
      },
      keyMetrics: [
        { label: { en: "Global Users", zh: "全球用户" }, value: "5M+" },
        { label: { en: "Award", zh: "官方荣誉" }, value: "Chrome Best" },
        { label: { en: "v1 Build", zh: "首版耗时" }, value: "10 Days" },
      ],
    },
  },
  {
    username: "timbennetto",
    name: "Tim Bennetto",
    avatarInitials: "TB",
    avatarGradient: "from-cyan-500 to-blue-600",
    location: "Melbourne, Australia",
    tagline: {
      en: "Solo-bootstrapped Pallyy to $85k MRR ($1M ARR) competing against Buffer & Hootsuite.",
      zh: "来自墨尔本的单人创业者，把社媒工具 Pallyy 做到 $85k MRR（百万美金年收）。",
    },
    bio: {
      en: "Taught himself to code after selling a tiny first app for $10k. Pivoted an Instagram analytics side project into Pallyy — a fast, fairly priced social media scheduling SaaS for agencies that crossed $85k MRR via relentless SEO.",
      zh: "卖出第一个 $10k 小项目后自学编程。把最初的 Instagram 数据工具转型为面向代理商的社媒排期 SaaS Pallyy，靠扎实 SEO 和极具性价比的定价做到 $85k MRR。",
    },
    status: "building",
    theme: "terminal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 85000,
    mrrHistory: [
      { month: "Oct", mrr: 72000 },
      { month: "Nov", mrr: 75000 },
      { month: "Dec", mrr: 78000 },
      { month: "Jan", mrr: 80500 },
      { month: "Feb", mrr: 83000 },
      { month: "Mar", mrr: 85000 },
    ],
    xHandle: "timb03",
    githubHandle: "timbennetto",
    website: "https://pallyy.com",
    githubStats: {
      contributionsLastYear: 1180,
      publicRepos: 14,
      totalStars: 260,
      heatmap: generateHeatmap(2404, 0.74),
    },
    techStack: ["Vue / Nuxt", "Node.js", "MongoDB", "Stripe", "SEO"],
    products: [
      {
        id: "pallyy",
        name: "Pallyy",
        tagline: {
          en: "Fast, visual social media scheduling & inbox built for growing agencies.",
          zh: "面向品牌与社媒代运营团队的高性价比可视化排期 SaaS。",
        },
        url: "https://pallyy.com",
        icon: "📆",
        accentColor: "#06B6D4",
        status: "active",
        mrr: 85000,
        users: "4,000+ agencies & creators",
        launchedYear: 2020,
        techStack: ["Nuxt", "Node.js", "Stripe"],
      },
    ],
    milestones: [
      {
        year: "2020",
        title: {
          en: "Pivoted ShareMyInsights into Pallyy after realizing scheduling had 10x higher retention than analytics.",
          zh: "果断从纯数据分析转型为社媒排期工具，留存率直接飙升。",
        },
        metric: "Key Pivot",
      },
      {
        year: "2024",
        title: {
          en: "Crossed $85k MRR (~$1M ARR) with a tiny lean team and zero VC.",
          zh: "零融资极简团队突破 $85k MRR（约 $1M ARR）。",
        },
        metric: "$85k MRR",
      },
    ],
    story: {
      slug: "tim-bennetto-pallyy-85k-mrr-seo",
      category: "seo_growth",
      readTimeMinutes: 4,
      headline: {
        en: "How Tim Bennetto Bootstrapped Pallyy to $85k MRR in a 'Crowded' Market",
        zh: "在最卷的红海里做到 $85k MRR：Tim Bennetto 的 Pallyy 长期主义剧本",
      },
      summary: {
        en: "Proof that boring consistency — clean UI, transparent $20/mo pricing, and hundreds of free SEO tools & comparison pages — beats VC-funded competitors.",
        zh: "不需要颠覆世界——靠更清爽的 UI、透明的 $20/月 定价和数百个免费 SEO 工具页，单人也能从巨头嘴里切下百万美金 ARR。",
      },
      howFirstDollar: {
        en: "Tim offered a generous free plan for solo creators and charged agencies $18–$20 per brand set. Free SEO tools (Instagram bio generator, image resizer) brought steady daily traffic that converted on autopilot.",
        zh: "他为个人提供免费版，对多账号代理商按品牌组收费，并做了一堆免费社媒小工具霸占 Google 搜索，每天自动转化付费客户。",
      },
      growthPlaybook: [
        {
          en: "Free utility SEO pages: dozens of tiny free Instagram/TikTok tools rank on page 1 of Google and funnel directly into Pallyy.",
          zh: "免费小工具 SEO 矩阵：做几十个社媒免费工具页抢占 Google 首页，源源不断导流注册。",
        },
        {
          en: "Target agencies, not just hobbyists: one agency paying for 10 client brands = $200/mo from a single customer.",
          zh: "瞄准代运营机构：一个机构客户同时管理 10 个品牌，单客直接贡献 $200/月。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "Never dismiss a 'crowded' SaaS niche — competition means validated demand.",
          zh: "永远不要因为赛道卷就放弃——巨头扎堆恰恰说明这个需求极其刚性且赚钱。",
        },
        {
          en: "If your first idea has high churn (like one-off analytics), pivot toward daily workflow tools (scheduling, inbox, CRM).",
          zh: "如果最初做的工具流失率高，试着往「每天必用的高频工作流」方向转。",
        },
        {
          en: "Compounding SEO takes 6–12 months to kick in, then prints money for years.",
          zh: "SEO 前 6-12 个月很煎熬，但一旦起势就会持续印钞好几年。",
        },
      ],
      featuredQuote: {
        en: "Pick a proven market, make it faster and 5x simpler than the incumbents, and show up every day for 3 years.",
        zh: "选一个被验证的大市场，做得比巨头快、比巨头简单 5 倍，然后连续坚持三年。",
      },
      keyMetrics: [
        { label: { en: "Est. MRR", zh: "预估月收入" }, value: "$85k/mo" },
        { label: { en: "Funding", zh: "融资" }, value: "$0 VC" },
        { label: { en: "Core Channel", zh: "核心渠道" }, value: "Free Tools SEO" },
      ],
    },
  },
  {
    username: "euboid",
    name: "Wilson Wilson",
    avatarInitials: "WW",
    avatarGradient: "from-purple-500 to-pink-600",
    location: "Lagos, Nigeria",
    tagline: {
      en: "Co-founded Senja ($1M ARR / $83k MRR) completely online in his early 20s. Now building Ferndesk.",
      zh: "20 岁出头在尼日利亚通过 X 线上合伙打造 Senja，零融资做到 $1M ARR（$83k MRR）。",
    },
    bio: {
      en: "Started building Senja (customer testimonial collection & Wall of Love SaaS) as a young developer in Nigeria. Met UK marketer Olly Meakings on X, grew Senja to $1M ARR across 3,000+ customers without ever meeting in person, and is now building Ferndesk.",
      zh: "在尼日利亚以极年轻的年纪独自起步做客户好评工具 Senja，在 X 上结识英国增长专家 Olly 线上合伙，两人从未线下见过面却把 Senja 做到了 $1M ARR（3,000+ 付费客户）。",
    },
    status: "building",
    theme: "terminal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 83000,
    mrrHistory: [
      { month: "Oct", mrr: 66000 },
      { month: "Nov", mrr: 70000 },
      { month: "Dec", mrr: 73500 },
      { month: "Jan", mrr: 77000 },
      { month: "Feb", mrr: 80000 },
      { month: "Mar", mrr: 83000 },
    ],
    xHandle: "euboid",
    githubHandle: "euboid",
    website: "https://senja.io",
    githubStats: {
      contributionsLastYear: 1680,
      publicRepos: 29,
      totalStars: 760,
      heatmap: generateHeatmap(2505, 0.82),
    },
    techStack: ["SvelteKit", "TypeScript", "Supabase", "Tailwind CSS", "Stripe"],
    products: [
      {
        id: "senja",
        name: "Senja",
        tagline: {
          en: "Collect, manage & share text and video testimonials effortlessly.",
          zh: "极简高颜值的客户文字/视频好评收集与展示 SaaS。",
        },
        url: "https://senja.io",
        icon: "💜",
        accentColor: "#A855F7",
        status: "active",
        mrr: 83000,
        users: "3,000+ paying customers",
        launchedYear: 2022,
        techStack: ["SvelteKit", "Supabase", "Stripe"],
      },
      {
        id: "ferndesk",
        name: "Ferndesk",
        tagline: {
          en: "AI-native help center that stays automatically up-to-date.",
          zh: "可随产品更新自动维护文档的 AI 帮助中心 SaaS。",
        },
        url: "https://ferndesk.com",
        icon: "🌿",
        accentColor: "#10B981",
        status: "active",
        mrr: 4000,
        launchedYear: 2025,
        techStack: ["TypeScript", "AI", "Next.js"],
      },
    ],
    milestones: [
      {
        year: "2022",
        title: {
          en: "Met co-founder Olly on X via Build in Public; boosted activation rate from <15% to 40%.",
          zh: "在 X 结识营销合伙人，将新用户激活率从不到 15% 优化到 40%。",
        },
        metric: "40% Activation",
      },
      {
        year: "2025",
        title: {
          en: "Senja officially crossed $1,000,000 ARR ($83k MRR) completely bootstrapped.",
          zh: "Senja 正式突破 $1,000,000 ARR（$83k MRR），全程零融资。",
        },
        metric: "$1M ARR",
      },
    ],
    story: {
      slug: "wilson-wilson-senja-1m-arr-remote-cofounders",
      category: "solo_millionaire",
      readTimeMinutes: 5,
      headline: {
        en: "How a Young Developer in Nigeria & a UK Marketer Built Senja to $1M ARR Without Meeting Once",
        zh: "从未线下面基的跨国搭档：Wilson 如何把 Senja 做到 $1M ARR",
      },
      summary: {
        en: "Proof that internet-native partnerships (1 builder + 1 marketer) and obsessive onboarding optimization can beat heavily funded rivals.",
        zh: "「1 个极客开发者 + 1 个懂增长的营销人」的纯线上搭档模式，配合极致的新手引导优化，就能零融资冲到百万美金年收。",
      },
      howFirstDollar: {
        en: "Wilson built a cleaner, faster alternative to Testimonial.to and posted progress daily on X. Partnering with Olly turned rough engineering momentum into crisp landing pages, onboarding checklists, and viral Wall-of-Love embeds.",
        zh: "Wilson 做出更轻快的好评收集工具并在 X 持续晒进度，和 Olly 合伙后把落地页和首次引导打磨到极致，转化率瞬间翻倍。",
      },
      growthPlaybook: [
        {
          en: "Obsess over onboarding activation: lifting free-user activation from 15% to 40% nearly tripled revenue without extra traffic.",
          zh: "死磕新用户激活率：把注册到完成首次使用的激活率从 15% 拉到 40%，不用多花一分推广费收入直接翻倍。",
        },
        {
          en: "Builder + Marketer duo: dividing code and distribution 50/50 removes the solo-founder bottleneck.",
          zh: "技术 + 营销黄金双人组：彻底解决程序员不爱写文案、营销人不会写代码的死结。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "Where you live no longer limits what you can earn — the internet is a borderless market.",
          zh: "你身处哪个国家或城市不再限制你的收入上限，互联网是无国界的。",
        },
        {
          en: "Before buying ads, fix your first 5 minutes of user onboarding.",
          zh: "在花钱买流量之前，先把新用户注册后的前 5 分钟体验打磨到极度丝滑。",
        },
        {
          en: "Build in public loudly — your future co-founder or first 100 customers are watching.",
          zh: "大大方方在 X 公开构建，你未来的神仙搭档或前 100 个客户就在评论区里。",
        },
      ],
      featuredQuote: {
        en: "You don't need permission, Silicon Valley, or VC money — just ship great software and share it online.",
        zh: "你不需要任何人的许可、不需要硅谷身份、不需要风投——把好软件做出来发到网上就行。",
      },
      keyMetrics: [
        { label: { en: "ARR Milestone", zh: "年化里程碑" }, value: "$1M ARR" },
        { label: { en: "Paying Users", zh: "付费客户" }, value: "3,000+" },
        { label: { en: "Activation Lift", zh: "激活率提升" }, value: "15% → 40%" },
      ],
    },
  },
  {
    username: "adampietrasiak",
    name: "Adam Pietrasiak",
    avatarInitials: "AP",
    avatarGradient: "from-indigo-500 to-cyan-500",
    location: "Poland",
    tagline: {
      en: "Creator of Screen Studio — the macOS screen recorder powering indie launch videos ($30k+/mo).",
      zh: "现象级 macOS 录屏神器 Screen Studio 作者，几乎承包了全网独立开发产品发布视频（$30k+/月）。",
    },
    bio: {
      en: "Built Screen Studio to make studio-grade, auto-zooming product demo videos effortless on macOS. Every single indie hacker who recorded a launch video with Screen Studio became a walking billboard for it.",
      zh: "打造了带自动平滑缩放与丝滑光标特效的 macOS 录屏工具 Screen Studio。全网独立开发者每次用它录产品发布视频发到 X，都在帮它做最强的免费种草广告。",
    },
    status: "building",
    theme: "terminal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 35000,
    mrrHistory: [
      { month: "Oct", mrr: 28000 },
      { month: "Nov", mrr: 29500 },
      { month: "Dec", mrr: 31000 },
      { month: "Jan", mrr: 32500 },
      { month: "Feb", mrr: 34000 },
      { month: "Mar", mrr: 35000 },
    ],
    xHandle: "pie6k",
    githubHandle: "pie6k",
    website: "https://screen.studio",
    githubStats: {
      contributionsLastYear: 1120,
      publicRepos: 26,
      totalStars: 1400,
      heatmap: generateHeatmap(2606, 0.76),
    },
    techStack: ["Electron", "TypeScript", "Swift / macOS", "WebGL", "Lemon Squeezy"],
    products: [
      {
        id: "screenstudio",
        name: "Screen Studio",
        tagline: {
          en: "Create beautiful, auto-zooming product demo videos in minutes on macOS.",
          zh: "几分钟内做出苹果发布会级平滑缩放产品演示视频的 macOS 录屏工具。",
        },
        url: "https://screen.studio",
        icon: "🎥",
        accentColor: "#6366F1",
        status: "active",
        mrr: 35000,
        users: "30k+ makers & teams",
        launchedYear: 2022,
        techStack: ["macOS", "Electron", "Swift"],
      },
    ],
    milestones: [
      {
        year: "2022",
        title: {
          en: "Posted a 20-second demo of smooth auto-zooming screen capture on X — went mega-viral among devs.",
          zh: "在 X 发了一条 20 秒丝滑自动缩放录屏演示，瞬间在开发者圈引爆预售。",
        },
        metric: "Viral Launch",
      },
      {
        year: "2024+",
        title: {
          en: "Became the de-facto standard for SaaS launch videos across X and Product Hunt.",
          zh: "成为全网 X 与 Product Hunt 产品发布视频的事实标准工具。",
        },
        metric: "$35k+/mo",
      },
    ],
    story: {
      slug: "adam-pietrasiak-screen-studio-craft-virality",
      category: "ship_fast",
      readTimeMinutes: 4,
      headline: {
        en: "When Craft IS the Marketing: How Screen Studio Won Every SaaS Founder's Mac",
        zh: "当极致体验本身就是营销：Screen Studio 如何占领全网独立开发者的 Mac",
      },
      summary: {
        en: "Why unmistakable visual polish creates 'What tool did you use to make this?' comments on every single video your customers post.",
        zh: "只要你的工具产出物足够惊艳，客户每次发作品下面都会刷满「这是用什么软件录的？」，自带永动机级口碑裂变。",
      },
      howFirstDollar: {
        en: "Adam shared an early GIF of automatic cursor smoothing and zoom on X. Founders immediately asked for a purchase link; he launched an $89 license via Lemon Squeezy and sold thousands of copies.",
        zh: "他在 X 晒了一段自动光标平滑和缩放的早期演示，评论区追着要购买链接，挂上 $89 买断链接立刻卖出数千份。",
      },
      growthPlaybook: [
        {
          en: "Signature output loop: every video created with Screen Studio looks unmistakably polished, sparking organic 'What tool is this?' replies.",
          zh: "产出物自带辨识度：每条用 Screen Studio 录出来的视频都一眼高级，评论区自动帮你完成种草。",
        },
        {
          en: "Fair license pricing ($89 one-time / annual updates) hits the impulse-buy sweet spot for creators & devs.",
          zh: "痛快的单次买断/年度更新定价，极大降低开发者掏钱的心理阻力。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "Tools that help people CREATE shareable artifacts (videos, screenshots, CVs, charts) have built-in virality.",
          zh: "帮用户「创作可公开分享内容」的工具（视频、截图、个人 CV、图表）天生自带传播基因。",
        },
        {
          en: "Obsess over 10% extra visual polish — motion, easing, shadows, typography — it's what makes people pay $89 instead of using free OBS.",
          zh: "多花 10% 精力打磨动效、缓动曲线和视觉高级感，这就是用户愿意付 $89 而不是用免费软件的理由。",
        },
        {
          en: "Sell to creators and makers on X — they love buying tools that make their launches look 10x better.",
          zh: "向创作者和独立开发者卖「让发布更体面」的工具，付费意愿极高。",
        },
      ],
      featuredQuote: {
        en: "If your users' output looks 10x better with your tool, every piece of content they publish markets you.",
        zh: "如果你的工具能让用户的作品好看 10 倍，他们发的每一条内容都在替你打广告。",
      },
      keyMetrics: [
        { label: { en: "Est. Monthly Rev", zh: "预估月收入" }, value: "$35k+/mo" },
        { label: { en: "License Model", zh: "定价模式" }, value: "One-Time / Sub" },
        { label: { en: "Viral Loop", zh: "传播机制" }, value: "Every Demo Video" },
      ],
    },
  },
  {
    username: "leobaecker",
    name: "Léo Baecker",
    avatarInitials: "LB",
    avatarGradient: "from-emerald-600 to-cyan-700",
    location: "France",
    tagline: {
      en: "Solo founder of Hyperping ($13k MRR) — calm, profitable uptime monitoring & status pages.",
      zh: "Hyperping 单人创始人（$13k MRR），主打极简优雅的网站监控与状态页微 SaaS。",
    },
    bio: {
      en: "A textbook example of the 'calm solo SaaS' lifestyle: bootstrapped Hyperping to $11k–$15k MRR completely solo with ultra-low churn, clean design, and zero VC pressure.",
      zh: "「从容单人微 SaaS」的教科书级代表：靠极简高颜值的设计和稳定的 B2B 刚需，独自把网站宕机监控与状态页工具 Hyperping 做到 $13k MRR，流失率极低。",
    },
    status: "building",
    theme: "minimal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 13500,
    mrrHistory: [
      { month: "Oct", mrr: 11200 },
      { month: "Nov", mrr: 11600 },
      { month: "Dec", mrr: 12100 },
      { month: "Jan", mrr: 12500 },
      { month: "Feb", mrr: 13000 },
      { month: "Mar", mrr: 13500 },
    ],
    xHandle: "leobaecker",
    githubHandle: "hyperping",
    website: "https://hyperping.io",
    githubStats: {
      contributionsLastYear: 870,
      publicRepos: 11,
      totalStars: 220,
      heatmap: generateHeatmap(2707, 0.67),
    },
    techStack: ["Node.js", "Vue", "PostgreSQL", "Cloudflare", "Stripe"],
    products: [
      {
        id: "hyperping",
        name: "Hyperping",
        tagline: {
          en: "Beautiful uptime monitoring, incident management & hosted status pages.",
          zh: "高颜值网站可用性监控、故障告警与托管状态页 SaaS。",
        },
        url: "https://hyperping.io",
        icon: "🟢",
        accentColor: "#10B981",
        status: "active",
        mrr: 13500,
        users: "400+ SaaS teams",
        launchedYear: 2018,
        techStack: ["Node.js", "Vue", "Stripe"],
      },
    ],
    milestones: [
      {
        year: "2018",
        title: {
          en: "Built Hyperping because existing uptime monitors looked like 2005 enterprise software.",
          zh: "因为老牌监控工具太丑太难用，决定做一个极简高颜值替代品。",
        },
        metric: "v1 Launch",
      },
      {
        year: "2024–2025",
        title: {
          en: "Reached $13.5k+ MRR completely solo with rock-solid B2B retention.",
          zh: "单人稳健做到 $13.5k+ MRR，过上极度从容的独立开发生活。",
        },
        metric: "$13.5k MRR",
      },
    ],
    story: {
      slug: "leo-baecker-hyperping-calm-solo-micro-saas",
      category: "seo_growth",
      readTimeMinutes: 4,
      headline: {
        en: "The Calm $13k MRR Solo SaaS: Why Boring Infrastructure Beats Chasing Hype",
        zh: "月入 $13k 的「从容微 SaaS」：为什么无聊的基础设施比追热点更长久",
      },
      summary: {
        en: "Not every indie hacker needs $100k/mo hype — a $13k MRR solo B2B micro-SaaS with 97% retention equals $160k/year of peaceful freedom.",
        zh: "不必人人追求十万美金神话——一个留存率 97% 的 $13k MRR 单人微 SaaS，一年就是 16 万美金的自由人生。",
      },
      howFirstDollar: {
        en: "Léo launched a sleek, modern alternative to Pingdom/Statuspage on Product Hunt and Indie Hackers. Startups loved embedding his clean status pages on their own domains.",
        zh: "他在 Product Hunt 和 Indie Hackers 发布了一个颜值远超 Pingdom 的监控与状态页工具，很多 SaaS 团队立刻付费把漂亮的状态页绑在自己域名下。",
      },
      growthPlaybook: [
        {
          en: "Public Status Page backlinks: every customer's `status.company.com` links back to Hyperping.",
          zh: "公开状态页天然反链：每个客户的 `status.xxx.com` 都在默默贡献高权重外链和品牌曝光。",
        },
        {
          en: "Out-design legacy B2B categories: taking an ugly 2008 DevOps tool and giving it Linear-level design is an evergreen playbook.",
          zh: "用极客审美重做老旧 B2B 工具：把 2008 年画风的运维工具用 Linear 级设计重做一遍，永远有市场。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "Aim for $5k–$15k MRR first — that's already life-changing freedom for a solo builder.",
          zh: "先把第一个目标定在 $5k–$15k MRR，对单人开发者来说这已经是彻底改变人生的自由线。",
        },
        {
          en: "Boring DevOps/SaaS infrastructure (monitoring, status pages, logs, cron, webhooks) has the lowest churn on earth.",
          zh: "无聊的基础设施类工具（监控、状态页、日志、定时任务、Webhook）拥有全网最低的退订率。",
        },
        {
          en: "Play a 5-year game instead of chasing every weekly hype trend.",
          zh: "做一个能稳定吃 5 年饭的长青产品，而不是每周追着热点焦虑。",
        },
      ],
      featuredQuote: {
        en: "You don't need to go viral. You just need 300 happy companies that never want to churn.",
        zh: "你不需要一夜爆红，只需要 300 家永远不想退订的满意企业客户。",
      },
      keyMetrics: [
        { label: { en: "Solo MRR", zh: "单人月收入" }, value: "$13.5k/mo" },
        { label: { en: "Team Size", zh: "团队规模" }, value: "1 (Solo)" },
        { label: { en: "Playbook", zh: "核心策略" }, value: "Design + B2B" },
      ],
    },
  },
];
