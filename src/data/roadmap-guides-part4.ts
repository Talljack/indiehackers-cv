import type { RoadmapGuide } from "@/data/roadmap-guides";

export const ROADMAP_GUIDES_PART_4: RoadmapGuide[] = [
  {
    slug: "prelaunch-24h-seo-checklist",
    stageLevel: "Lv.4",
    stageBadge: { zh: "阶段 4 · 上线前 24h 体检", en: "Stage 4 · 24h Pre-Launch QA" },
    taskIds: ["ln-2"],
    readTimeMin: 5,
    title: {
      zh: "上线前 24 小时强制体检：OG 分享图、Favicon、390px 手机端与 Day-1 GSC 索引",
      en: "24-Hour Pre-Launch Audit: OG Cards, Favicon, Mobile QA & Day-1 Google Indexing",
    },
    subtitle: {
      zh: "首发当天链接会被转发到 X、微信、Discord 和导航站——如果分享卡片是一片灰白、手机端错位或 Google 根本没收录，一半流量直接白费。",
      en: "Your launch link gets shared across X, Discord, and directories. Broken OG previews or unsubmitted sitemaps waste half your launch traffic.",
    },
    keyMetrics: [
      { label: { zh: "OG 分享图尺寸", en: "OG Image Ratio" }, value: "1200 × 630" },
      { label: { zh: "首屏加载目标", en: "LCP Target" }, value: "< 2.0s" },
      { label: { zh: "Sitemap 提交日", en: "GSC Submit" }, value: "Launch Day 1" },
    ],
    whyBeginnersFail: {
      zh: "很多独立开发者上线 2 个月后才发现 Google 里 `site:yourdomain.com` 一条收录都没有，原因是没配 `robots.txt` / `sitemap.xml` 或压根没去 Google Search Console 验证域名。",
      en: "Many founders discover 2 months post-launch that `site:yourdomain.com` has 0 Google results because they never submitted their sitemap to GSC.",
    },
    sections: [
      {
        heading: { zh: "上线前 24 小时 6 项必过清单", en: "6-Point 24-Hour Pre-Launch Verification" },
        body: {
          zh: "按顺序花 15 分钟全部核对一遍：",
          en: "Run through all 6 in 15 minutes before posting anywhere:",
        },
        bullets: [
          { zh: "① 公开访问 `/sitemap.xml` 与 `/robots.txt` 确认均返回 `200` 且包含所有核心页面", en: "1) Verify `/sitemap.xml` and `/robots.txt` return `200` with all public routes" },
          { zh: "② 在 Google Search Console 用 DNS TXT 验证整个域名（Domain Property），提交 `sitemap.xml` 并手动请求索引首页", en: "2) Verify your Domain Property in GSC, submit `sitemap.xml`, and request homepage indexing" },
          { zh: "③ 把首页链接丢进 X / Discord / 微信转发测试，确认出现高清 1200×630 OG 图与准确文案", en: "3) Test your URL preview in X/Discord/WeChat to confirm crisp 1200×630 OG cards" },
          { zh: "④ 确认浏览器标签页显示品牌 Favicon，无默认框架图标", en: "4) Confirm custom brand Favicon in browser tabs" },
          { zh: "⑤ 真机手机打开测试：顶栏无溢出、按钮可点击、登录弹窗居中不裁切", en: "5) Test on a real phone: zero navbar overflow, centered modals, clean tap targets" },
          { zh: "⑥ 关闭所有测试日志与调试横幅，确认线上 `/api/health` 返回 `200 OK`", en: "6) Strip debug banners and verify `/api/health` returns `200 OK`" },
        ],
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 匆忙上线浪费首发流量", en: "❌ Rushed Launch" },
      badBody: {
        zh: "转发到 X 只有一条裸链接没有大图、点开默认 `Create Next App` 标题、两个月后才提交 GSC。",
        en: "Bare link preview on X, default `Create Next App` title, and GSC submitted 2 months late.",
      },
      goodTitle: { zh: "✅ 专业感拉满的首发体检", en: "✅ Polished Launch Readiness" },
      goodBody: {
        zh: "每条链接自带高转化 1200×630 海报、Day-1 提交 GSC 抢占索引先机、手机端和电脑端体验丝滑一致。",
        en: "Crisp 1200×630 OG previews, Day-1 GSC indexing, and smooth desktop + mobile UX.",
      },
    },
    templates: [
      {
        title: { zh: "一行终端命令完成上线前 SEO / 状态码自检", en: "One-Liner Pre-Launch SEO & Health Check" },
        lang: "bash",
        content: `for u in "" "/sitemap.xml" "/robots.txt" "/api/health" "/pricing"; do
  echo "$u -> $(curl -s -o /dev/null -w '%{http_code}' https://yourdomain.com$u)"
done`,
      },
    ],
    passChecklist: [
      { zh: "GSC 已验证域名并成功提交 `sitemap.xml`", en: "Domain verified in GSC and `sitemap.xml` submitted" },
      { zh: "OG 分享图、Favicon 与真机手机端全部验收通过", en: "OG preview, favicon & real-phone QA passed" },
    ],
    relatedAction: { href: "/launch", label: { zh: "去宣传图工坊一键生成 1200×630 OG 图", en: "Generate 1200×630 OG Card" } },
  },
  {
    slug: "high-dr-directory-backlinks",
    stageLevel: "Lv.4",
    stageBadge: { zh: "阶段 4 · 导航站外链打底", en: "Stage 4 · Directory Backlinks" },
    taskIds: ["ln-3"],
    readTimeMin: 6,
    title: {
      zh: "60+ 高 DR 导航站批量提交策略：把新域名从 DR 0 稳步拉到自然收录",
      en: "60+ High-DR Directory Submission Strategy: Going From DR 0 to Indexed",
    },
    subtitle: {
      zh: "新域名最难的不是写文章，而是 Google 压根不信任你。用 3 天提交 20–50 个高权重免费导航站，是独立开发者性价比最高的基础外链打法。",
      en: "New domains start with zero Google trust. Submitting to 20–50 curated high-DR directories is the highest-ROI baseline SEO move.",
    },
    keyMetrics: [
      { label: { zh: "首批免费目标", en: "First Wave Goal" }, value: "20+ Free Sites" },
      { label: { zh: "单日节奏", en: "Daily Batch" }, value: "7–10 Sites / 30m" },
      { label: { zh: "外链优先级", en: "Top Priority" }, value: "DoFollow + High DR" },
    ],
    whyBeginnersFail: {
      zh: "要么嫌填表麻烦一个都不交，导致域名半年权重还是 0；要么花大价钱买垃圾外链农场被 Google 降权。正确做法是只交真实的 SaaS / AI / 独立开发者垂直目录。",
      en: "Skipping directories leaves your domain stuck at DR 0; buying spam link farms gets you penalized. Submit only to real SaaS, AI & indie directories.",
    },
    sections: [
      {
        heading: { zh: "先备好 1 份「标准化提交素材包」，提交速度翻 3 倍", en: "Prepare 1 Standardized Asset Pack to Submit 3x Faster" },
        body: {
          zh: "把下面 6 项提前存到一个剪贴板/备忘录里，填每个导航站只需 90 秒：",
          en: "Keep these 6 assets in one note so every directory form takes 90 seconds:",
        },
        bullets: [
          { zh: "① 产品名 + 官网 URL（带干净 `https://`）", en: "1) Product name + clean canonical URL" },
          { zh: "② 60 字符超短 Tagline（PH / 导航站卡片标题用）", en: "2) 60-char crisp Tagline" },
          { zh: "③ 150–250 字详细描述（自然融入 2–3 个核心 SEO 关键词）", en: "3) 150–250 word description with 2–3 core SEO keywords" },
          { zh: "④ 512×512 透明底 Logo PNG + 1270×760 宣传大图 PNG", en: "4) 512×512 PNG logo + 1270×760 gallery PNG" },
          { zh: "⑤ 定价标签（Free / Freemium / Paid）与分类标签（3 个）", en: "5) Pricing model + 3 category tags" },
          { zh: "⑥ 创始人 X / GitHub 链接与联系邮箱", en: "6) Founder X/GitHub links & contact email" },
        ],
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 临时现写效率极低", en: "❌ Writing From Scratch Every Form" },
      badBody: {
        zh: "每打开一个目录现编简介、现截屏幕，交了 3 个就烦躁放弃；或者只投付费大站白白花钱。",
        en: "Rewriting bios and retaking screenshots on every site — burning out after 3 submissions.",
      },
      goodTitle: { zh: "✅ 素材包 + 60+ 清单流水线", en: "✅ Asset Pack + 60+ Tracker Pipeline" },
      goodBody: {
        zh: "打开本站「60+ 发布导航」筛出 Free + DoFollow，对照素材包每天 30 分钟刷 8 个并打卡，3 天拿到 20+ 真实高质量外链。",
        en: "Filter our 60+ list by Free + DoFollow, paste from your asset pack 8/day for 3 days, and lock in 20+ clean backlinks.",
      },
    },
    templates: [
      {
        title: { zh: "标准化导航站提交素材包模板（直接填空复制）", en: "Standardized Directory Submission Asset Pack" },
        lang: "text",
        content: `Name: [Product Name]
URL: https://yourdomain.com
Tagline (<=60 chars): [What it does + who it's for in 1 crisp line]
Pricing: Freemium (Free tier + $5/mo Pro / $39 Lifetime)
Categories: Developer Tools, SaaS, Productivity
Description:
[Product Name] helps [target user] solve [specific pain] in [timeframe] without [old frustration]. Built for solo founders & indie hackers — try the free tier instantly at https://yourdomain.com.`,
      },
    ],
    passChecklist: [
      { zh: "已备齐 6 项标准化导航站提交素材包", en: "Prepared all 6 standardized submission assets" },
      { zh: "已在「60+ 发布导航」完成至少 20 个高权重目录提交打卡", en: "Completed 20+ submissions in the 60+ Launch Tracker" },
    ],
    relatedAction: { href: "/launch", label: { zh: "打开 60+ 高 DR 导航站清单开始打卡", en: "Open 60+ Directory Tracker" } },
  },
  {
    slug: "web-seo-longtail-matrix",
    stageLevel: "Lv.5",
    stageBadge: { zh: "阶段 5 · Web 长尾 SEO 矩阵", en: "Stage 5 · Web SEO Matrix" },
    taskIds: ["gr-1"],
    readTimeMin: 7,
    title: {
      zh: "Web SaaS 长尾 SEO 获客矩阵：竞品替代页 + 免费小工具页 + 教程内容池",
      en: "Web SaaS Long-Tail SEO Engine: Alternative Pages, Free Mini-Tools & Guides",
    },
    subtitle: {
      zh: "想摆脱「不发帖就没流量」的焦虑，就要搭建 24 小时自动接单的 Google 搜索矩阵。这是独立开发者最高性价比的复利资产。",
      en: "Escape the 'no post, no traffic' treadmill by building a 24/7 Google search engine of high-intent pages.",
    },
    keyMetrics: [
      { label: { zh: "高意图页转化率", en: "Alternative Page CVR" }, value: "3x–5x Blog" },
      { label: { zh: "首批矩阵规模", en: "Starter Matrix" }, value: "5–10 Pages" },
      { label: { zh: "复盘周期", en: "GSC Review" }, value: "Weekly" },
    ],
    whyBeginnersFail: {
      zh: "写了一堆宽泛的科普博客（如《什么是人工智能》），不仅排不到前 10 页，就算来了流量也毫无购买意图。独立开发者做 SEO 必须只打「离刷卡最近」的长尾词。",
      en: "Writing broad blog posts ('What is AI?') never ranks and never converts. Indie SEO targets bottom-of-funnel keywords right next to the credit card.",
    },
    sections: [
      {
        heading: { zh: "独立开发 ROI 最高的 3 类 SEO 页面", en: "3 Highest-ROI SEO Page Templates" },
        body: {
          zh: "按转化率从高到低依次建设：",
          en: "Build them in this exact order of conversion ROI:",
        },
        bullets: [
          { zh: "① 竞品替代 / 对比页（`/alternatives/xxx`）：瞄准 `best [大竞品] alternative`、`[A] vs [B]`，放真实功能+价格对比表，转化率最高", en: "1) Competitor Alternative & Comparison pages (`X vs Y`) with honest pricing/feature tables" },
          { zh: "② 免登录免费小工具页（Free Mini-Tools）：把你的核心能力切出 1 个免费工具（如宣传图生成器、价格计算器），天然吸外链与长尾词", en: "2) No-login Free Mini-Tools (generators, calculators, checkers) that earn natural backlinks" },
          { zh: "③ 深度实操手册页（如本站 `/launch/guides/[slug]`）：每篇带独立 `<title>`、`<meta description>`、HowTo JSON-LD，自动写入 `sitemap.xml`", en: "3) Deep How-To handbook pages with unique metadata, HowTo JSON-LD, and automatic `sitemap.xml`" },
        ],
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 无效自嗨 SEO", en: "❌ Zero-Intent Blog SEO" },
      badBody: {
        zh: "用 AI 批量生成 100 篇 500 字水文，全站同一个 Title，没有内链也没有清晰 CTA → 被 Google 判定低质垃圾内容永不收录。",
        en: "100 thin AI-spun blog posts with duplicate titles and no CTAs — ignored as low-quality spam by Google.",
      },
      goodTitle: { zh: "✅ 精品长尾矩阵", en: "✅ High-Intent Long-Tail Matrix" },
      goodBody: {
        zh: "精选 10 个高购买意图长尾词，每页放真实对比表、可复制模板与直达体验 CTA，每周看 GSC 数据迭代点击率。",
        en: "10 surgical bottom-of-funnel pages with real comparison tables, copyable templates, and weekly GSC iteration.",
      },
    },
    templates: [
      {
        title: { zh: "高转化 SEO 页面 5 要素检查表（Markdown）", en: "5-Element High-Converting SEO Page Checklist" },
        lang: "markdown",
        content: `| 要素 | 合格标准 | 示例 |
|---|---|---|
| URL Slug | 简短英文短横线含核心词 | \`/launch/guides/global-payments-stripe-creem-iap\` |
| Title (<=60字) | 核心词前置 + 明确收益 | \`无海外公司怎么收美金：Creem vs Stripe 实战\` |
| H1 & 结构 | 全页唯一 H1 + 清晰 H2 + 对比表 | 避免空话，给真实数据与步骤 |
| JSON-LD | HowTo / Article / FAQ 结构化数据 | 提升富摘要展示机会 |
| 转化钩子 | 文末直达免费工具或注册入口 | 读者看完顺手试用产品 |`,
      },
    ],
    passChecklist: [
      { zh: "已上线至少 3–5 篇高意图替代页、免费小工具或深度教程页", en: "Shipped 3–5 high-intent alternative, mini-tool, or guide pages" },
      { zh: "所有新页面已自动纳入 `/sitemap.xml` 且拥有独立 Metadata", en: "All new pages auto-listed in `/sitemap.xml` with unique metadata" },
    ],
    relatedAction: { href: "/sitemap.xml", label: { zh: "查看本站自动生成的 Sitemap 结构", en: "Inspect Our Live Sitemap" } },
  },
  {
    slug: "friday-digest-newsletter-retention",
    stageLevel: "Lv.5",
    stageBadge: { zh: "阶段 5 · 公开周更与邮件留存", en: "Stage 5 · Retention Loop" },
    taskIds: ["gr-4"],
    readTimeMin: 5,
    title: {
      zh: "把一次性访客变成回头客：每周公开复盘 + 邮件留存飞轮",
      en: "Turn One-Time Visitors Into Repeat Fans: Weekly Build-in-Public & Email Loop",
    },
    subtitle: {
      zh: "95% 第一次点进你网站的访客不会当场付费。留住邮箱 + 每周五稳定输出真实进展，是你最低成本的二次转化引擎。",
      en: "95% of first-time visitors won't buy on Day 1. Email capture + consistent Friday progress digests convert them over time.",
    },
    keyMetrics: [
      { label: { zh: "推荐周报频率", en: "Ideal Cadence" }, value: "1x / Week (Fri)" },
      { label: { zh: "目标打开率", en: "Healthy Open Rate" }, value: "35%–50%" },
      { label: { zh: "邮件字数上限", en: "Crisp Length" }, value: "≤ 300 Words" },
    ],
    whyBeginnersFail: {
      zh: "网站上连一个邮箱订阅框都没有，访客看完关掉标签页就再也找不到你了；或者收集了 500 个邮箱后从来不发信，半年后突然群发一条促销广告被大量点举报。",
      en: "No email capture on the landing page, or letting 500 subscribers go cold for 6 months before blasting a sudden promo.",
    },
    sections: [
      {
        heading: { zh: "每周五 10 分钟「高互动 Build in Public 战报」公式", en: "The 10-Minute Friday Build-in-Public Formula" },
        body: {
          zh: "结合工作台同步好的 GitHub 提交与真实 MRR 数据，每周五花 10 分钟按固定 3 段发在 X / 即刻 + 邮件周报：",
          en: "Use your synced GitHub commits & verified MRR from Studio to post this 3-part format every Friday:",
        },
        bullets: [
          { zh: "① 本周上线了哪 1–2 个具体功能（带真实产品截图或 15 秒录屏）", en: "1) 1–2 concrete features shipped (with a real screenshot or 15s clip)" },
          { zh: "② 真实数字透明汇报（哪怕只是「本周新增 12 个注册、首笔 $9 入账」，真实比吹牛更有感染力）", en: "2) Honest numbers (even '+12 signups & first $9 sale' outperforms hype)" },
          { zh: "③ 1 条本周踩到的坑或下周计划 + 1 个轻量互动问题", en: "3) 1 honest lesson learned + next week's focus" },
        ],
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 没人看的官方公关周报", en: "❌ Boring Corporate Newsletter" },
      badBody: {
        zh: "「尊敬的用户，我们本周优化了底层系统性能，感谢您的支持。」—— 毫无信息量，打开一次就退订。",
        en: "'Dear user, we improved platform performance this week.' — Zero personality, instant unsubscribe.",
      },
      goodTitle: { zh: "✅ 有温度的创始人实战周报", en: "✅ Authentic Founder Digest" },
      goodBody: {
        zh: "「这周修掉了 iPhone 顶栏溢出，把早鸟终身版从 $79 调到 $39 后立刻出单了！附上本周 3 条最实用的独立开发案例拆解。」",
        en: "'Fixed mobile navbar overflow and dropped Early Bird Lifetime from $79 to $39 — first sales rolled in! Plus 3 fresh founder teardowns.'",
      },
    },
    templates: [
      {
        title: { zh: "每周公开复盘 X / 即刻 万能骨架", en: "Weekly Build-in-Public Post Skeleton" },
        lang: "text",
        content: `Week #[N] building [Product] in public 🚀

Shipped this week:
• [Concrete feature / fix #1]
• [Concrete feature / fix #2]

Numbers:
• Users: [X] (+[Y] this week)
• Revenue: $[MRR] MRR

1 honest lesson: [What surprised you or broke]

Next week's #1 focus: [Single top priority]
Live link: https://yourdomain.com`,
      },
    ],
    passChecklist: [
      { zh: "首页或页脚已挂好邮箱订阅框（Newsletter Capture）", en: "Newsletter capture box live on homepage or footer" },
      { zh: "已连续发布至少 4 周真实数据战报", en: "Published 4 consecutive weekly progress digests" },
    ],
    relatedAction: { href: "/dashboard", label: { zh: "打开工作台同步真实 MRR 与作品数据", en: "Open Studio to Sync Live Metrics" } },
  },
  {
    slug: "verified-cv-portfolio-moat",
    stageLevel: "Lv.6",
    stageBadge: { zh: "阶段 6 · 个人验真 CV 矩阵", en: "Stage 6 · Verified Portfolio" },
    taskIds: ["sc-2"],
    readTimeMin: 5,
    title: {
      zh: "用 Verified MRR CV 矩阵沉淀个人信任资产：让老产品给新产品持续导流",
      en: "Compound Founder Trust With a Verified MRR CV & Cross-Product Portfolio",
    },
    subtitle: {
      zh: "单个产品可能有生命周期，但你的「Proof-of-Work 个人履历」会越攒越值钱。把所有作品收口到同一张验真短链名片上。",
      en: "Individual apps come and go, but your verified Proof-of-Work track record compounds forever.",
    },
    keyMetrics: [
      { label: { zh: "个人统一入口", en: "Unified Bio Link" }, value: "indiehackers.cv/you" },
      { label: { zh: "收入验真方式", en: "Revenue Proof" }, value: "Read-Only API" },
      { label: { zh: "跨产品导流", en: "Cross-Promo" }, value: "Free Forever" },
    ],
    whyBeginnersFail: {
      zh: "每做一个新产品就换个新推特小号或孤立落地页，老用户根本不知道你还做了其他好工具，每次冷启动都像完全陌生的新人。",
      en: "Launching every app in isolation means existing fans never discover your next product — forcing a cold start every single time.",
    },
    sections: [
      {
        heading: { zh: "3 步搭建你的高信任「独立开发者 Bento CV」", en: "3 Steps to Build Your High-Trust Maker Bento CV" },
        body: {
          zh: "打开本站工作台 5 分钟即可完成：",
          en: "Takes 5 minutes inside Maker Studio:",
        },
        bullets: [
          { zh: "① 抢注你的专属短链（`indiehackers.cv/你的名字`），一键导入 GitHub 仓库与 App Store 已发版应用（自动拉真实图标）", en: "1) Claim `indiehackers.cv/you` and import your shipped GitHub repos & App Store apps" },
          { zh: "② 绑定只读 Stripe / Creem / RevenueCat Key，点亮 Verified MRR 绿标（$0 阶段自动展示「已发布作品集」视图，绝不尴尬）", en: "2) Connect read-only Stripe/Creem/RevenueCat for Verified MRR (or clean Shipped Portfolio view at $0)" },
          { zh: "③ 把短链统一挂到 X Bio、GitHub README（附动态 SVG 徽章）、V2EX 签名和每个 App 的「作者更多作品」里，形成内部导流闭环", en: "3) Link your CV in X bio, GitHub README SVG badge, and each app's 'More Apps by Maker' section" },
        ],
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 散落各处的孤岛项目", en: "❌ Disconnected Side Projects" },
      badBody: {
        zh: "做了 5 个 App 互相没有链接，简介里只有一句没头没尾的「Indie Dev」，合作方和买家无从验证实力。",
        en: "5 apps with zero cross-links and a generic 'Indie Dev' bio — impossible for partners or buyers to verify.",
      },
      goodTitle: { zh: "✅ 统一验真的作品矩阵", en: "✅ Unified Verified Portfolio" },
      goodBody: {
        zh: "一张 `indiehackers.cv/you` 集中展示全部已上线产品、真实 GitHub 活跃度与验真收入，老用户顺手试用你的新产品。",
        en: "One `indiehackers.cv/you` showcasing every shipped app, GitHub streak, and verified MRR — cross-pollinating every launch.",
      },
    },
    templates: [
      {
        title: { zh: "GitHub README 动态独立开发者徽章代码", en: "GitHub README Live Maker Badge Markdown" },
        lang: "markdown",
        content: `[![indiehackers.cv](https://indiehackers.cv/api/badge/yourname)](https://indiehackers.cv/yourname)`,
      },
    ],
    passChecklist: [
      { zh: "已发布带真实产品图标与 GitHub 数据的 `indiehackers.cv` 短链", en: "Published `indiehackers.cv/you` with real apps & GitHub stats" },
      { zh: "已将个人 CV 短链挂到至少 2 个主力社交主页或 README", en: "Linked your CV from at least 2 social profiles or GitHub README" },
    ],
    relatedAction: { href: "/dashboard", label: { zh: "打开工作台完善我的验真 CV", en: "Build My Verified CV" } },
  },
  {
    slug: "milestone-storytelling-growth",
    stageLevel: "Lv.6",
    stageBadge: { zh: "阶段 6 · 里程碑传播与渠道聚焦", en: "Stage 6 · Milestone Growth" },
    taskIds: ["sc-3"],
    readTimeMin: 6,
    title: {
      zh: "把每个收入里程碑变成二次爆发：真实故事复盘 + 砍掉低效渠道",
      en: "Turn Every Revenue Milestone Into a Viral Spike & Double Down on Top Channels",
    },
    subtitle: {
      zh: "「首笔 $1」「突破 $500 MRR」「第 1,000 位用户」是独立开发圈天然自带最高传播率的节点——学会用数据复盘换取免费二次曝光。",
      en: "First $1, $500 MRR, and 1,000 users are natural viral triggers. Turn honest data teardowns into free second-wave growth.",
    },
    keyMetrics: [
      { label: { zh: "高传播节点", en: "Viral Milestones" }, value: "$1 / $500 / $1k MRR" },
      { label: { zh: "渠道二八法则", en: "Channel 80/20" }, value: "Focus Top 1–2" },
      { label: { zh: "配图标准", en: "Visual Hook" }, value: "Milestone Card" },
    ],
    whyBeginnersFail: {
      zh: "赚到第一笔钱只敢偷偷开心，错过了最好的内容传播素材；或者同时维护 8 个社媒平台精疲力竭，却从没统计过真正带来付费客户的其实是哪 1 个渠道。",
      en: "Celebrating milestones silently wastes your best organic story — while spreading thin across 8 platforms burns you out without knowing which channel actually converts.",
    },
    sections: [
      {
        heading: { zh: "里程碑复盘 3 步放大法", en: "3-Step Milestone Amplification Loop" },
        body: {
          zh: "每到一个整数节点，按这个固定动作打一套组合拳：",
          en: "Hit a milestone? Run this exact 3-step loop:",
        },
        bullets: [
          { zh: "① 1 分钟亮证据：在工作台刷新你的 Verified MRR 曲线与 GitHub 动态徽章，截取真实数据截图作为配图", en: "1) Refresh your Verified MRR curve & live SVG badge in Studio and screenshot the real numbers" },
          { zh: "② 写一篇「干货复盘」而不是纯炫耀：拆解「花了多久、做对了哪 2 件事、踩了哪 1 个大坑、流量来源占比」，发到 X / 即刻 / V2EX / 小红书，并投稿收录到本站案例库", en: "2) Write a candid teardown (timeline, 2 wins, 1 mistake, traffic breakdown) and submit it to our Stories library" },
          { zh: "③ 月度渠道审计：看 Vercel Analytics / Stripe 来源，把 80% 推广精力全押在 ROI 最高的前 1–2 个渠道，果断砍掉零转化的无效渠道", en: "3) Monthly channel audit: put 80% of energy into your top 1–2 converting channels and cut the rest" },
        ],
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 纯凡尔赛零干货", en: "❌ Empty Humblebrag" },
      badBody: {
        zh: "「今天突破 $1,000 MRR 了，继续加油！」—— 除了朋友点个赞，陌生人毫无转发和点进产品的欲望。",
        en: "'Just hit $1,000 MRR, keep grinding!' — Zero takeaways, zero reason for strangers to share or click.",
      },
      goodTitle: { zh: "✅ 干货拆解型里程碑复盘", en: "✅ High-Share Teardown Post" },
      goodBody: {
        zh: "「从 $0 到 $1,000 MRR 用了 47 天，0 广告费：62% 客户来自 3 篇竞品对比页、28% 来自 V2EX 送码贴，踩过最大的坑是定价太低——完整复盘与数据如图。」",
        en: "'$0 to $1,000 MRR in 47 days with $0 ads: 62% from 3 comparison pages, 28% from community giveaways, biggest mistake was underpricing. Full breakdown below.'",
      },
    },
    templates: [
      {
        title: { zh: "高转发里程碑复盘结构模板", en: "High-Share Milestone Teardown Template" },
        lang: "text",
        content: `Hit [$X MRR / X Users] in [N] days with [Product] ($0 ad spend).

What actually worked:
1. [Top channel + % of customers]
2. [Key product/pricing change that doubled conversion]

Biggest mistake that wasted 2 weeks:
• [Honest mistake + what you'd do differently]

Full story & live product: https://indiehackers.cv/yourname`,
      },
    ],
    passChecklist: [
      { zh: "已发布至少 1 次带真实收入/用户数据的里程碑复盘帖", en: "Published at least 1 data-backed milestone teardown post" },
      { zh: "已完成月度流量复盘，明确砍掉低效渠道、聚焦前 2 名主渠道", en: "Completed monthly channel audit and focused on top 2 channels" },
    ],
    relatedAction: { href: "/launch?tab=copy", label: { zh: "去 6 平台文案工具起草里程碑复盘", en: "Draft Milestone Copy in Launch Kit" } },
  },
];
