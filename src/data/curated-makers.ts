import type { MakerProfile } from "@/types/profile";
import { generateHeatmap } from "@/lib/utils";
import { MORE_CURATED_MAKERS } from "./more-curated-makers";
import { RESEARCHED_MAKERS_2026 } from "./researched-makers-2026";

const BASE_CURATED_MAKERS: MakerProfile[] = [
  {
    username: "levelsio",
    name: "Pieter Levels",
    avatarInitials: "PL",
    avatarGradient: "from-emerald-500 to-teal-700",
    location: "Nomad · Europe / Asia",
    tagline: {
      en: "Solo founder shipping 40+ startups. 4 hits, $200k+/mo combined.",
      zh: "单人上线 40+ 项目的传奇独立开发者，4 款爆品合计月入 $200k+。",
    },
    bio: {
      en: "Self-taught builder running Photo AI, Interior AI, Nomad List, and Remote OK on plain PHP, SQLite, and jQuery. Proved you don't need VC funding or complex microservices to build multi-million dollar solo software.",
      zh: "自学成才的极致实用主义独立开发者，用原生 PHP + SQLite + jQuery 独自运营 Photo AI、Interior AI、Nomad List 和 Remote OK，证明无需融资和复杂架构也能做出年入数百万美金的单人 SaaS。",
    },
    status: "building",
    theme: "minimal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 245000,
    mrrHistory: [
      { month: "Oct", mrr: 185000 },
      { month: "Nov", mrr: 198000 },
      { month: "Dec", mrr: 210000 },
      { month: "Jan", mrr: 224000 },
      { month: "Feb", mrr: 236000 },
      { month: "Mar", mrr: 245000 },
    ],
    xHandle: "levelsio",
    githubHandle: "levelsio",
    website: "https://levels.io",
    githubStats: {
      contributionsLastYear: 1840,
      publicRepos: 18,
      totalStars: 4200,
      heatmap: generateHeatmap(101, 0.85),
    },
    techStack: ["PHP", "SQLite", "jQuery", "Vanilla CSS", "Stripe", "Cloudflare"],
    products: [
      {
        id: "photoai",
        name: "Photo AI",
        tagline: {
          en: "First AI photographer — train your model & generate studio photos.",
          zh: "全球首个 AI 摄影师，训练个人模型并生成棚拍级写真。",
        },
        url: "https://photoai.com",
        icon: "📸",
        accentColor: "#10B981",
        status: "active",
        mrr: 132000,
        users: "180k+ customers",
        launchedYear: 2023,
        techStack: ["PHP", "Flux/SD", "Stripe"],
        firstDollar: {
          en: "Built on top of his earlier Avatar AI viral hit — Pieter trained custom AI photo models, posted striking studio-style before/after samples on X with a $29/mo subscription, and crossed $50k+ MRR within months.",
          zh: "延续之前 Avatar AI 的爆火势能，他直接用自训 AI 摄影模型在 X 上晒出棚拍级样片并挂上 $29/月 订阅，几个月内就冲破 $50k+ MRR。",
        },
      },
      {
        id: "interiorai",
        name: "Interior AI",
        tagline: {
          en: "AI interior design & virtual staging for real estate.",
          zh: "面向房产与家装的 AI 室内设计与虚拟软装工具。",
        },
        url: "https://interiorai.com",
        icon: "🛋️",
        accentColor: "#3B82F6",
        status: "active",
        mrr: 45000,
        users: "90k+ customers",
        launchedYear: 2022,
        techStack: ["PHP", "Replicate", "Stripe"],
        firstDollar: {
          en: "Pieter wired Stable Diffusion img2img to a simple room-photo uploader in 5 days, tweeted before/after interior redesigns to X, and real estate agents immediately started paying $29/mo.",
          zh: "他花 5 天把 Stable Diffusion 图生图做成“上传毛坯房秒出装修效果图”网页发到 X，房产中介和房东当天就开始付 $29/月 订阅。",
        },
      },
      {
        id: "remoteok",
        name: "Remote OK",
        tagline: {
          en: "The #1 remote job board for tech & design talent.",
          zh: "全球排名第一的远程工作招聘平台。",
        },
        url: "https://remoteok.com",
        icon: "🌍",
        accentColor: "#EF4444",
        status: "active",
        mrr: 42000,
        users: "2M+ monthly visitors",
        launchedYear: 2015,
        techStack: ["PHP", "SQLite", "SEO"],
        firstDollar: {
          en: "Started as a spin-off remote jobs aggregator from Nomad List. Once SEO traffic grew for 'remote developer jobs', companies happily paid $299+ per job listing.",
          zh: "最初只是从 Nomad List 拆出来的远程岗位聚合页，靠「remote developer jobs」等长尾 SEO 词起量后，企业直接按单条 $299+ 付费发招聘。",
        },
      },
      {
        id: "nomadlist",
        name: "Nomad List",
        tagline: {
          en: "Best cities to live and work remotely as a digital nomad.",
          zh: "数字游民全球旅居城市数据与付费社区。",
        },
        url: "https://nomadlist.com",
        icon: "🏝️",
        accentColor: "#F59E0B",
        status: "active",
        mrr: 26000,
        users: "35k+ members",
        launchedYear: 2014,
        techStack: ["PHP", "SQLite", "Stripe"],
      },
      {
        id: "hoodmaps",
        name: "Hoodmaps",
        tagline: {
          en: "Crowdsourced city neighborhood vibes map.",
          zh: "众包城市街区标签地图，带来数百万病毒访问。",
        },
        icon: "🗺️",
        accentColor: "#8B5CF6",
        status: "graveyard",
        mrr: 0,
        launchedYear: 2017,
        techStack: ["PHP", "Maps"],
        lesson: {
          en: "Huge viral traffic doesn't automatically convert to SaaS MRR — use viral toys as top-of-funnel for paid products.",
          zh: "巨大的病毒流量不会自动变成 SaaS 订阅收入，但免费趣味工具是绝佳的顶级引流漏斗。",
        },
      },
    ],
    milestones: [
      {
        year: "2014",
        title: {
          en: "Started '12 Startups in 12 Months' challenge — Nomad List went viral on HN & PH.",
          zh: "发起「12 个月做 12 个创业项目」挑战，Nomad List 在 HN 和 PH 爆火。",
        },
        metric: "$1k MRR",
      },
      {
        year: "2018",
        title: {
          en: "Remote OK + Nomad List crossed $50k/mo completely solo.",
          zh: "Remote OK 与 Nomad List 单人运营突破月入 $50k。",
        },
        metric: "$50k MRR",
      },
      {
        year: "2022",
        title: {
          en: "Caught the generative AI wave early with Avatar AI & Interior AI.",
          zh: "第一时间踩中生成式 AI 浪潮，推出 Avatar AI 与 Interior AI。",
        },
        metric: "$120k MRR",
      },
      {
        year: "2024+",
        title: {
          en: "Photo AI scaled past $130k/mo; total solo portfolio crossed $200k+/mo.",
          zh: "Photo AI 单品月收入突破 $130k，个人产品矩阵稳定超过 $200k/月。",
        },
        metric: "$245k MRR",
      },
    ],
    story: {
      slug: "pieter-levels-12-startups-to-200k-mrr",
      category: "solo_millionaire",
      readTimeMinutes: 6,
      headline: {
        en: "How Pieter Levels Shipped 40+ Projects to Reach $245k/mo Solo",
        zh: "Pieter Levels 如何靠「40+ 快速试错」做到单人月入 $245k",
      },
      summary: {
        en: "Only ~4 of his 40+ launches succeeded — and those 4 built a multi-million dollar solo empire powered by boring tech and relentless public shipping.",
        zh: "他发布的 40 多个产品里只有 4 个真正成功，但正是这 4 个产品，靠最朴素的技术栈和极致的 Build in Public 撑起了年入数百万美金的单人帝国。",
      },
      howFirstDollar: {
        en: "Nomad List began as a crowdsourced Google Sheet of cities for digital nomads. After it hit #1 on Hacker News, Pieter turned it into a simple PHP page and added a paid Slack community + job board sponsorships — making his first $1,000 within days.",
        zh: "Nomad List 最初只是一个众包填写的 Google 表格。在 Hacker News 登顶后，他立刻做成一个简单网页，并上线了付费 Slack 社区和招聘广告位，几天内就赚到了第一个 $1,000。",
      },
      growthPlaybook: [
        {
          en: "Ship fast with boring tech: single VPS, PHP + SQLite, zero Kubernetes overhead so 90% of time goes to product & distribution.",
          zh: "用最熟悉的老技术极速交付：单台 VPS + PHP + SQLite，把 90% 的时间花在产品和营销上而不是折腾架构。",
        },
        {
          en: "Build in Public on X: share live revenue charts, raw prototypes, and customer feedback daily to build an organic audience of 500k+.",
          zh: "在 X 持续公开构建：每天晒真实收入、粗糙原型和用户反馈，积累了 50 万+ 精准粉丝的自带流量池。",
        },
        {
          en: "Programmatic SEO pages: Nomad List & Remote OK auto-generate thousands of long-tail city and job pages that rank #1 on Google.",
          zh: "程序化 SEO（pSEO）：为每个城市和远程岗位自动生成数千个长尾页面，常年霸占 Google 首页。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "Treat your first 5 products as practice reps, not your magnum opus. Speed of iteration beats perfection.",
          zh: "把前 5 个产品当成「练手和测市场」，不要闭门造车半年才上线。",
        },
        {
          en: "Solve a problem you personally experience, then charge from Day 1 (even a simple Stripe Payment Link).",
          zh: "从自己真实遇到的痛点出发，第 1 天就挂上 Stripe 收款链接验证付费意愿。",
        },
        {
          en: "Use whatever tech stack lets you ship this weekend — users never care about your framework.",
          zh: "用你周末就能上线的技术栈，付费用户从不关心你底层用的是什么框架。",
        },
      ],
      featuredQuote: {
        en: "You don't need to be a genius. You just need to ship 10x more things than everyone else and keep the ones that stick.",
        zh: "你不需要成为天才，只需要比别人多上线 10 倍的产品，然后把留得住用户的那个做深。",
      },
      keyMetrics: [
        { label: { en: "Reported MRR", zh: "公开月收入" }, value: "$245k/mo" },
        { label: { en: "Hit Rate", zh: "爆品命中率" }, value: "4 / 40+" },
        { label: { en: "Team Size", zh: "团队规模" }, value: "1 (Solo)" },
      ],
    },
  },
  {
    username: "marclou",
    name: "Marc Lou",
    avatarInitials: "ML",
    avatarGradient: "from-amber-500 to-orange-600",
    location: "Bali, Indonesia",
    tagline: {
      en: "Shipped 21+ micro-products in 2 years. Creator of ShipFast & DataFast.",
      zh: "2 年上线 21+ 款微型产品，ShipFast 与 DataFast 作者。",
    },
    bio: {
      en: "After getting fired and failing for 2 years with $0 revenue, Marc switched to shipping tiny products in days with humorous launch videos on X and Product Hunt — turning developer boilerplates & analytics into $60k+/mo.",
      zh: "经历过被裁员和连续两年零收入后，Marc 转向「几天做一个小产品 + 幽默短视频发布」的打法，靠 ShipFast、CodeFast 和 DataFast 做到月入 $60k+。",
    },
    status: "building",
    theme: "paper",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 68000,
    mrrHistory: [
      { month: "Oct", mrr: 44000 },
      { month: "Nov", mrr: 51000 },
      { month: "Dec", mrr: 55000 },
      { month: "Jan", mrr: 59000 },
      { month: "Feb", mrr: 63000 },
      { month: "Mar", mrr: 68000 },
    ],
    xHandle: "marc_louvion",
    githubHandle: "Marc-Lou-Org",
    website: "https://marclou.com",
    githubStats: {
      contributionsLastYear: 1420,
      publicRepos: 24,
      totalStars: 3100,
      heatmap: generateHeatmap(202, 0.78),
    },
    techStack: ["Next.js", "Tailwind CSS", "MongoDB", "Stripe", "Mailgun"],
    products: [
      {
        id: "shipfast",
        name: "ShipFast",
        tagline: {
          en: "The Next.js boilerplate with everything you need to ship a startup in days.",
          zh: "让独立开发者几天内上线 SaaS 的 Next.js 商业脚手架。",
        },
        url: "https://shipfa.st",
        icon: "⚡",
        accentColor: "#F59E0B",
        status: "active",
        mrr: 32000,
        users: "6,000+ makers",
        launchedYear: 2023,
        techStack: ["Next.js", "Tailwind", "Stripe"],
      },
      {
        id: "datafast",
        name: "DataFast",
        tagline: {
          en: "Revenue-focused web analytics built for indie founders.",
          zh: "把网站流量直接关联到 Stripe 收入的独立开发者数据分析 SaaS。",
        },
        url: "https://datafa.st",
        icon: "📊",
        accentColor: "#10B981",
        status: "active",
        mrr: 24000,
        users: "2,400+ sites",
        launchedYear: 2024,
        techStack: ["Next.js", "ClickHouse", "Stripe"],
      },
      {
        id: "codefast",
        name: "CodeFast",
        tagline: {
          en: "Learn to code & launch your first SaaS in 14 days.",
          zh: "面向零基础创业者的 14 天实战编程课程。",
        },
        url: "https://codefa.st",
        icon: "🎓",
        accentColor: "#6366F1",
        status: "active",
        mrr: 12000,
        users: "3,000+ students",
        launchedYear: 2024,
        techStack: ["Next.js", "Video", "Stripe"],
      },
      {
        id: "habitsgarden",
        name: "Habits Garden",
        tagline: {
          en: "Gamified habit tracker — sold on Acquire.com.",
          zh: "游戏化习惯养成应用，最终在 Acquire.com 成功出售。",
        },
        icon: "🌱",
        accentColor: "#22C55E",
        status: "acquired",
        mrr: 0,
        exitPrice: "$10k",
        launchedYear: 2022,
        techStack: ["Next.js", "MongoDB"],
      },
    ],
    milestones: [
      {
        year: "2022",
        title: {
          en: "Won Product Hunt Maker of the Year runner-up by launching tiny apps every month.",
          zh: "通过高频发布微型产品，获得 Product Hunt 年度 Maker 提名。",
        },
        metric: "$3k MRR",
      },
      {
        year: "2023",
        title: {
          en: "Packaged his own Next.js starter template as ShipFast — hit $40k in its first month.",
          zh: "把自己重复用的 Next.js 模板打包成 ShipFast，首月销售额突破 $40k。",
        },
        metric: "$40k/mo",
      },
      {
        year: "2025",
        title: {
          en: "Expanded into recurring SaaS with DataFast, tying traffic directly to Stripe revenue.",
          zh: "推出纯订阅 SaaS DataFast，将流量归因直接打通 Stripe 收入。",
        },
        metric: "$68k MRR",
      },
    ],
    story: {
      slug: "marc-lou-shipfast-micro-products",
      category: "ship_fast",
      readTimeMinutes: 5,
      headline: {
        en: "From $0 After 2 Years to $68k/mo: Marc Lou's 'Ship Fast' Playbook",
        zh: "从连续 2 年零收入到月入 $68k：Marc Lou 的极速上线与短视频发布打法",
      },
      summary: {
        en: "How turning your own internal workflow into a product — and pairing launches with funny 60-second videos — unlocked massive distribution.",
        zh: "把自己的内部开发脚手架打包售卖，并用 60 秒幽默短视频引爆 X 和 Product Hunt，是新手最容易模仿的破局路径。",
      },
      howFirstDollar: {
        en: "After 15+ tiny apps made almost nothing, Marc noticed other builders kept asking how he launched so fast. He packaged his own Next.js + Stripe + Auth setup into ShipFast for a one-time $169 fee and made $6,000 in 48 hours.",
        zh: "做了十几个小产品都不温不火后，Marc 发现评论区大家最常问的是「你怎么上线这么快」。于是他把自己攒的 Next.js + Stripe 模板打包成一次性收费 $169 的 ShipFast，48 小时卖出 $6,000。",
      },
      growthPlaybook: [
        {
          en: "Entertainment-first launch videos: self-deprecating 60-second skits on X outperform dry feature demos by 10x.",
          zh: "娱乐化发布视频：在 X 上发 60 秒自黑/幽默情景剧，传播效果是枯燥功能演示的 10 倍。",
        },
        {
          en: "Free mini-tools as magnets: ship free calculators and generators that link directly to your main paid SaaS.",
          zh: "免费小工具引流矩阵：做一堆免费计算器/小生成器，全部导流到主付费产品。",
        },
        {
          en: "Sell the pickaxes you already use: your own internal scripts, templates, or dashboards are often your best product.",
          zh: "卖你自己就在用的「铲子」：你为了提效写出来的脚本、模板和看板，往往是最容易变现的产品。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "Start with one-time payments if subscriptions feel hard — cash flow builds momentum fast.",
          zh: "如果纯订阅冷启动太难，可以先从一次性买断（One-time payment）切入快速拿到正反馈。",
        },
        {
          en: "Spend 50% of your time on marketing & storytelling, not just coding.",
          zh: "至少花 50% 的时间在内容、视频和分发上，不要把 100% 时间都花在写代码。",
        },
        {
          en: "Every failed launch still grows your audience and reusable codebase.",
          zh: "每一次失败的发布都在为你积累粉丝和可复用的代码资产。",
        },
      ],
      featuredQuote: {
        en: "Ship in days, not months. Market like a human, not a corporation.",
        zh: "按天上线，不要按月上线；像一个真实的人一样去做营销，而不是像冷冰冰的大公司。",
      },
      keyMetrics: [
        { label: { en: "Monthly Revenue", zh: "月收入" }, value: "$68k/mo" },
        { label: { en: "Products Shipped", zh: "上线产品数" }, value: "21+" },
        { label: { en: "Launch Style", zh: "核心杀手锏" }, value: "X Video + PH" },
      ],
    },
  },
  {
    username: "dannypostma",
    name: "Danny Postma",
    avatarInitials: "DP",
    avatarGradient: "from-violet-600 to-indigo-700",
    location: "Netherlands / Bali",
    tagline: {
      en: "Founder of HeadshotPro ($300k+/mo peak) & Headlime (acquired).",
      zh: "HeadshotPro 创始人（峰值月入 $300k+），曾高价出售 Headlime。",
    },
    bio: {
      en: "Conversion rate optimizer turned indie hacker. Sold his AI copywriting tool Headlime in 2021, failed several launches after, then built HeadshotPro — turning AI corporate headshots into a multi-million dollar B2B & B2C engine.",
      zh: "转化率优化专家转型的独立开发者。2021 年出售 AI 写作工具 Headlime，经历多次试错后打造出 AI 职业照产品 HeadshotPro，靠 SEO + B2B 团队套餐做到年入数百万美金。",
    },
    status: "building",
    theme: "terminal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 185000,
    mrrHistory: [
      { month: "Oct", mrr: 150000 },
      { month: "Nov", mrr: 162000 },
      { month: "Dec", mrr: 168000 },
      { month: "Jan", mrr: 174000 },
      { month: "Feb", mrr: 180000 },
      { month: "Mar", mrr: 185000 },
    ],
    xHandle: "dannypostmaa",
    githubHandle: "dannypostma",
    website: "https://dannypostma.com",
    githubStats: {
      contributionsLastYear: 960,
      publicRepos: 12,
      totalStars: 840,
      heatmap: generateHeatmap(303, 0.68),
    },
    techStack: ["Next.js", "Supabase", "Tailwind CSS", "Stripe", "Python GPU"],
    products: [
      {
        id: "headshotpro",
        name: "HeadshotPro",
        tagline: {
          en: "Professional corporate AI headshots for individuals & remote teams.",
          zh: "面向个人和远程企业团队的 AI 专业职业照生成平台。",
        },
        url: "https://headshotpro.com",
        icon: "👔",
        accentColor: "#8B5CF6",
        status: "active",
        mrr: 185000,
        users: "120k+ professionals",
        launchedYear: 2023,
        techStack: ["Next.js", "Supabase", "Flux"],
      },
      {
        id: "headlime",
        name: "Headlime",
        tagline: {
          en: "GPT-3 landing page copywriting assistant — acquired by Conversion.ai (Jasper).",
          zh: "基于 GPT-3 的落地页文案工具，被 Jasper.ai 收购。",
        },
        icon: "✍️",
        accentColor: "#10B981",
        status: "acquired",
        mrr: 0,
        exitPrice: "$1M+ est.",
        launchedYear: 2020,
        techStack: ["Vue", "OpenAI", "Stripe"],
      },
      {
        id: "deepagency",
        name: "Deep Agency",
        tagline: {
          en: "Virtual AI modeling agency experiment.",
          zh: "虚拟 AI 模特经纪公司尝试，因合规与定位问题关停。",
        },
        icon: "🧪",
        accentColor: "#64748B",
        status: "graveyard",
        mrr: 0,
        launchedYear: 2023,
        techStack: ["Next.js", "SDXL"],
        lesson: {
          en: "High-intent practical use cases (LinkedIn headshots) beat novelty demos every time.",
          zh: "高付费意图的刚需场景（求职/领英职业照）远胜过炫技型 AI 玩具。",
        },
      },
    ],
    milestones: [
      {
        year: "2021",
        title: {
          en: "Sold Headlime to Jasper (formerly Conversion.ai) after growing it solo.",
          zh: "单人把 Headlime 做起来后成功出售给 Jasper.ai。",
        },
        metric: "Acquired",
      },
      {
        year: "2023",
        title: {
          en: "Launched HeadshotPro and hit $100k/mo within 3 months via SEO + B2B team packages.",
          zh: "推出 HeadshotPro，靠 SEO 与企业团队套餐 3 个月内做到月入 $100k。",
        },
        metric: "$100k/mo",
      },
    ],
    story: {
      slug: "danny-postma-headshotpro-ai-seo",
      category: "ai_pivot",
      readTimeMinutes: 5,
      headline: {
        en: "How Danny Postma Turned AI Headshots into a $185k/mo Machine",
        zh: "Danny Postma 如何把「AI 职业照」做成月入 $185k 的印钞机",
      },
      summary: {
        en: "While everyone built generic AI avatar toys, Danny laser-focused on one high-value business outcome: professional LinkedIn & corporate team headshots.",
        zh: "当所有人都在做娱乐型 AI 头像玩具时，Danny 把切口缩窄到「领英求职照 & 远程团队统一形象照」，客单价和复购瞬间拉满。",
      },
      howFirstDollar: {
        en: "Danny saw people paying $250+ for studio headshots. He trained a custom DreamBooth pipeline, built a clean landing page with clear before/after examples, priced it at $29, and posted on X — making $5,000 in the first week.",
        zh: "他发现线下拍一套职业照要 $250+，于是用自调的 AI 模型做出高质感对比样片，定价 $29 在 X 发布，第一周就收入 $5,000。",
      },
      growthPlaybook: [
        {
          en: "Niche down to a high-ROI outcome: 'corporate headshots' beats 'AI photo generator' on conversion rate by 5x.",
          zh: "切入高价值刚需词：「企业职业照」的转化率是泛词「AI 生图」的 5 倍。",
        },
        {
          en: "Upgrade from B2C to B2B teams: adding a 'Teams' package ($39/seat) turned $29 orders into $1,500 company invoices.",
          zh: "从 B2C 顺延到 B2B：增加企业团队批量套餐，把 $29 的散单变成 $1,500 的企业大单。",
        },
        {
          en: "Invest early in SEO & comparison pages to capture non-X search intent permanently.",
          zh: "尽早布局 Google SEO 和细分行业落地页（律师/医生/房产经纪人职业照），摆脱对社媒热度的依赖。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "Don't sell 'AI'. Sell a specific expensive offline service made 10x cheaper and faster.",
          zh: "不要卖「AI 技术」，要卖「把某个昂贵的线下服务变便宜 10 倍、变快 100 倍」。",
        },
        {
          en: "Before/after visual proof on your landing page is your highest-converting salesperson.",
          zh: "落地页首屏直观的 Before / After 效果对比，是最强的销售员。",
        },
        {
          en: "Once B2C works, always add a Teams / Agency tier.",
          zh: "一旦 C 端跑通，立刻加上「团队版 / 代理商版」拉升客单价。",
        },
      ],
      featuredQuote: {
        en: "Positioning is everything. Same AI model, completely different willingness to pay.",
        zh: "定位决定一切。同样的底层模型，换一个刚需场景，用户的付费意愿天差地别。",
      },
      keyMetrics: [
        { label: { en: "Est. Monthly Rev", zh: "预估月收入" }, value: "$185k/mo" },
        { label: { en: "Prior Exit", zh: "历史退出" }, value: "Headlime" },
        { label: { en: "Main Channel", zh: "核心渠道" }, value: "SEO + B2B" },
      ],
    },
  },
  {
    username: "tdinh",
    name: "Tony Dinh",
    avatarInitials: "TD",
    avatarGradient: "from-sky-500 to-blue-700",
    location: "Ho Chi Minh City, Vietnam",
    tagline: {
      en: "Solo maker of TypingMind ($60k+/mo). Exited Black Magic for $128k.",
      zh: "TypingMind 创始人（月入 $60k+），曾以 $128k 出售 Black Magic。",
    },
    bio: {
      en: "Quit his senior software engineer job in 2021 to go full-time indie. Built DevUtils, Black Magic (sold for $128k), Xnapper, and TypingMind — a best-in-class UI for ChatGPT & Claude used by individuals and enterprises.",
      zh: "2021 年辞去资深工程师全职做独立开发。先后打造 DevUtils、Black Magic（$128k 出售）、Xnapper，最终凭 ChatGPT/Claude 高级客户端 TypingMind 做到月入 $60k+。",
    },
    status: "building",
    theme: "minimal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 62000,
    mrrHistory: [
      { month: "Oct", mrr: 48000 },
      { month: "Nov", mrr: 50000 },
      { month: "Dec", mrr: 53000 },
      { month: "Jan", mrr: 56000 },
      { month: "Feb", mrr: 59000 },
      { month: "Mar", mrr: 62000 },
    ],
    xHandle: "tdinh_me",
    githubHandle: "trungdq88",
    website: "https://tonydinh.com",
    githubStats: {
      contributionsLastYear: 1610,
      publicRepos: 48,
      totalStars: 5400,
      heatmap: generateHeatmap(404, 0.8),
    },
    techStack: ["Next.js", "TypeScript", "Electron", "Swift", "Lemon Squeezy"],
    products: [
      {
        id: "typingmind",
        name: "TypingMind",
        tagline: {
          en: "Better UI for ChatGPT, Claude & Gemini with team self-hosting.",
          zh: "支持多模型、知识库与企业私有化部署的高级 AI 聊天客户端。",
        },
        url: "https://typingmind.com",
        icon: "🧠",
        accentColor: "#0EA5E9",
        status: "active",
        mrr: 55000,
        users: "60k+ paid users",
        launchedYear: 2023,
        techStack: ["Next.js", "IndexedDB", "OpenAI API"],
      },
      {
        id: "devutils",
        name: "DevUtils",
        tagline: {
          en: "All-in-one offline developer utilities toolbox for macOS.",
          zh: "macOS 离线开发者瑞士军刀工具箱。",
        },
        url: "https://devutils.com",
        icon: "🧰",
        accentColor: "#6366F1",
        status: "active",
        mrr: 4500,
        users: "18k+ devs",
        launchedYear: 2020,
        techStack: ["Swift", "macOS"],
      },
      {
        id: "xnapper",
        name: "Xnapper",
        tagline: {
          en: "Take beautiful screenshots instantly on macOS.",
          zh: "一键美化代码与产品截图的 macOS 效率工具。",
        },
        url: "https://xnapper.com",
        icon: "✨",
        accentColor: "#EC4899",
        status: "active",
        mrr: 2500,
        launchedYear: 2022,
        techStack: ["Swift", "macOS"],
      },
      {
        id: "blackmagic",
        name: "Black Magic",
        tagline: {
          en: "Twitter analytics & CRM sidebar — sold for $128k.",
          zh: "Twitter 互动分析与 CRM 插件，以 $128k 成功出售。",
        },
        icon: "🪄",
        accentColor: "#18181B",
        status: "acquired",
        mrr: 0,
        exitPrice: "$128k",
        launchedYear: 2021,
        techStack: ["Next.js", "Chrome Ext"],
      },
    ],
    milestones: [
      {
        year: "2021",
        title: {
          en: "Quit day job with 2 years of savings; launched Black Magic & grew it to $14k MRR.",
          zh: "攒够两年存款辞职全职独立开发，做出 Black Magic 涨到 $14k MRR。",
        },
        metric: "$14k MRR",
      },
      {
        year: "2023",
        title: {
          en: "Sold Black Magic for $128k when Twitter API pricing changed; built TypingMind in 4 days.",
          zh: "Twitter API 涨价前果断 $128k 出售 Black Magic，并在 4 天内写出 TypingMind。",
        },
        metric: "$128k Exit",
      },
      {
        year: "2024+",
        title: {
          en: "Launched TypingMind Teams (B2B subscription) — grew past $60k/mo.",
          zh: "推出 TypingMind 团队订阅版，成功从买断转型高客单价 B2B，突破 $60k/月。",
        },
        metric: "$62k MRR",
      },
    ],
    story: {
      slug: "tony-dinh-typingmind-4-day-launch",
      category: "micro_saas_exit",
      readTimeMinutes: 5,
      headline: {
        en: "How Tony Dinh Built TypingMind in 4 Days After Selling His Previous App for $128k",
        zh: "卖掉老产品套现 $128k 后，Tony Dinh 如何用 4 天写出月入 $60k 的 TypingMind",
      },
      summary: {
        en: "A textbook lesson in platform risk management, lightning-fast execution on new APIs, and evolving a one-time tool into B2B recurring revenue.",
        zh: "这是一份关于规避平台风险、第一时间吃透新 API 红利，以及把买断制工具升级为 B2B 订阅 SaaS 的教科书级案例。",
      },
      howFirstDollar: {
        en: "The day OpenAI released the ChatGPT API, Tony built a clean browser UI with search, prompt library, and local storage in 4 days. He priced a lifetime license at $29 and made $20,000 in the first week.",
        zh: "OpenAI 开放 ChatGPT API 当天，Tony 花 4 天做出支持搜索、Prompt 库和本地存储的网页客户端，定价 $29 买断，上线第一周就卖了 $20,000。",
      },
      growthPlaybook: [
        {
          en: "Ride day-one API launches: being first with a polished UX when a major platform drops a new API gets instant organic press.",
          zh: "抢占新 API 发布第一波窗口：大厂发布新能力时，第一时间做出更好用的前端体验，自带全网免费曝光。",
        },
        {
          en: "Bridge from one-time B2C to recurring B2B: individual licenses funded development; 'TypingMind Custom / Teams' brought predictable MRR.",
          zh: "用 C 端买断养产品，用 B 端订阅赚长钱：个人买断带来现金流和口碑，随后推出企业自定义部署版拿到稳定 MRR。",
        },
        {
          en: "Manage platform risk proactively: exit or pivot before a single platform dependency kills your margins.",
          zh: "警惕单一平台依赖：在平台政策变动前果断套现或拓展多模型支持。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "Build a 'better UI wrapper' around a complex or ugly developer tool/API — UX polish is a real moat.",
          zh: "给难用的大厂工具/API 做一层「极致好用的壳」，优秀体验本身就是护城河。",
        },
        {
          en: "Keep 12–24 months of runway before quitting your job so you don't make desperate product decisions.",
          zh: "全职前留足 12-24 个月生活费，避免因为焦虑做出短视决策。",
        },
        {
          en: "Transparent monthly revenue retros on your blog build lifelong trust with customers.",
          zh: "坚持在个人网站写透明的月度收入复盘，会帮你赢得极高的客户信任。",
        },
      ],
      featuredQuote: {
        en: "Speed is the only unfair advantage a solo developer has against big tech.",
        zh: "速度是独立开发者面对大厂时唯一不公平的优势。",
      },
      keyMetrics: [
        { label: { en: "Monthly Revenue", zh: "月收入" }, value: "$62k/mo" },
        { label: { en: "MVP Build Time", zh: "MVP 开发耗时" }, value: "4 Days" },
        { label: { en: "Exit Value", zh: "出售套现" }, value: "$128k" },
      ],
    },
  },
  {
    username: "damengchen",
    name: "Damon Chen",
    avatarInitials: "DC",
    avatarGradient: "from-rose-500 to-pink-600",
    location: "Los Angeles, USA",
    tagline: {
      en: "Bootstrapped Testimonial.to & PDF.ai to $100k+/mo without VC.",
      zh: "零融资白手起家，把 Testimonial.to 和 PDF.ai 做到月入 $100k+。",
    },
    bio: {
      en: "Former Cisco engineer who built Testimonial.to to help SaaS founders collect video & text customer reviews with two lines of code, then co-built PDF.ai to ride the AI document wave.",
      zh: "前思科工程师，打造了让 SaaS 一键嵌入视频好评墙的 Testimonial.to，又在 AI 浪潮中联合打造 PDF.ai，双产品合计月入超 $100k。",
    },
    status: "building",
    theme: "minimal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 110000,
    mrrHistory: [
      { month: "Oct", mrr: 94000 },
      { month: "Nov", mrr: 98000 },
      { month: "Dec", mrr: 101000 },
      { month: "Jan", mrr: 104000 },
      { month: "Feb", mrr: 107000 },
      { month: "Mar", mrr: 110000 },
    ],
    xHandle: "damengchen",
    githubHandle: "damengchen",
    website: "https://testimonial.to",
    githubStats: {
      contributionsLastYear: 1120,
      publicRepos: 19,
      totalStars: 1300,
      heatmap: generateHeatmap(505, 0.72),
    },
    techStack: ["Next.js", "Firebase", "Vercel", "Stripe", "Tailwind CSS"],
    products: [
      {
        id: "testimonial",
        name: "Testimonial.to",
        tagline: {
          en: "Collect video & text testimonials and embed a Wall of Love in 2 minutes.",
          zh: "2 分钟收集客户视频/文字好评并嵌入官网的 Wall of Love 工具。",
        },
        url: "https://testimonial.to",
        icon: "💜",
        accentColor: "#8B5CF6",
        status: "active",
        mrr: 75000,
        users: "15k+ businesses",
        launchedYear: 2020,
        techStack: ["Next.js", "Firebase", "Stripe"],
      },
      {
        id: "pdfai",
        name: "PDF.ai",
        tagline: {
          en: "Chat with any PDF document using AI.",
          zh: "用 AI 与任意 PDF 文档对话，顶级精准域名自带流量。",
        },
        url: "https://pdf.ai",
        icon: "📄",
        accentColor: "#EF4444",
        status: "active",
        mrr: 35000,
        users: "1M+ users",
        launchedYear: 2023,
        techStack: ["Next.js", "OpenAI", "Pinecone"],
      },
    ],
    milestones: [
      {
        year: "2020",
        title: {
          en: "Built Testimonial.to MVP in 1 week after seeing creators struggle to collect video reviews.",
          zh: "看到创作者收集视频好评太麻烦，花 1 周写出 Testimonial.to。",
        },
        metric: "$1k MRR",
      },
      {
        year: "2022",
        title: {
          en: "Crossed $50k MRR via 'Powered by Testimonial' embed viral loop.",
          zh: "凭借嵌入组件底部的 Powered by 病毒传播，突破 $50k MRR。",
        },
        metric: "$50k MRR",
      },
      {
        year: "2024",
        title: {
          en: "Testimonial.to + PDF.ai crossed $100k+ combined MRR.",
          zh: "Testimonial.to 与 PDF.ai 双引擎合计月入突破 $100k+。",
        },
        metric: "$110k MRR",
      },
    ],
    story: {
      slug: "damon-chen-testimonial-embed-loop",
      category: "seo_growth",
      readTimeMinutes: 4,
      headline: {
        en: "The 'Powered By' Growth Loop: How Damon Chen Grew Testimonial.to to $75k+ MRR",
        zh: "靠「Powered by 嵌入组件」自传播：Damon Chen 如何把 Testimonial.to 做到 $75k MRR",
      },
      summary: {
        en: "Why embeddable widgets and exact-match domains create unstoppable compounding growth for bootstrapped SaaS.",
        zh: "嵌入式组件（Widget）+ 精准好域名，是独立开发者最省广告费、复利最强的增长引擎。",
      },
      howFirstDollar: {
        en: "Damon cold-DMed 20 course creators and SaaS founders on Twitter offering to set up their Wall of Love for free. Within two weeks, several upgraded to the $50/mo plan to remove branding.",
        zh: "他在 X 上私信了 20 位课程创作者和 SaaS 创始人，免费帮他们配置好评墙。两周内就有多人为了去水印升级了 $50/月 套餐。",
      },
      growthPlaybook: [
        {
          en: "Built-in product virality: every customer who embeds a Wall of Love becomes a permanent billboard + SEO backlink.",
          zh: "产品自带传播钩子：每个把好评墙嵌在官网的客户，都在免费帮你打广告并贡献高权重 SEO 外链。",
        },
        {
          en: "Exact-match domain leverage: acquiring PDF.ai gave instant trust, high click-through rate, and organic search authority.",
          zh: "好域名的杠杆效应：拿下 PDF.ai 这类直觉型域名，天然拉高点击率与用户信任度。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "B2B tools that help businesses make MORE money (social proof, conversion) are far easier to sell than productivity toys.",
          zh: "帮企业「多赚钱/提转化」的 B2B 工具，比省时间的效率玩具好卖 10 倍。",
        },
        {
          en: "Design an embeddable badge, share card, or public page into your SaaS from Day 1.",
          zh: "从第一天就在产品里设计好「可公开分享的页面或嵌入式徽章」（比如 indiehackers.cv 的个人主页和分享图）。",
        },
        {
          en: "Do unscalable cold DMs for your first 10 customers to learn their exact words.",
          zh: "前 10 个客户老老实实去私信聊，听清他们原话里的痛点。",
        },
      ],
      featuredQuote: {
        en: "Make your customers look great in public, and they will market your product for you.",
        zh: "让你的客户在公开场合看起来很专业，他们就会心甘情愿帮你推广产品。",
      },
      keyMetrics: [
        { label: { en: "Combined MRR", zh: "合计月收入" }, value: "$110k/mo" },
        { label: { en: "Growth Engine", zh: "增长引擎" }, value: "Embed Loop" },
        { label: { en: "Funding", zh: "融资金额" }, value: "$0 VC" },
      ],
    },
  },
  {
    username: "yongfook",
    name: "Jon Yongfook",
    avatarInitials: "JY",
    avatarGradient: "from-amber-400 to-yellow-600",
    location: "Singapore",
    tagline: {
      en: "Solo founder of Bannerbear ($55k MRR). Champion of 50% code / 50% marketing.",
      zh: "Bannerbear 单人创始人（$55k MRR），「50% 写代码 + 50% 做营销」法则提出者。",
    },
    bio: {
      en: "Designer-engineer who failed 7 products in a '12 startups' challenge before Bannerbear (automated image & video generation API) took off — proving calm, boring B2B APIs can generate $650k+ ARR solo.",
      zh: "设计出身的全栈开发者，在 12 个月挑战中连败 7 个项目后，靠自动生成营销图片/视频的 API 产品 Bannerbear 做到单人 $55k MRR。",
    },
    status: "building",
    theme: "paper",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 55000,
    mrrHistory: [
      { month: "Oct", mrr: 51000 },
      { month: "Nov", mrr: 52000 },
      { month: "Dec", mrr: 53000 },
      { month: "Jan", mrr: 53500 },
      { month: "Feb", mrr: 54200 },
      { month: "Mar", mrr: 55000 },
    ],
    xHandle: "yongfook",
    githubHandle: "yongfook",
    website: "https://bannerbear.com",
    githubStats: {
      contributionsLastYear: 890,
      publicRepos: 22,
      totalStars: 920,
      heatmap: generateHeatmap(606, 0.66),
    },
    techStack: ["Ruby on Rails", "PostgreSQL", "AWS", "Puppeteer", "Stripe"],
    products: [
      {
        id: "bannerbear",
        name: "Bannerbear",
        tagline: {
          en: "Auto-generate social media visuals, ecommerce banners & videos via API.",
          zh: "通过 API 自动批量生成社媒海报、电商横幅与短视频的 B2B SaaS。",
        },
        url: "https://bannerbear.com",
        icon: "🐻",
        accentColor: "#F59E0B",
        status: "active",
        mrr: 55000,
        users: "1,100+ B2B teams",
        launchedYear: 2020,
        techStack: ["Rails", "Postgres", "API"],
      },
      {
        id: "previewhunt",
        name: "PreviewHunt",
        tagline: {
          en: "Product Hunt launch previewer (built during 12-startups challenge).",
          zh: "早期挑战期间做的 PH 发布预览小工具。",
        },
        icon: "🎯",
        accentColor: "#94A3B8",
        status: "graveyard",
        mrr: 0,
        launchedYear: 2019,
        techStack: ["Rails"],
        lesson: {
          en: "Hobbyist one-off tools churn fast; B2B APIs embedded into workflows have 95%+ retention.",
          zh: "一次性小工具流失极快，而嵌入企业工作流的 API SaaS 留存极高。",
        },
      },
    ],
    milestones: [
      {
        year: "2020",
        title: {
          en: "Pivoted Bannerbear from a Canva clone to a developer/Zapier API — MRR jumped immediately.",
          zh: "把 Bannerbear 从「低配 Canva」转型为「自动化图片 API」，MRR 立刻起飞。",
        },
        metric: "$10k MRR",
      },
      {
        year: "2023",
        title: {
          en: "Hit $50k+ MRR with ultra-low churn by writing 200+ long-tail integration tutorials.",
          zh: "靠 200+ 篇高质量长尾集成教程（Zapier/Airtable/Rails），稳定突破 $50k MRR。",
        },
        metric: "$55k MRR",
      },
    ],
    story: {
      slug: "jon-yongfook-50-50-rule-bannerbear",
      category: "seo_growth",
      readTimeMinutes: 5,
      headline: {
        en: "The 50% Coding, 50% Marketing Week: How Bannerbear Reached $55k MRR",
        zh: "「一周写代码、一周做营销」：Bannerbear 如何靠 B2B API 做到 $55k MRR",
      },
      summary: {
        en: "Why alternating one full week of coding with one full week of SEO/marketing is the ultimate antidote to developer procrastination.",
        zh: "把开发和营销严格拆成交替的整周节奏，是治愈程序员「只爱写代码不爱推广」的最佳解药。",
      },
      howFirstDollar: {
        en: "After pivoting from a manual graphic editor to an API + Zapier integration, Jon posted a demo of auto-generating Open Graph images on Indie Hackers and signed his first $49/mo B2B customers.",
        zh: "从手工做图工具转型为 API + Zapier 集成后，他在社区发了一个自动生成 OG 图的演示，立刻签下首批 $49/月 的企业客户。",
      },
      growthPlaybook: [
        {
          en: "The 50/50 Rule: Week 1 is strictly shipping features; Week 2 is strictly writing tutorials, SEO guides, and talking to users.",
          zh: "50/50 法则：单周只写代码，双周一行代码不写、只写 SEO 教程和做用户访谈。",
        },
        {
          en: "Integration SEO: write tutorials for 'How to auto-generate images with Airtable / Zapier / Make / Next.js' to capture ready-to-buy users.",
          zh: "生态集成 SEO：疯狂写「如何用 Airtable/Zapier/Next.js 自动生图」教程，精准拦截有预算的开发者。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "If your B2C app struggles to charge $9/mo, ask: 'Could businesses pay $49/mo for an API version of this?'",
          zh: "如果 C 端收 $9/月 都很费劲，问自己：能不能做成 API 版向企业收 $49/月？",
        },
        {
          en: "Schedule marketing on your calendar like a sprint, or you will always default to refactoring code.",
          zh: "把营销像开发迭代一样排进日历，否则你永远会忍不住去重构代码。",
        },
        {
          en: "Low-churn 'boring' B2B infrastructure gives you the calmest indie hacker lifestyle.",
          zh: "低流失的「无聊」B2B 基础设施，能带来最从容的独立开发生活方式。",
        },
      ],
      featuredQuote: {
        en: "One week of coding, one week of marketing. Repeat for two years and your life changes.",
        zh: "一周写代码，一周做营销。坚持两年，你的人生就会彻底改变。",
      },
      keyMetrics: [
        { label: { en: "Monthly Revenue", zh: "月收入" }, value: "$55k/mo" },
        { label: { en: "Pricing Floor", zh: "起步定价" }, value: "$49/mo" },
        { label: { en: "Cadence", zh: "核心节奏" }, value: "50/50 Weeks" },
      ],
    },
  },
  {
    username: "johnrush",
    name: "John Rush",
    avatarInitials: "JR",
    avatarGradient: "from-cyan-600 to-sky-700",
    location: "Europe",
    tagline: {
      en: "Serial indie builder of 20+ SaaS tools & directories ($120k+/mo combined).",
      zh: "连续独立创业者，运营 20+ 款 SaaS 与导航站矩阵（合计月入 $120k+）。",
    },
    bio: {
      en: "Built a self-reinforcing ecosystem of developer tools, AI directories (There's An AI For That competitor / Unicorn Platform / MarsX / ListingBott), using directories to cross-promote his SaaS products with near-zero CAC.",
      zh: "打造了相互导流的独立开发生态矩阵（Unicorn Platform、MarsX、ListingBott、SEObot），用高权重目录站和程序化 SEO 零成本为旗下 SaaS 持续输血。",
    },
    status: "open_to_acquire",
    theme: "terminal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 120000,
    mrrHistory: [
      { month: "Oct", mrr: 95000 },
      { month: "Nov", mrr: 102000 },
      { month: "Dec", mrr: 108000 },
      { month: "Jan", mrr: 112000 },
      { month: "Feb", mrr: 116000 },
      { month: "Mar", mrr: 120000 },
    ],
    xHandle: "johnrushx",
    githubHandle: "johnrushx",
    website: "https://johnrush.me",
    githubStats: {
      contributionsLastYear: 1380,
      publicRepos: 31,
      totalStars: 2100,
      heatmap: generateHeatmap(707, 0.76),
    },
    techStack: ["Next.js", "Node.js", "PostgreSQL", "Cloudflare", "Stripe"],
    products: [
      {
        id: "unicornplatform",
        name: "Unicorn Platform",
        tagline: {
          en: "AI website builder tailored for startups & indie SaaS.",
          zh: "专为初创公司和独立 SaaS 打造的 AI 落地页建站工具（收购后翻倍增长）。",
        },
        url: "https://unicornplatform.com",
        icon: "🦄",
        accentColor: "#06B6D4",
        status: "active",
        mrr: 45000,
        users: "150k+ sites",
        launchedYear: 2022,
        techStack: ["React", "Node.js", "Stripe"],
      },
      {
        id: "seobot",
        name: "SEObot AI",
        tagline: {
          en: "Autonomous AI blog & programmatic SEO agent for busy founders.",
          zh: "面向独立开发者的全自动 AI 博客与 SEO 获客代理。",
        },
        url: "https://seobotai.com",
        icon: "🤖",
        accentColor: "#10B981",
        status: "active",
        mrr: 48000,
        users: "2,000+ founders",
        launchedYear: 2023,
        techStack: ["Next.js", "OpenAI", "SEO"],
      },
      {
        id: "listingbott",
        name: "ListingBott",
        tagline: {
          en: "Auto-submit your startup to 100+ directories for instant backlinks.",
          zh: "帮独立产品一键提交 100+ 导航站获取初始外链与曝光。",
        },
        url: "https://listingbott.com",
        icon: "🚀",
        accentColor: "#F97316",
        status: "active",
        mrr: 27000,
        launchedYear: 2023,
        techStack: ["Node.js", "Automation"],
      },
    ],
    milestones: [
      {
        year: "2022",
        title: {
          en: "Acquired Unicorn Platform for $800k and scaled it with his directory traffic network.",
          zh: "收购 Unicorn Platform，并用自己的导航站流量矩阵将其翻倍放大。",
        },
        metric: "Acquired & Scaled",
      },
      {
        year: "2024",
        title: {
          en: "SEObot AI + ListingBott + directories crossed $120k/mo combined.",
          zh: "SEObot AI、ListingBott 与工具矩阵合计月收入突破 $120k。",
        },
        metric: "$120k MRR",
      },
    ],
    story: {
      slug: "john-rush-directory-seo-flywheel",
      category: "seo_growth",
      readTimeMinutes: 4,
      headline: {
        en: "How John Rush Uses Directories & Cross-Promotion to Run a $120k/mo SaaS Studio",
        zh: "John Rush 如何用「导航站矩阵 + 交叉导流」撑起月入 $120k 的独立工作室",
      },
      summary: {
        en: "Instead of starting from zero traffic on every launch, build a shared SEO & directory ecosystem that lifts every new product automatically.",
        zh: "不要每个新产品都从零找流量——搭建一套能互相导流、互相给外链的产品与目录生态，新产品上线即自带流量。",
      },
      howFirstDollar: {
        en: "John built niche directories (DevHunt, AllGPTs, etc.) that ranked quickly on Google, then placed banners for his own SaaS tools at the top — converting organic traffic into paying subscribers from day one.",
        zh: "他先做了一批垂直目录站快速拿 Google 排名，再把顶部广告位全部留给自己的 SaaS 产品，第一天就有自然流量转化付费。",
      },
      growthPlaybook: [
        {
          en: "Own distribution before building the 5th SaaS: directories, newsletters, and free tools compound over years.",
          zh: "先攒分发资产：垂直目录站、Newsletter 和免费工具会随时间产生复利。",
        },
        {
          en: "Solve the exact pain your audience has right now (SEO, backlinks, landing pages).",
          zh: "瞄准独立开发者当下的硬痛点（SEO、外链、落地页）逐个击破。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "Building a curated directory or resource hub (just like indiehackers.cv!) is one of the fastest ways to earn high-DR backlinks and audience trust.",
          zh: "做一个垂直精选库/名录站（就像 indiehackers.cv），是新手获取高权重外链和精准受众最快的方式之一。",
        },
        {
          en: "Cross-link every product you build in your footer and profile.",
          zh: "把你做的所有产品在页脚和个人主页里互相导流，不要让流量白白流失。",
        },
        {
          en: "Buy or clone proven demand with a sharper niche angle rather than inventing a brand-new category.",
          zh: "切入已经被验证过有付费需求的赛道做细分，不要一上来就试图教育市场。",
        },
      ],
      featuredQuote: {
        en: "Distribution is not a one-time launch event. Build assets that send you users while you sleep.",
        zh: "分发不是一次性发帖事件，而是搭建在你睡觉时也能持续送来用户的资产。",
      },
      keyMetrics: [
        { label: { en: "Portfolio MRR", zh: "矩阵月收入" }, value: "$120k/mo" },
        { label: { en: "Products", zh: "运营产品数" }, value: "20+" },
        { label: { en: "Core Moat", zh: "核心护城河" }, value: "SEO Matrix" },
      ],
    },
  },
  {
    username: "markosaric",
    name: "Marko Saric",
    avatarInitials: "MS",
    avatarGradient: "from-indigo-500 to-purple-700",
    location: "Estonia / Europe",
    tagline: {
      en: "Co-founder of Plausible Analytics ($250k+ MRR). Open-source & privacy-first.",
      zh: "Plausible Analytics 联合创始人（$250k+ MRR），开源隐私统计标杆。",
    },
    bio: {
      en: "Proved that an open-source, bootstrapped, privacy-friendly alternative to Google Analytics can cross $3M+ ARR without spending a dollar on paid ads — purely through editorial content and community trust.",
      zh: "证明了一个完全开源、零融资、零广告投放的 Google Analytics 替代品，仅靠硬核内容营销和开源社区口碑就能做到年入 $3M+ ARR。",
    },
    status: "building",
    theme: "minimal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 255000,
    mrrHistory: [
      { month: "Oct", mrr: 225000 },
      { month: "Nov", mrr: 232000 },
      { month: "Dec", mrr: 238000 },
      { month: "Jan", mrr: 244000 },
      { month: "Feb", mrr: 250000 },
      { month: "Mar", mrr: 255000 },
    ],
    xHandle: "plausiblehq",
    githubHandle: "plausible",
    website: "https://plausible.io",
    githubStats: {
      contributionsLastYear: 1510,
      publicRepos: 16,
      totalStars: 21500,
      heatmap: generateHeatmap(808, 0.82),
    },
    techStack: ["Elixir", "Phoenix", "ClickHouse", "PostgreSQL", "Tailwind CSS"],
    products: [
      {
        id: "plausible",
        name: "Plausible Analytics",
        tagline: {
          en: "Simple, lightweight (<1KB), open-source & privacy-friendly web analytics.",
          zh: "轻量级（<1KB）、开源且注重隐私的网站流量统计 SaaS。",
        },
        url: "https://plausible.io",
        icon: "📈",
        accentColor: "#6366F1",
        status: "active",
        mrr: 255000,
        users: "14,000+ paying subscribers",
        launchedYear: 2019,
        techStack: ["Elixir", "ClickHouse", "Open Source"],
      },
    ],
    milestones: [
      {
        year: "2020",
        title: {
          en: "Hit $10k MRR after multiple #1 Hacker News posts criticizing bloated tracking scripts.",
          zh: "凭借多篇在 Hacker News 登顶的反臃肿追踪文章，突破 $10k MRR。",
        },
        metric: "$10k MRR",
      },
      {
        year: "2022",
        title: {
          en: "Crossed $1M ARR with 100% transparent public metrics & zero VC.",
          zh: "全公开数据运营，零融资突破 $1M ARR。",
        },
        metric: "$83k MRR",
      },
      {
        year: "2025",
        title: {
          en: "Scaled past $3M ARR with a tiny remote team and open-source community.",
          zh: "以极小远程团队和开源社区口碑突破 $3M ARR。",
        },
        metric: "$255k MRR",
      },
    ],
    story: {
      slug: "plausible-open-source-david-vs-goliath",
      category: "solo_millionaire",
      readTimeMinutes: 5,
      headline: {
        en: "David vs. Google: How Plausible Built a $3M+ ARR Open-Source SaaS",
        zh: "小蚂蚁挑战 Google：Plausible 如何把开源网站统计做到年入 $300 万美金",
      },
      summary: {
        en: "Taking on a free giant (Google Analytics) by offering simplicity, privacy, and open-source transparency.",
        zh: "敢于挑战免费巨头（Google Analytics），用「极简、隐私合规、开源透明」切下高价值付费群体。",
      },
      howFirstDollar: {
        en: "Started with $0 revenue for 12 months before Marko joined to focus on content marketing. A single opinionated blog post ('Why you should stop using Google Analytics') went viral on Hacker News and brought their first wave of $9/mo subscribers.",
        zh: "上线第一年几乎零收入，直到开始深耕观点鲜明的内容营销——一篇《为什么你该停用 Google Analytics》在 HN 爆火，带来首批 $9/月 付费订阅。",
      },
      growthPlaybook: [
        {
          en: "Position against a hated giant: 'Simple, privacy-friendly alternative to X' is instantly understood in 3 seconds.",
          zh: "对标巨头讲清楚定位：「比 X 更简单、更隐私的替代品」3 秒就能让用户听懂。",
        },
        {
          en: "Open-source builds trust; hosted cloud makes money: 95% of businesses happily pay $9–$69/mo to avoid self-hosting.",
          zh: "开源赚信任，云托管赚大钱：95% 的企业宁愿月付 $9–$69 也不想自己运维服务器。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "Don't fear 'free' incumbents — if the free tool is bloated or complex, people will gladly pay for a clean alternative.",
          zh: "不要怕免费巨头——只要免费工具足够臃肿难用，用户就愿意为清爽替代品付费。",
        },
        {
          en: "Strong, authentic opinions in your blog posts travel 10x farther than generic AI-written SEO filler.",
          zh: "有真实立场的硬核文章，传播力是千篇一律的 AI 水文的 10 倍。",
        },
        {
          en: "A technical founder + a marketing-minded co-founder can be a superpower if you hate marketing.",
          zh: "如果你实在不擅长营销，找一个懂内容增长的搭档往往能事半功倍。",
        },
      ],
      featuredQuote: {
        en: "Competing with a free product is easy when the free product treats your users like the product.",
        zh: "和免费产品竞争其实很容易——当那个免费产品把用户当商品卖的时候。",
      },
      keyMetrics: [
        { label: { en: "Monthly Revenue", zh: "月收入" }, value: "$255k/mo" },
        { label: { en: "GitHub Stars", zh: "开源 Star" }, value: "21.5k+" },
        { label: { en: "Ad Spend", zh: "广告花费" }, value: "$0" },
      ],
    },
  },
  {
    username: "ajlkn",
    name: "AJ (Carrd)",
    avatarInitials: "AJ",
    avatarGradient: "from-slate-700 to-zinc-900",
    location: "Nashville, USA",
    tagline: {
      en: "Built Carrd — simple one-page sites powering 5M+ sites, $100k+ MRR.",
      zh: "极简单页建站神器 Carrd 作者，驱动 500 万+ 网站，月入 $100k+。",
    },
    bio: {
      en: "Started by releasing free HTML5 templates (HTML5 UP) for years, building massive goodwill among developers. Then launched Carrd — a dead-simple $19/year one-page builder that scaled to millions of users with a tiny 2-person team.",
      zh: "先通过免费 HTML5 模板站（HTML5 UP）积累了多年口碑，随后推出一年仅 $19 的极简单页建站工具 Carrd，2 人团队服务数百万用户，做到年入百万美金。",
    },
    status: "building",
    theme: "minimal",
    isCurated: true,
    isClaimed: false,
    revenueSource: "public_reported",
    totalMrr: 105000,
    mrrHistory: [
      { month: "Oct", mrr: 96000 },
      { month: "Nov", mrr: 98000 },
      { month: "Dec", mrr: 100000 },
      { month: "Jan", mrr: 102000 },
      { month: "Feb", mrr: 103500 },
      { month: "Mar", mrr: 105000 },
    ],
    xHandle: "ajlkn",
    githubHandle: "ajlkn",
    website: "https://carrd.co",
    githubStats: {
      contributionsLastYear: 740,
      publicRepos: 14,
      totalStars: 3800,
      heatmap: generateHeatmap(909, 0.6),
    },
    techStack: ["Vanilla JS", "HTML5/CSS3", "Node.js", "AWS", "Stripe"],
    products: [
      {
        id: "carrd",
        name: "Carrd",
        tagline: {
          en: "Simple, free, fully responsive one-page sites for pretty much anything.",
          zh: "简单、免费、全响应式的单页网站与个人名片构建器。",
        },
        url: "https://carrd.co",
        icon: "🪪",
        accentColor: "#18181B",
        status: "active",
        mrr: 105000,
        users: "5M+ sites built",
        launchedYear: 2016,
        techStack: ["Vanilla JS", "AWS", "Stripe"],
      },
    ],
    milestones: [
      {
        year: "2016",
        title: {
          en: "Launched Carrd on Product Hunt — instant hit for its speed and $19/yr pricing.",
          zh: "Carrd 登陆 Product Hunt，以极致轻快和 $19/年 的超低定价瞬间引爆。",
        },
        metric: "#1 on PH",
      },
      {
        year: "2023+",
        title: {
          en: "Crossed 5 million sites created and $1M+ ARR with just 2 people.",
          zh: "仅凭 2 人团队累计创建超 500 万个网站，稳定突破 $1M+ ARR。",
        },
        metric: "$105k MRR",
      },
    ],
    story: {
      slug: "aj-carrd-19-dollar-year-million-arr",
      category: "solo_millionaire",
      readTimeMinutes: 4,
      headline: {
        en: "How a $19/Year One-Page Builder Quietly Crossed $1M+ ARR",
        zh: "一年只收 $19 的单页建站工具，如何悄悄做到年入百万美金",
      },
      summary: {
        en: "Radical simplicity, generous free tier with subtle branding, and an impulse-buy $19/year Pro plan created one of the internet's stickiest products.",
        zh: "极致克制的功能、大方好用的免费版 + 底部标识，再加上毫无决策门槛的 $19/年 Pro 套餐，造就了互联网粘性最强的单人产品之一。",
      },
      howFirstDollar: {
        en: "AJ already had thousands of fans from HTML5 UP. When he launched Carrd with a free tier and a $19/year Pro plan for custom domains, users upgraded immediately because the price was a no-brainer.",
        zh: "AJ 早年通过免费模板站攒了大量粉丝。Carrd 上线后免费版极好用，升级自定义域名只需 $19/年，用户几乎不用思考就直接刷卡。",
      },
      growthPlaybook: [
        {
          en: "Every free Carrd site carries a tiny 'Made with Carrd' badge — millions of organic referrals.",
          zh: "每个免费站点底部都带小巧的 Made with Carrd 徽章，带来数百万级自然裂变。",
        },
        {
          en: "Keep scope laser-focused: one-page sites only. Saying NO to feature bloat kept support manageable for 2 people.",
          zh: "死守边界：只做单页网站，拒绝复杂多页功能，让 2 个人也能轻松服务数百万用户。",
        },
      ],
      beginnerTakeaways: [
        {
          en: "Giving away genuinely useful free templates/tools builds a launchpad for your future paid SaaS.",
          zh: "持续输出真正好用的免费资源，是你未来发布付费 SaaS 最好的起跳板。",
        },
        {
          en: "Simplicity is a feature. Most users are overwhelmed by Notion/Webflow and just want something done in 5 minutes.",
          zh: "「简单」本身就是核心卖点，大多数用户被复杂工具劝退，只想要 5 分钟搞定的体验。",
        },
        {
          en: "A no-brainer annual price ($19–$49/yr) dramatically reduces churn compared to monthly billing for lightweight tools.",
          zh: "对轻工具来说，一个让人毫不犹豫的年付价格（$19–$49/年）能大幅降低流失率。",
        },
      ],
      featuredQuote: {
        en: "Do one small thing ridiculously well, make it fast, and price it so fairly people tell their friends.",
        zh: "把一件小事做到极致好用、极致快，定一个良心价，用户自然会帮你口口相传。",
      },
      keyMetrics: [
        { label: { en: "Est. MRR", zh: "预估月收入" }, value: "$105k/mo" },
        { label: { en: "Pro Plan", zh: "Pro 定价" }, value: "$19/year" },
        { label: { en: "Sites Built", zh: "已建站点" }, value: "5M+" },
      ],
    },
  },
];

export const CURATED_MAKERS: MakerProfile[] = [
  ...BASE_CURATED_MAKERS,
  ...MORE_CURATED_MAKERS,
  ...RESEARCHED_MAKERS_2026,
].sort((a, b) => b.totalMrr - a.totalMrr);

export function getCuratedMaker(username: string): MakerProfile | undefined {
  const normalized = username.toLowerCase();
  return CURATED_MAKERS.find((m) => m.username.toLowerCase() === normalized);
}

export function getAllStories() {
  return CURATED_MAKERS.filter((m) => Boolean(m.story)).map((m) => ({
    maker: m,
    story: m.story!,
  }));
}

export function getStoryBySlug(slug: string) {
  const found = CURATED_MAKERS.find((m) => m.story?.slug === slug);
  if (!found || !found.story) return undefined;
  return { maker: found, story: found.story };
}
