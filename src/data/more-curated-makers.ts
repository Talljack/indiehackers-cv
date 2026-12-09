import type { MakerProfile } from "@/types/profile";
import { generateHeatmap } from "@/lib/utils";

export const MORE_CURATED_MAKERS: MakerProfile[] = [
  {
    username: "yasserelsaid",
    name: "Yasser Elsaid",
    avatarInitials: "YE",
    avatarGradient: "from-fuchsia-500 to-purple-700",
    location: "Toronto, Canada",
    tagline: {
      en: "Built Chatbase solo as a CS student — scaled to $350k+/mo ($4M+ ARR) in 2 years.",
      zh: "大学期间单人写出 Chatbase，两年内冲到月入 $350k+（$4M+ ARR）。",
    },
    bio: {
      en: "Started Chatbase as a side project while studying Computer Science at the University of Toronto. Turned 'Custom ChatGPT for your website' into one of the fastest-growing bootstrapped AI SaaS businesses in history.",
      zh: "在多伦多大学读计算机期间把 Chatbase 当作副业上线，切中「用自有文档训练网站 AI 客服」刚需，零融资两年做到年入超 400 万美金。",
    },
    status: "building",
    theme: "terminal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 350000,
    mrrHistory: [
      { month: "Oct", mrr: 260000 },
      { month: "Nov", mrr: 280000 },
      { month: "Dec", mrr: 300000 },
      { month: "Jan", mrr: 318000 },
      { month: "Feb", mrr: 335000 },
      { month: "Mar", mrr: 350000 },
    ],
    xHandle: "yasser_elsaid_",
    githubHandle: "yasserelsaid",
    website: "https://chatbase.co",
    githubStats: {
      contributionsLastYear: 1290,
      publicRepos: 15,
      totalStars: 980,
      heatmap: generateHeatmap(1101, 0.78),
    },
    techStack: ["Next.js", "Supabase", "OpenAI", "Pinecone", "Stripe"],
    products: [
      {
        id: "chatbase",
        name: "Chatbase",
        tagline: {
          en: "Build a custom AI customer support agent trained on your website & docs.",
          zh: "用官网和文档一键训练专属 AI 客服机器人的 SaaS 平台。",
        },
        url: "https://chatbase.co",
        icon: "💬",
        accentColor: "#D946EF",
        status: "active",
        mrr: 350000,
        users: "9,000+ paying businesses",
        launchedYear: 2023,
        techStack: ["Next.js", "Supabase", "RAG"],
      },
    ],
    milestones: [
      {
        year: "2023 Q1",
        title: {
          en: "Posted a 30-second demo tweet of chatting with a PDF/website — went mega-viral.",
          zh: "发了一条 30 秒演示视频推文，全网刷屏引爆首批付费用户。",
        },
        metric: "$10k MRR",
      },
      {
        year: "2023 Q4",
        title: {
          en: "Crossed $1M ARR in less than 6 months purely via product-led viral embeds.",
          zh: "靠嵌入网站底部的 Powered by Chatbase 病毒循环，不到半年突破 $1M ARR。",
        },
        metric: "$85k MRR",
      },
      {
        year: "2025",
        title: {
          en: "Scaled past $4M+ ARR completely bootstrapped.",
          zh: "零融资突破 $4M+ ARR。",
        },
        metric: "$350k MRR",
      },
    ],
    story: {
      slug: "yasser-elsaid-chatbase-student-to-4m-arr",
      category: "ai_pivot",
      readTimeMinutes: 5,
      headline: {
        en: "How a College Student Built Chatbase Solo and Hit $4M+ ARR in Under 2 Years",
        zh: "大学生单人逆袭：Yasser 如何凭 Chatbase 不到两年做到 $4M+ ARR",
      },
      summary: {
        en: "Proof that you don't need 10 years of industry experience — spotting a clear B2B use case on a new technology wave and shipping a clean demo beats credentials.",
        zh: "证明新手不需要 10 年大厂经验——在新技术浪潮初期抓住一个清晰的 B2B 场景并做出极致顺滑的演示，就能弯道超车。",
      },
      howFirstDollar: {
        en: "Yasser recorded a raw 30-second screen capture showing a chatbot answering questions from a single uploaded book/website, posted it on X with a $19/mo Stripe checkout, and made thousands in the first 72 hours.",
        zh: "他录了一段 30 秒极简录屏演示「上传文档秒变专属客服机器人」，挂上 $19/月 Stripe 收款发到 X，72 小时内就涌入数千美金付费订阅。",
      },
      growthPlaybook: [
        {
          en: "Interactive 'Try it right on the homepage' demo: visitors experienced the magic in 10 seconds before signing up.",
          zh: "首页零门槛体验：访客 10 秒内就能在首页直接和机器人对话，极大拉高注册转化。",
        },
        {
          en: "Powered-by widget virality: thousands of businesses embedded Chatbase on their sites, creating an unstoppable free acquisition loop.",
          zh: "嵌入式客服窗自传播：成千上万家企业把 Chatbase 嵌在自己官网右下角，自带 Powered by 引流。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "A 30-second screen recording showing a clear 'magic moment' beats a 2,000-word launch blog post.",
          zh: "一段展示清晰「魔法时刻」的 30 秒录屏，胜过两千字长文介绍。",
        },
        {
          en: "Focus on B2B workflows (support, sales, leads) where $49–$399/mo feels cheap compared to hiring a human.",
          zh: "优先做企业客服/销售/获客场景，相比雇人，月付 $49–$399 对企业来说极其划算。",
        },
        {
          en: "Double down relentlessly when something pulls — don't jump to a new shiny idea once you hit product-market fit.",
          zh: "一旦某个产品出现自然拉动，果断 All-in 做深，不要三心二意去开新坑。",
        },
      ],
      featuredQuote: {
        en: "One great product with real pull is worth more than twenty mediocre side projects.",
        zh: "一个真正被市场拉着跑的好产品，胜过二十个平庸的副业项目。",
      },
      keyMetrics: [
        { label: { en: "Est. MRR", zh: "预估月收入" }, value: "$350k/mo" },
        { label: { en: "Time to $1M ARR", zh: "破百万年收耗时" }, value: "< 6 Months" },
        { label: { en: "Started As", zh: "起步身份" }, value: "CS Student" },
      ],
    },
  },
  {
    username: "tibo",
    name: "Tibo Louis-Lucas",
    avatarInitials: "TL",
    avatarGradient: "from-blue-500 to-indigo-600",
    location: "Paris, France",
    tagline: {
      en: "Sold TweetHunter & Taplio for ~$8M+. Now shipping Revid.ai & Feather.",
      zh: "将 TweetHunter 与 Taplio 以约 $800 万出售，现打造 Revid.ai 等产品。",
    },
    bio: {
      en: "After 8+ failed startups over several years, Tibo and his co-founder Tom discovered the 'build tiny audience tools fast, validate in 7 days' system — scaling TweetHunter & Taplio past $10M ARR before exiting to Lempire.",
      zh: "连续失败 8 个项目后，Tibo 总结出「7 天快速验证社媒工具」打法，将 TweetHunter 和 Taplio 做到年入超千万美金并高价出售给 Lempire。",
    },
    status: "building",
    theme: "terminal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 140000,
    mrrHistory: [
      { month: "Oct", mrr: 95000 },
      { month: "Nov", mrr: 105000 },
      { month: "Dec", mrr: 112000 },
      { month: "Jan", mrr: 122000 },
      { month: "Feb", mrr: 131000 },
      { month: "Mar", mrr: 140000 },
    ],
    xHandle: "tibo_maker",
    githubHandle: "tibolouislucas",
    website: "https://revid.ai",
    githubStats: {
      contributionsLastYear: 1150,
      publicRepos: 16,
      totalStars: 720,
      heatmap: generateHeatmap(1202, 0.75),
    },
    techStack: ["Next.js", "Node.js", "PostgreSQL", "Stripe", "FFmpeg"],
    products: [
      {
        id: "revidai",
        name: "Revid.ai",
        tagline: {
          en: "AI short-form video creator for TikTok, Reels & YouTube Shorts.",
          zh: "一键生成爆款 TikTok/Reels/Shorts 短视频的 AI 创作 SaaS。",
        },
        url: "https://revid.ai",
        icon: "🎬",
        accentColor: "#3B82F6",
        status: "active",
        mrr: 110000,
        users: "40k+ creators",
        launchedYear: 2024,
        techStack: ["Next.js", "AI Video", "Stripe"],
      },
      {
        id: "feather",
        name: "Feather",
        tagline: {
          en: "Turn your Notion pages into a fast, SEO-ready blog.",
          zh: "将 Notion 一键变成高速 SEO 博客的轻量建站 SaaS。",
        },
        url: "https://feather.so",
        icon: "🪶",
        accentColor: "#10B981",
        status: "active",
        mrr: 30000,
        launchedYear: 2022,
        techStack: ["Next.js", "Notion API"],
      },
      {
        id: "tweethunter",
        name: "TweetHunter & Taplio",
        tagline: {
          en: "All-in-one X & LinkedIn growth suite — exited to Lempire.",
          zh: "X 与 LinkedIn 全套增长工具，成功高价出售给 Lempire。",
        },
        icon: "🎯",
        accentColor: "#6366F1",
        status: "acquired",
        mrr: 0,
        exitPrice: "$8M+ est.",
        launchedYear: 2021,
        techStack: ["Next.js", "Node.js", "Stripe"],
      },
    ],
    milestones: [
      {
        year: "2021",
        title: {
          en: "Built TweetHunter MVP in 7 days — partnered with a creator for 50/50 distribution.",
          zh: "7 天写出 TweetHunter MVP，并与大 V 合作做分发，迅速起量。",
        },
        metric: "$20k MRR",
      },
      {
        year: "2023",
        title: {
          en: "Exited TweetHunter & Taplio to Lempire after scaling past $10M ARR.",
          zh: "年收突破千万美金后，成功将双产品出售给 Lempire。",
        },
        metric: "$8M+ Exit",
      },
      {
        year: "2025",
        title: {
          en: "Built Revid.ai from scratch and crossed $100k+ MRR.",
          zh: "二次创业打造 Revid.ai，再次突破 $100k+ MRR。",
        },
        metric: "$140k MRR",
      },
    ],
    story: {
      slug: "tibo-tweethunter-8m-exit-to-revid",
      category: "micro_saas_exit",
      readTimeMinutes: 5,
      headline: {
        en: "From 8 Failed Apps to an $8M+ Exit: Tibo's Creator-Partnership Playbook",
        zh: "连败 8 次后 $800 万退出：Tibo 的「7 天 MVP + 创作者联运」打法",
      },
      summary: {
        en: "How pairing engineering speed with an existing creator's audience — plus aggressive free micro-tools — turned a 1-week MVP into an 8-figure acquisition.",
        zh: "把程序员的极速开发力和大 V 的现成流量池结合，再叠加大量免费小工具引流，是冷启动破局的最强杠杆。",
      },
      howFirstDollar: {
        en: "Instead of marketing TweetHunter alone to 0 followers, Tibo partnered with a well-known Twitter creator (JK Molina) who already had the exact target audience. The product went from $0 to $5k MRR in its first month.",
        zh: "Tibo 没有硬着头皮从 0 粉丝自己推，而是直接找到已经拥有精准粉丝的推特大 V 联运分成，首月就从 $0 冲到 $5k MRR。",
      },
      growthPlaybook: [
        {
          en: "Partner with distribution: if you're a great builder with 0 audience, offer equity or rev-share to a niche creator.",
          zh: "借力现成分发：如果你擅长写代码但没粉丝，可以给垂直领域 KOL 分成或合伙。",
        },
        {
          en: "Affiliate & Side-Tool Army: launched 15+ free mini tools (best time to tweet, viral post generator) that fed leads daily.",
          zh: "免费小工具军团 + 30% 高额分销佣金，每天源源不断输送精准注册。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "Give yourself a strict 7-day cap to build v1. If nobody cares in 2 weeks of marketing, move on.",
          zh: "给 v1 设定死线：7 天上线，推广 2 周如果没人买单就果断迭代或换方向。",
        },
        {
          en: "Repeat what works in an adjacent platform (TweetHunter for X -> Taplio for LinkedIn doubled their business).",
          zh: "把跑通的模式复制到相邻平台（推特工具复制到领英，收入直接翻倍）。",
        },
        {
          en: "A generous 30% recurring affiliate program turns your happiest customers into a 24/7 sales team.",
          zh: "设置 30% 持续分成的推荐计划，让老用户变成你的全天候销售团队。",
        },
      ],
      featuredQuote: {
        en: "Great code with zero distribution makes $0. Mediocre code with great distribution makes millions.",
        zh: "没分发的好代码赚 $0，有强分发的及格代码赚百万美金。",
      },
      keyMetrics: [
        { label: { en: "Prior Exit", zh: "历史退出" }, value: "$8M+ est." },
        { label: { en: "Current MRR", zh: "当前月收入" }, value: "$140k/mo" },
        { label: { en: "Secret Weapon", zh: "核心秘诀" }, value: "Creator Co-Launch" },
      ],
    },
  },
  {
    username: "arvidkahl",
    name: "Arvid Kahl",
    avatarInitials: "AK",
    avatarGradient: "from-emerald-600 to-green-800",
    location: "Canada / Germany",
    tagline: {
      en: "Sold FeedbackPanda ($55k MRR). Author of Zero to Sold. Building Podscan.fm.",
      zh: "以 $55k MRR 出售 FeedbackPanda，《Zero to Sold》作者，现打造 Podscan.fm。",
    },
    bio: {
      en: "Built FeedbackPanda in 2 years with his partner to serve online teachers, grew it to $55k MRR with zero employees, and sold it for a life-changing exit. Now building Podscan.fm (real-time podcast monitoring & AI API).",
      zh: "与伴侣花两年为在线教师打造工具 FeedbackPanda，零员工做到 $55k MRR 后高价退出。著有独立开发圣经《Zero to Sold》，目前单人打造播客监控 SaaS Podscan.fm。",
    },
    status: "building",
    theme: "paper",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 28000,
    mrrHistory: [
      { month: "Oct", mrr: 14000 },
      { month: "Nov", mrr: 17000 },
      { month: "Dec", mrr: 20000 },
      { month: "Jan", mrr: 22500 },
      { month: "Feb", mrr: 25500 },
      { month: "Mar", mrr: 28000 },
    ],
    xHandle: "arvidkahl",
    githubHandle: "arvidkahl",
    website: "https://thebootstrappedfounder.com",
    githubStats: {
      contributionsLastYear: 1480,
      publicRepos: 34,
      totalStars: 1650,
      heatmap: generateHeatmap(1303, 0.81),
    },
    techStack: ["Laravel", "PHP", "Vue", "PostgreSQL", "Whisper AI"],
    products: [
      {
        id: "podscan",
        name: "Podscan.fm",
        tagline: {
          en: "Real-time podcast transcription, brand mention alerts & audio intelligence API.",
          zh: "实时播客转录、品牌提及监控与音频情报 API SaaS。",
        },
        url: "https://podscan.fm",
        icon: "🎙️",
        accentColor: "#10B981",
        status: "active",
        mrr: 28000,
        users: "600+ PR & SaaS teams",
        launchedYear: 2024,
        techStack: ["Laravel", "Whisper", "Stripe"],
      },
      {
        id: "feedbackpanda",
        name: "FeedbackPanda",
        tagline: {
          en: "Student feedback automation for online English teachers — sold at $55k MRR.",
          zh: "面向在线外教的评语自动化工具，做到 $55k MRR 后成功出售。",
        },
        icon: "🐼",
        accentColor: "#059669",
        status: "acquired",
        mrr: 0,
        exitPrice: "7-figure exit",
        launchedYear: 2017,
        techStack: ["Vue", "Node.js", "Stripe"],
      },
    ],
    milestones: [
      {
        year: "2019",
        title: {
          en: "Sold FeedbackPanda at $55k MRR after just 2 years with zero VC funding.",
          zh: "仅用 2 年将 FeedbackPanda 做到 $55k MRR 并零融资高价退出。",
        },
        metric: "7-Fig Exit",
      },
      {
        year: "2020",
        title: {
          en: "Published 'Zero to Sold' & 'The Embedded Entrepreneur', helping 50k+ indie founders.",
          zh: "出版《Zero to Sold》与《The Embedded Entrepreneur》，影响数万独立开发者。",
        },
        metric: "50k+ Readers",
      },
      {
        year: "2025",
        title: {
          en: "Grew Podscan.fm solo past $28k MRR via transparent podcasting & B2B APIs.",
          zh: "单人将 Podscan.fm 做到 $28k MRR。",
        },
        metric: "$28k MRR",
      },
    ],
    story: {
      slug: "arvid-kahl-embedded-entrepreneur-zero-to-sold",
      category: "micro_saas_exit",
      readTimeMinutes: 6,
      headline: {
        en: "Audience First, Product Second: Arvid Kahl's 'Embedded Entrepreneur' Method",
        zh: "先嵌入人群、再做产品：Arvid Kahl 的《Zero to Sold》实战心法",
      },
      summary: {
        en: "How hanging out inside a boring, non-tech community (online teachers) uncovered a $55k/mo workflow pain point nobody in Silicon Valley noticed.",
        zh: "与其在硅谷卷开发者工具，不如深入一个「非技术细分人群」（在线外教），挖掘出他们每天都在头疼的重复劳动痛点。",
      },
      howFirstDollar: {
        en: "Arvid watched his partner spend 2 hours every night writing repetitive student feedback for VIPKid. He built a Chrome extension to templatize it in 1 weekend, shared it in teacher Facebook groups, and hit $10k MRR in months.",
        zh: "他发现伴侣每晚要花 2 小时给在线英语学生写重复评语，周末顺手写了个浏览器插件，发到外教 Facebook 群里，几个月就涨到 $10k MRR。",
      },
      growthPlaybook: [
        {
          en: "Pick a community with budget and boring daily pain (teachers, dentists, podcasters, agencies) instead of building another todo app for devs.",
          zh: "选有预算、有高频枯燥痛点的垂直群体（教师、播客主、PR 公司），避开红海程序员工具。",
        },
        {
          en: "Build referral rewards directly inside the app — teachers invited other teachers to get 10% off.",
          zh: "在产品内嵌老带新折扣机制，让精准圈子自发裂变。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "Ask friends or family in non-tech jobs: 'What annoying spreadsheet or copy-paste task wastes 5 hours of your week?'",
          zh: "问问你身边非互联网行业的朋友：「你每周最烦、最耗时的复制粘贴工作是什么？」",
        },
        {
          en: "Document your systems and keep your codebase clean from day one — it makes your SaaS 3x more sellable later.",
          zh: "保持代码整洁、文档清晰，未来如果想卖掉项目时估值能高出很多。",
        },
        {
          en: "Talk to users inside the communities where they already hang out (Facebook Groups, Reddit, Slack).",
          zh: "去目标用户本来就扎堆的社区听他们吐槽，而不是空想需求。",
        },
      ],
      featuredQuote: {
        en: "Find an audience you genuinely want to help, listen to their critical problems, and build the simplest cure.",
        zh: "找到一群你真心想帮助的人，听清他们最痛的问题，然后给出最简单的解药。",
      },
      keyMetrics: [
        { label: { en: "FeedbackPanda Exit", zh: "退出时 MRR" }, value: "$55k MRR" },
        { label: { en: "Podscan.fm MRR", zh: "新产品 MRR" }, value: "$28k/mo" },
        { label: { en: "Core Framework", zh: "核心方法论" }, value: "Audience First" },
      ],
    },
  },
  {
    username: "sindresorhus",
    name: "Sindre Sorhus",
    avatarInitials: "SS",
    avatarGradient: "from-sky-400 to-indigo-600",
    location: "Norway / Thailand",
    tagline: {
      en: "Open-source legend (1,000+ npm packages) & prolific indie macOS/iOS app maker.",
      zh: "开源传奇（1,000+ npm 包作者），同时单人打造数十款精品 macOS/iOS 独立应用。",
    },
    bio: {
      en: "Full-time open-source maintainer and indie Apple platform developer. Built a sustainable portfolio of 30+ ultra-polished macOS & iOS utilities (Dato, Velja, Supercharge, Actions, Pure Paste) loved by power users worldwide.",
      zh: "全职开源维护者与苹果生态独立开发者。单人维护 30+ 款极致打磨的 macOS/iOS 效率应用（Dato、Velja、Supercharge、Pure Paste），靠 App Store 买断与开源赞助实现完全财务自由。",
    },
    status: "sponsor_me",
    theme: "minimal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 25000,
    mrrHistory: [
      { month: "Oct", mrr: 21000 },
      { month: "Nov", mrr: 22000 },
      { month: "Dec", mrr: 23000 },
      { month: "Jan", mrr: 23800 },
      { month: "Feb", mrr: 24400 },
      { month: "Mar", mrr: 25000 },
    ],
    xHandle: "sindresorhus",
    githubHandle: "sindresorhus",
    website: "https://sindresorhus.com",
    githubStats: {
      contributionsLastYear: 3850,
      publicRepos: 1120,
      totalStars: 580000,
      heatmap: generateHeatmap(1404, 0.94),
    },
    techStack: ["Swift", "SwiftUI", "TypeScript", "Node.js", "macOS / iOS"],
    products: [
      {
        id: "dato",
        name: "Dato",
        tagline: {
          en: "A better menu bar clock, calendar & time-zone manager for macOS.",
          zh: "macOS 菜单栏最强日历、多时区与会议提醒工具。",
        },
        url: "https://sindresorhus.com/dato",
        icon: "📅",
        accentColor: "#0EA5E9",
        status: "active",
        mrr: 9500,
        users: "50k+ Mac users",
        launchedYear: 2019,
        techStack: ["Swift", "SwiftUI", "App Store"],
      },
      {
        id: "supercharge",
        name: "Supercharge",
        tagline: {
          en: "Collection of 50+ missing macOS tweaks and power-user enhancements.",
          zh: "补齐 macOS 50+ 项缺失体验的效率增强神器。",
        },
        url: "https://sindresorhus.com/supercharge",
        icon: "🔋",
        accentColor: "#10B981",
        status: "active",
        mrr: 8500,
        launchedYear: 2024,
        techStack: ["Swift", "macOS"],
      },
      {
        id: "velja",
        name: "Velja",
        tagline: {
          en: "Smart browser picker & link router for macOS power users.",
          zh: "macOS 智能浏览器分流器，按规则自动打开对应浏览器。",
        },
        url: "https://sindresorhus.com/velja",
        icon: "🧭",
        accentColor: "#6366F1",
        status: "active",
        mrr: 4000,
        launchedYear: 2022,
        techStack: ["Swift", "SwiftUI"],
      },
    ],
    milestones: [
      {
        year: "2018",
        title: {
          en: "Crossed 1,000+ open-source npm packages downloaded billions of times/month.",
          zh: "开源超过 1,000 个 npm 包，月下载量达数十亿次。",
        },
        metric: "580k+ Stars",
      },
      {
        year: "2024",
        title: {
          en: "Built a 30+ app indie macOS/iOS portfolio generating steady passive income.",
          zh: "形成 30+ 款苹果生态精品独立应用矩阵，稳定产生可观现金流。",
        },
        metric: "$25k+/mo",
      },
    ],
    story: {
      slug: "sindre-sorhus-macos-indie-app-portfolio",
      category: "ship_fast",
      readTimeMinutes: 4,
      headline: {
        en: "The Small-Apps Portfolio Model: How Sindre Sorhus Thrives with 30+ Mac Utilities",
        zh: "小而美应用矩阵：Sindre Sorhus 如何靠 30+ 款 macOS 工具过上自由人生",
      },
      summary: {
        en: "Not every indie hacker needs a giant B2B SaaS — building dozens of focused, zero-server macOS/iOS utilities creates calm, zero-ops income.",
        zh: "不是所有独立开发者都必须做重运营的 B2B SaaS——做一批零服务器成本、极致打磨的桌面/iOS 小工具，同样能过上极度从容的生活。",
      },
      howFirstDollar: {
        en: "Sindre scratched his own macOS annoyances (better clock, plain-text pasting, browser switching), released free utilities alongside $6–$16 paid apps on the Mac App Store, and cross-promoted every app inside his own portfolio.",
        zh: "他专门解决自己日常用 Mac 的小痛点，把免费工具和 $6–$16 的付费应用同时上架 Mac App Store，并在所有应用内互相推荐。",
      },
      growthPlaybook: [
        {
          en: "Zero-server, zero-ops economics: native macOS/iOS apps have ~0% hosting costs and near-zero downtime stress.",
          zh: "零服务器成本：原生 Mac/iOS 工具几乎没有云主机账单和半夜宕机焦虑。",
        },
        {
          en: "Free flagship tools drive paid app discovery: Pure Paste & Velja bring tens of thousands of Mac power users into his ecosystem.",
          zh: "免费爆款带付费产品：用 Pure Paste、Velja 等免费神器吸引数万 Mac 极客，自然转化为 Dato/Supercharge 付费用户。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "App Store / Setapp / Lemon Squeezy give you built-in discovery & tax handling without complex marketing.",
          zh: "善用 App Store、Setapp 和 Lemon Squeezy，自带精准搜索流量和全球税务代缴。",
        },
        {
          en: "Craftsmanship stands out immediately in native apps — polish one tiny workflow to perfection.",
          zh: "原生应用的「精致感」极易形成口碑，把一个小交互打磨到极致就会被疯狂自来水推荐。",
        },
        {
          en: "Open source builds unmatched reputation that converts into sponsors, users, and lifelong goodwill.",
          zh: "开源贡献积累的个人声誉，会在未来持续反哺你的付费产品。",
        },
      ],
      featuredQuote: {
        en: "Build small, focused tools that do one thing exceptionally well — and respect the user's system.",
        zh: "做小巧、专注的工具，把一件事做到极致，并尊重用户的系统体验。",
      },
      keyMetrics: [
        { label: { en: "GitHub Stars", zh: "开源总星标" }, value: "580k+" },
        { label: { en: "Apple Apps", zh: "上线应用数" }, value: "30+" },
        { label: { en: "Server Cost", zh: "服务器成本" }, value: "~$0/mo" },
      ],
    },
  },
  {
    username: "bhanuteja",
    name: "Bhanu Teja P",
    avatarInitials: "BT",
    avatarGradient: "from-orange-500 to-rose-600",
    location: "Hyderabad, India",
    tagline: {
      en: "Solo maker of SiteGPT ($15k+ MRR) & Feather.so (acquired). Built in public from India.",
      zh: "来自印度的单人独立开发者，打造 SiteGPT（$15k+ MRR）并成功出售 Feather.so。",
    },
    bio: {
      en: "Quit his software job in India to bootstrap SaaS for global customers. Built Feather (Notion-to-blog, later acquired) and rode the AI wave with SiteGPT — proving you can build high-MRR USD SaaS from anywhere in the world.",
      zh: "辞去工程师工作面向全球做美金 SaaS。先后打造 Notion 博客工具 Feather（已成功出售）和企业 AI 客服工具 SiteGPT，证明身在亚洲也能轻松赚全球美金订阅。",
    },
    status: "building",
    theme: "terminal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 18000,
    mrrHistory: [
      { month: "Oct", mrr: 14500 },
      { month: "Nov", mrr: 15200 },
      { month: "Dec", mrr: 16000 },
      { month: "Jan", mrr: 16800 },
      { month: "Feb", mrr: 17400 },
      { month: "Mar", mrr: 18000 },
    ],
    xHandle: "pbteja1998",
    githubHandle: "pbteja1998",
    website: "https://sitegpt.ai",
    githubStats: {
      contributionsLastYear: 1340,
      publicRepos: 42,
      totalStars: 1120,
      heatmap: generateHeatmap(1505, 0.77),
    },
    techStack: ["Next.js", "TypeScript", "Prisma", "PostgreSQL", "OpenAI"],
    products: [
      {
        id: "sitegpt",
        name: "SiteGPT",
        tagline: {
          en: "AI customer support chatbot trained on your website content.",
          zh: "基于网站内容训练的 B2B AI 客服机器人 SaaS。",
        },
        url: "https://sitegpt.ai",
        icon: "🤖",
        accentColor: "#F97316",
        status: "active",
        mrr: 18000,
        users: "350+ B2B customers",
        launchedYear: 2023,
        techStack: ["Next.js", "Prisma", "OpenAI"],
      },
      {
        id: "feather-exit",
        name: "Feather.so",
        tagline: {
          en: "Notion to Blog platform — grown to $10k+ MRR and acquired.",
          zh: "Notion 一键生成 SEO 博客平台，做到 $10k+ MRR 后成功出售。",
        },
        icon: "🪶",
        accentColor: "#10B981",
        status: "acquired",
        mrr: 0,
        exitPrice: "$250k+ est.",
        launchedYear: 2022,
        techStack: ["Next.js", "Notion API"],
      },
    ],
    milestones: [
      {
        year: "2022",
        title: {
          en: "Grew Feather.so to $10k+ MRR by building in public on X.",
          zh: "通过在 X 坚持公开构建，将 Feather.so 做到 $10k+ MRR。",
        },
        metric: "$10k MRR",
      },
      {
        year: "2023",
        title: {
          en: "Launched SiteGPT in 2 weeks — hit $10k MRR in its very first month.",
          zh: "花 2 周上线 SiteGPT，首月即突破 $10k MRR。",
        },
        metric: "$10k in 30d",
      },
    ],
    story: {
      slug: "bhanu-teja-sitegpt-10k-mrr-first-month",
      category: "ai_pivot",
      readTimeMinutes: 4,
      headline: {
        en: "How Bhanu Teja Built SiteGPT from a Feature Inside His Own Blog Tool and Hit $10k MRR in 30 Days",
        zh: "从老产品的附属功能孵化爆品：Bhanu Teja 如何用 SiteGPT 首月冲到 $10k MRR",
      },
      summary: {
        en: "Spinning off a single high-demand AI feature into a standalone B2B SaaS with higher pricing ($49–$399/mo).",
        zh: "把老产品里最受欢迎的一个 AI 功能拆出来做成独立 B2B SaaS，并大胆定价 $49–$399/月，首月即实现收入飞跃。",
      },
      howFirstDollar: {
        en: "Bhanu originally added an AI chatbot feature for Feather.so blogs. Seeing massive excitement on X, he spun it out as SiteGPT in 14 days with a $49/mo starter plan and crossed $10k MRR in month one.",
        zh: "他原本只是给 Feather 博客加了个 AI 问答小功能，发推后反响炸裂，于是花 14 天拆成独立产品 SiteGPT，起步价定在 $49/月，第一个月就破了 $10k MRR。",
      },
      growthPlaybook: [
        {
          en: "Charge B2B prices from day one: $49/mo minimum filters out high-maintenance freebie seekers.",
          zh: "第一天就敢收 B2B 价格：$49/月起步直接筛掉低价值白嫖用户。",
        },
        {
          en: "Spin off winning features: pay close attention to which feature demo gets 5x more replies on X.",
          zh: "把评论区反响最热的功能单独拆成新产品。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "Geo-arbitrage is an indie hacker superpower: live in a low-cost city while selling USD SaaS globally.",
          zh: "地理套利是亚洲独立开发者的天然优势：低成本生活，赚全球美金 MRR。",
        },
        {
          en: "Higher pricing ($49+/mo) means you only need 200 customers to hit $10k MRR.",
          zh: "定价 $49/月 以上，意味着你只需要 200 个付费客户就能做到 $10k MRR。",
        },
        {
          en: "Selling an older SaaS frees up both cash and focus for your next big wave.",
          zh: "适时卖掉不再想维护的老项目，既能回笼资金又能集中精力打新仗。",
        },
      ],
      featuredQuote: {
        en: "You don't need 10,000 users to change your life. You need 200 businesses paying $50/month.",
        zh: "改变你的人生不需要一万个用户，只需要 200 家每月付 $50 的企业。",
      },
      keyMetrics: [
        { label: { en: "Month 1 MRR", zh: "首月 MRR" }, value: "$10k MRR" },
        { label: { en: "Prior Exit", zh: "历史出售" }, value: "Feather.so" },
        { label: { en: "Pricing Tier", zh: "起步定价" }, value: "$49/mo+" },
      ],
    },
  },
  {
    username: "nicojeannen",
    name: "Nico Jeannen",
    avatarInitials: "NJ",
    avatarGradient: "from-teal-500 to-emerald-600",
    location: "France / Nomad",
    tagline: {
      en: "Sold MakeLogoAI for $65k in 4 months. Built TalkNotes ($15k+ MRR).",
      zh: "上线 4 个月以 $65k 卖掉 MakeLogoAI，后打造语音笔记 SaaS TalkNotes（$15k+ MRR）。",
    },
    bio: {
      en: "Self-taught developer who turned rapid 48-hour AI experiments into real exits and recurring SaaS. Proved you don't need a massive exit to transform your life — small $50k–$200k micro-exits compound fast.",
      zh: "自学编程的快节奏独立开发者，把 48 小时写出的 AI 小产品卖到 $65k，随后专注语音转文字工具 TalkNotes 并做到 $15k+ MRR。",
    },
    status: "building",
    theme: "terminal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 16000,
    mrrHistory: [
      { month: "Oct", mrr: 12000 },
      { month: "Nov", mrr: 13000 },
      { month: "Dec", mrr: 13800 },
      { month: "Jan", mrr: 14500 },
      { month: "Feb", mrr: 15200 },
      { month: "Mar", mrr: 16000 },
    ],
    xHandle: "nico_jeannen",
    githubHandle: "nicojeannen",
    website: "https://talknotes.io",
    githubStats: {
      contributionsLastYear: 920,
      publicRepos: 19,
      totalStars: 410,
      heatmap: generateHeatmap(1606, 0.7),
    },
    techStack: ["Nuxt / Vue", "Next.js", "Whisper AI", "Stripe", "Tailwind"],
    products: [
      {
        id: "talknotes",
        name: "TalkNotes",
        tagline: {
          en: "Turn messy voice memos into structured notes, blog posts & action items.",
          zh: "把凌乱的语音备忘录一键变成结构化笔记、文章与待办清单。",
        },
        url: "https://talknotes.io",
        icon: "🗣️",
        accentColor: "#14B8A6",
        status: "active",
        mrr: 16000,
        users: "12k+ users",
        launchedYear: 2023,
        techStack: ["Vue", "Whisper", "GPT-4"],
      },
      {
        id: "makelogoai",
        name: "MakeLogoAI",
        tagline: {
          en: "AI logo generator built in 48 hours — sold for $65,000 on Acquire.com.",
          zh: "48 小时写出的 AI Logo 生成器，4 个月后以 $65,000 成功出售。",
        },
        icon: "🎨",
        accentColor: "#10B981",
        status: "acquired",
        mrr: 0,
        exitPrice: "$65k",
        launchedYear: 2022,
        techStack: ["Vue", "Stable Diffusion", "Stripe"],
      },
    ],
    milestones: [
      {
        year: "2023",
        title: {
          en: "Sold MakeLogoAI for $65k just 4 months after building it in a weekend.",
          zh: "周末写出的 MakeLogoAI 仅运营 4 个月便以 $65k 现金退出。",
        },
        metric: "$65k Exit",
      },
      {
        year: "2024+",
        title: {
          en: "Grew TalkNotes past $15k MRR with short-form video ads & SEO.",
          zh: "靠短视频广告与 SEO 将 TalkNotes 稳定做到 $15k+ MRR。",
        },
        metric: "$16k MRR",
      },
    ],
    story: {
      slug: "nico-jeannen-makelogoai-65k-micro-exit",
      category: "ship_fast",
      readTimeMinutes: 4,
      headline: {
        en: "Built in 48 Hours, Sold for $65,000: The Power of Micro-Exits",
        zh: "48 小时开发、4 个月套现 $65,000：新手最该学会的微型退出打法",
      },
      summary: {
        en: "How a beginner-friendly 48-hour build generated $20k in sales and a $65k acquisition — funding his freedom to build TalkNotes.",
        zh: "一个小巧的周末项目赚了 $20k 流水后再卖 $65k，直接换来两三年自由时间去打磨长期订阅产品。",
      },
      howFirstDollar: {
        en: "Nico built an AI logo generator over a weekend, posted a simple Product Hunt launch + Reddit thread, and charged $9.99 per logo pack. It made $1,000+ in its first 48 hours.",
        zh: "他花一个周末做出 AI Logo 生成器，定价 $9.99/套，发到 Product Hunt 和 Reddit，48 小时内就进账超 $1,000。",
      },
      growthPlaybook: [
        {
          en: "Test paid acquisition early once unit economics work: simple 15-second demo videos on Meta/TikTok scaled TalkNotes profitably.",
          zh: "一旦客单价跑通就测试小额信息流广告：15 秒直白演示视频就能带来正 ROI 增长。",
        },
        {
          en: "Micro-exits are real: Acquire.com & Flippa have thousands of buyers hungry for profitable $1k–$5k/mo apps.",
          zh: "善用微型退出：Acquire.com 上有大量买家专门收购月入 $1k–$5k 的小 SaaS。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "A $50k–$100k micro-exit is 10x more achievable than a unicorn — and gives you instant multi-year runway.",
          zh: "卖出一个 $50k–$100k 的小项目比做独角兽容易 100 倍，却能立刻给你换来几年自由时间。",
        },
        {
          en: "Keep your first product brutally simple: 1 input, 1 clear output, 1 Stripe checkout.",
          zh: "第一个产品一定要极简：一个输入、一个清晰输出、一个 Stripe 结账按钮。",
        },
        {
          en: "Learn basic copywriting and short-form video demos — they multiply every product you launch.",
          zh: "学一点基础文案和 15 秒短视频演示，它会放大你之后做的每一个产品。",
        },
      ],
      featuredQuote: {
        en: "Your first win doesn't need to be a $10M company. A $65k exit buys you the time to win bigger.",
        zh: "你的第一次胜利不需要是千万美金公司，一次 $65k 的微型退出就足以买下你继续赢的时间。",
      },
      keyMetrics: [
        { label: { en: "Micro-Exit", zh: "微型退出" }, value: "$65k" },
        { label: { en: "TalkNotes MRR", zh: "TalkNotes 月收" }, value: "$16k/mo" },
        { label: { en: "MVP Time", zh: "MVP 耗时" }, value: "48 Hours" },
      ],
    },
  },
  {
    username: "yannickveys",
    name: "Yannick Veys",
    avatarInitials: "YV",
    avatarGradient: "from-amber-500 to-red-600",
    location: "Belgium / Europe",
    tagline: {
      en: "Co-founder of Hypefury ($55k+ MRR) — bootstrapped X & LinkedIn growth SaaS.",
      zh: "Hypefury 联合创始人（$55k+ MRR），零融资社媒增长与排期 SaaS 标杆。",
    },
    bio: {
      en: "Turned a simple Twitter auto-plug and thread scheduling tool into a $650k+ ARR bootstrapped SaaS by embedding inside creator communities and offering a clean recurring affiliate engine.",
      zh: "把一个「推文爆了自动跟评挂产品链接（Auto-Plug）」的小痛点做成 $55k+ MRR 的常青 SaaS。",
    },
    status: "building",
    theme: "minimal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 58000,
    mrrHistory: [
      { month: "Oct", mrr: 52000 },
      { month: "Nov", mrr: 53500 },
      { month: "Dec", mrr: 54500 },
      { month: "Jan", mrr: 55800 },
      { month: "Feb", mrr: 57000 },
      { month: "Mar", mrr: 58000 },
    ],
    xHandle: "Yannick_Veys",
    githubHandle: "hypefury",
    website: "https://hypefury.com",
    githubStats: {
      contributionsLastYear: 810,
      publicRepos: 9,
      totalStars: 310,
      heatmap: generateHeatmap(1707, 0.64),
    },
    techStack: ["React", "Node.js", "PostgreSQL", "Redis", "Stripe"],
    products: [
      {
        id: "hypefury",
        name: "Hypefury",
        tagline: {
          en: "Grow & monetize your X / LinkedIn audience with auto-plugs & thread scheduling.",
          zh: "支持爆帖自动跟评卖货（Auto-Plug）与定时排期的 X/LinkedIn 增长 SaaS。",
        },
        url: "https://hypefury.com",
        icon: "🔥",
        accentColor: "#F59E0B",
        status: "active",
        mrr: 58000,
        users: "3,000+ creators",
        launchedYear: 2020,
        techStack: ["React", "Node.js", "Stripe"],
      },
    ],
    milestones: [
      {
        year: "2020",
        title: {
          en: "Invented the 'Auto-Plug' feature — when a tweet goes viral, automatically reply with your newsletter/product link.",
          zh: "首创「爆帖自动跟评（Auto-Plug）」功能，直接帮创作者把流量变现。",
        },
        metric: "$10k MRR",
      },
      {
        year: "2023+",
        title: {
          en: "Scaled past $55k+ MRR with profitable organic content & affiliate flywheel.",
          zh: "靠内容营销与分销联盟稳健突破 $55k+ MRR。",
        },
        metric: "$58k MRR",
      },
    ],
    story: {
      slug: "yannick-veys-hypefury-auto-plug-saas",
      category: "seo_growth",
      readTimeMinutes: 4,
      headline: {
        en: "How One Signature Feature ('Auto-Plug') Turned Hypefury into a $58k/mo SaaS",
        zh: "一个杀手级功能吃透红海赛道：Hypefury 如何靠 Auto-Plug 做到 $58k MRR",
      },
      summary: {
        en: "Entering a crowded market (Buffer/Hootsuite already existed!) and winning by focusing exclusively on helping creators monetize, not just schedule.",
        zh: "哪怕 Buffer、Hootsuite 等巨头早已存在，只要切中「帮创作者直接变现」这一个差异化杀手功能，依然能在红海里杀出重围。",
      },
      howFirstDollar: {
        en: "Instead of building a generic Buffer clone, they built 'Auto-Plug' (auto-reply with your Gumroad/newsletter link once a tweet hits 50 likes) and pitched it directly to indie creators on X.",
        zh: "他们没有做一个平庸的定时发帖工具，而是首创「推文点赞破 50 自动跟评挂商品链接」，直接戳中创作者变现神经。",
      },
      growthPlaybook: [
        {
          en: "Differentiate on ROI, not features: 'Make more money from your tweets' beats 'Schedule tweets'.",
          zh: "围绕 ROI 讲差异化：「让你的推文直接变现」比「定时发推」吸引力强十倍。",
        },
        {
          en: "Co-market with Gumroad & newsletter creators whose audiences desperately want sales automation.",
          zh: "与 Gumroad 卖家和 Newsletter 创作者深度捆绑合作。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "A crowded market is a GOOD sign — it proves people pay. You just need one sharp wedge feature.",
          zh: "赛道拥挤其实是好事，说明用户本来就愿意掏钱，你只需要一个极其锋利的切入点。",
        },
        {
          en: "Tie your tool directly to your customer's revenue so canceling your subscription feels like losing money.",
          zh: "把你的产品直接绑在客户的赚钱环节上，用户就不会轻易退订。",
        },
        {
          en: "Talk to power users weekly — they will literally invent your best features for you.",
          zh: "每周和重度用户聊一次，最炸裂的功能往往是他们替你发明的。",
        },
      ],
      featuredQuote: {
        en: "Never compete with giants on feature count. Beat them on one workflow that makes your niche money.",
        zh: "永远不要和巨头拼功能数量，用一个能帮细分人群赚钱的工作流打穿他们。",
      },
      keyMetrics: [
        { label: { en: "Monthly Revenue", zh: "月收入" }, value: "$58k/mo" },
        { label: { en: "Signature Wedge", zh: "杀手锏功能" }, value: "Auto-Plug" },
        { label: { en: "Funding", zh: "融资" }, value: "$0 VC" },
      ],
    },
  },
  {
    username: "shpigford",
    name: "Josh Pigford",
    avatarInitials: "JP",
    avatarGradient: "from-emerald-500 to-blue-600",
    location: "USA",
    tagline: {
      en: "Founded Baremetrics ($150k MRR -> $4M exit). Pioneer of the Open Startup movement.",
      zh: "Baremetrics 创始人（$150k MRR 后 $400 万出售），公开数据透明创业先驱。",
    },
    bio: {
      en: "Built Baremetrics in 8 days to give Stripe founders one-click MRR, churn, and LTV dashboards. Pioneered 'Open Startups' by publishing live revenue numbers publicly — inspiring thousands of indie hackers.",
      zh: "花 8 天做出 Stripe 收入分析看板 Baremetrics，并率先向全网公开实时营收数据，掀起了全球 Open Startup 与 Build in Public 透明创业浪潮。",
    },
    status: "building",
    theme: "paper",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 150000,
    mrrHistory: [
      { month: "Oct", mrr: 132000 },
      { month: "Nov", mrr: 136000 },
      { month: "Dec", mrr: 140000 },
      { month: "Jan", mrr: 143000 },
      { month: "Feb", mrr: 147000 },
      { month: "Mar", mrr: 150000 },
    ],
    xHandle: "Shpigford",
    githubHandle: "Shpigford",
    website: "https://joshpigford.com",
    githubStats: {
      contributionsLastYear: 1050,
      publicRepos: 45,
      totalStars: 1900,
      heatmap: generateHeatmap(1808, 0.71),
    },
    techStack: ["Ruby on Rails", "PostgreSQL", "Stripe API", "React"],
    products: [
      {
        id: "baremetrics",
        name: "Baremetrics",
        tagline: {
          en: "One-click SaaS subscription analytics & forecasting for Stripe — sold for $4M.",
          zh: "一键对接 Stripe 的 SaaS 订阅收入与流失分析看板，以 $400 万出售。",
        },
        url: "https://baremetrics.com",
        icon: "📉",
        accentColor: "#3B82F6",
        status: "acquired",
        mrr: 150000,
        exitPrice: "$4M",
        launchedYear: 2013,
        techStack: ["Rails", "Stripe API", "Postgres"],
      },
    ],
    milestones: [
      {
        year: "2013",
        title: {
          en: "Built Baremetrics v1 in 8 days to solve his own Stripe reporting headache.",
          zh: "为解决自己看 Stripe 报表的痛点，8 天写出 Baremetrics v1。",
        },
        metric: "8-Day MVP",
      },
      {
        year: "2020",
        title: {
          en: "Sold Baremetrics for $4,000,000 after growing it to $150k+ MRR.",
          zh: "做到 $150k+ MRR 后以 $400 万美金成功出售。",
        },
        metric: "$4M Exit",
      },
    ],
    story: {
      slug: "josh-pigford-baremetrics-open-startup-4m-exit",
      category: "solo_millionaire",
      readTimeMinutes: 4,
      headline: {
        en: "How Publishing Live Revenue Turned an 8-Day Stripe Tool into a $4M Exit",
        zh: "公开真实收入的力量：8 天写出的 Stripe 工具如何卖到 $400 万美金",
      },
      summary: {
        en: "Radical transparency isn't just a gimmick — Baremetrics' public live dashboard became its #1 marketing channel and spawned an entire movement.",
        zh: "极度透明不是噱头——Baremetrics 把自己的实时营收面板公开在官网，不仅成了最强拉新引擎，更催生了整个 Build in Public 文化。",
      },
      howFirstDollar: {
        en: "Josh needed clean MRR & churn numbers from Stripe for his own small app. He built Baremetrics in 8 days, tweeted a screenshot, and signed his first paying founders that very week.",
        zh: "Josh 只是想更方便地看自己小产品的 Stripe MRR 和流失率，8 天写完发了张截图到推特，当周就签下首批付费 SaaS 创始人。",
      },
      growthPlaybook: [
        {
          en: "Dogfood in public: making Baremetrics' own live dashboard public demonstrated the product better than any sales call.",
          zh: "公开吃自己的狗粮：把自家实时数据看板挂在官网，就是全世界最好的产品演示。",
        },
        {
          en: "Build on top of a fast-growing ecosystem (Stripe): as Stripe grew 10x, Baremetrics rode the tailwind.",
          zh: "寄生在高速增长的大生态上（Stripe / Shopify / Notion / OpenAI），顺风借势。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "Build a focused analytics, workflow, or reporting add-on for a booming platform (Stripe, Shopify, Linear, Supabase).",
          zh: "给高速增长的大平台（Stripe、Shopify、Supabase、AI API）做垂直增强工具，成功率极高。",
        },
        {
          en: "Sharing your real numbers publicly builds instant trust — which is literally why indiehackers.cv exists.",
          zh: "公开真实数据能瞬间建立信任——这正是 indiehackers.cv 的核心价值所在。",
        },
        {
          en: "Start with a narrow 8-day version; let paying customers pull you into advanced features.",
          zh: "先用 8 天做出极窄版本，让真正掏钱的客户推着你迭代高级功能。",
        },
      ],
      featuredQuote: {
        en: "Transparency is the ultimate shortcut to trust when you're a tiny unknown indie company.",
        zh: "当你是一家籍籍无名的小独立公司时，透明是建立信任最快的捷径。",
      },
      keyMetrics: [
        { label: { en: "Exit Price", zh: "出售金额" }, value: "$4M" },
        { label: { en: "Peak MRR", zh: "退出时 MRR" }, value: "$150k/mo" },
        { label: { en: "MVP Build", zh: "首版耗时" }, value: "8 Days" },
      ],
    },
  },
];
