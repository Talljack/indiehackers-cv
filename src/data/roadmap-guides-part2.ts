import type { RoadmapGuide } from "@/data/roadmap-guides";

export const ROADMAP_GUIDES_PART_2: RoadmapGuide[] = [
  {
    slug: "cold-start-first-10-users",
    stageLevel: "Lv.4",
    stageBadge: { zh: "阶段 4 · 冷启动与前 10 个用户", en: "Stage 4 · First 10 Users" },
    taskIds: ["ln-1"],
    readTimeMin: 7,
    title: {
      zh: "手工拿下前 10 个种子用户（1v1 触达话术）+ 上线前 24 小时体检",
      en: "Win Your First 10 Users Manually + 24-Hour Pre-Launch Checklist",
    },
    subtitle: {
      zh: "别幻想发一条链接就一夜爆红。真正赚钱的产品，前 10 个付费客户 90% 都是创始人一对一聊出来的。",
      en: "Viral overnight launches are rare. 90% of profitable indie products win their first 10 customers via direct, 1-on-1 founder outreach.",
    },
    keyMetrics: [
      { label: { zh: "精准私信目标", en: "Warm Outreach" }, value: "20 Makers / Buyers" },
      { label: { zh: "回复转化目标", en: "Reply Rate" }, value: "≥ 20%" },
      { label: { zh: "索引提交时机", en: "GSC Sitemap" }, value: "Day 1" },
    ],
    whyBeginnersFail: {
      zh: "新手总把「上线」当成终点，在群里丢一条干巴巴的链接，没人理就觉得项目凉了。另一个高频失误是上线前不检查 OG 分享图、手机端布局和 Google Search Console，白白浪费了首发当天的转发流量和长达数周的索引期。",
      en: "Beginners drop a cold link in one group, get ignored, and quit. Others forget OG share cards, mobile layout checks, and Day-1 Google Search Console submission.",
    },
    sections: [
      {
        heading: { zh: "第一步：上线前 24 小时强制 5 项体检", en: "Step 1: 5-Point 24-Hour Pre-Launch Inspection" },
        body: {
          zh: "公开推广前花 20 分钟把这 5 项逐一确认：",
          en: "Spend 20 minutes verifying these 5 items before sharing publicly:",
        },
        bullets: [
          { zh: "① 分享卡片（OG Image）：把网址发到 X / 微信 / Discord，确认能带出清晰大图与标题，不是空白灰框", en: "1) OG Image: test your link in X/Discord/WeChat so it shows a crisp preview card" },
          { zh: "② 手机端 390px 实测：用自己手机点一遍首页、登录弹窗、核心功能与结账页，确认零溢出", en: "2) Mobile 390px QA: test Home, Login modal, core flow & Checkout on your real phone" },
          { zh: "③ 真实 Favicon：浏览器标签页显示你的品牌图标，不是默认的 Next.js / Vercel 图标", en: "3) Real Favicon: crisp brand icon in browser tabs, not default framework icon" },
          { zh: "④ 提交 Google Search Console：验证域名后立刻提交 `https://你的域名/sitemap.xml`", en: "4) Google Search Console: verify domain and submit `/sitemap.xml` on Day 1" },
          { zh: "⑤ 留好免登录试玩或清晰演示动图：让陌生访客 5 秒看懂价值，不要一进来就一堵登录墙", en: "5) Instant try/preview: let strangers see value in 5 seconds before hitting a login wall" },
        ],
      },
      {
        heading: { zh: "第二步：用「不推销」的方式拿下前 10 个种子用户", en: "Step 2: Win Your First 10 Users Without Sounding Salesy" },
        body: {
          zh: "回到你在 Lv.1 找到的那 15–20 条 Reddit / X / V2EX / 即刻 真实吐槽帖，挨个发真诚短消息：先认可对方的痛点，附 1 条 60 秒 Loom 演示或在线地址，提供免费 Pro 换 2 句真实反馈。",
          en: "Go back to the 15–20 real complaint threads from Lv.1. Reach out personally: acknowledge their exact pain, share a 60s demo, and offer free Pro in exchange for 2 lines of candid feedback.",
        },
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 秒被拉黑的群发私信", en: "❌ Instant-Block Spam DM" },
      badBody: {
        zh: "「你好！我做了一款革命性的 AI 效率平台 xxx.com，功能强大，欢迎注册并分享给你的朋友！」—— 毫无上下文、纯自嗨硬广。",
        en: "'Hi! Check out my revolutionary AI platform xxx.com and share it with your friends!' — Zero context, instant ignore.",
      },
      goodTitle: { zh: "✅ 30% 回复率的真诚触达", en: "✅ 30%-Reply Warm Outreach" },
      goodBody: {
        zh: "「看到你昨天在 r/SaaS 吐槽手动改 Stripe 发票格式太烦了。我上个月也踩了同一个坑，顺手做了个 10 秒生成的小工具（免登录可直接试）。如果你愿意给我提 2 条缺点，我直接送你永久免费 Pro。」",
        en: "'Saw your post in r/SaaS about wrestling with Stripe invoice PDFs. I hit the exact same wall and built a 10-sec tool (no signup needed to try). Happy to comp you Lifetime Pro for 2 lines of blunt feedback.'",
      },
    },
    templates: [
      {
        title: { zh: "中英文 1v1 种子用户触达模板（直接改括号词）", en: "Bilingual 1-on-1 Warm Outreach Template" },
        lang: "text",
        content: `【英文版 - Reddit / X DM】
Hey [Name] — saw your post about [exact pain point]. I ran into the exact same issue and built a lightweight tool to fix it: [URL] (you can try it in 10s without signing up). Would love to give you free Pro access if you're open to sharing 2 lines of honest feedback!

【中文版 - 即刻 / V2EX / 小红书私信】
你好！看到你刚发的关于「[具体痛点]」的帖子，我自己之前也一直被这个问题困扰，最近抽空做了个小工具：[链接]（不用注册也能直接体验）。如果你愿意帮忙拍砖提 2 条改进建议，我直接发你一个 Pro 永久兑换码～`,
      },
    ],
    passChecklist: [
      { zh: "OG 分享图、Favicon、390px 手机端全部检查通过", en: "OG card, favicon & 390px mobile verified" },
      { zh: "已在 Google Search Console 提交 `/sitemap.xml`", en: "Submitted `/sitemap.xml` to Google Search Console" },
      { zh: "已发出 20 条真诚 1v1 触达并完成至少 5 位种子用户访谈", en: "Sent 20 warm DMs and onboarded 5+ early testers" },
    ],
    relatedAction: { href: "/launch?tab=roast", label: { zh: "去跑 5 秒落地页转化诊断", en: "Run 5-Second Page Audit" } },
  },
  {
    slug: "launch-channels-ph-v2ex-xhs",
    stageLevel: "Lv.4",
    stageBadge: { zh: "阶段 4 · 6 大平台原生首发实战", en: "Stage 4 · Multi-Channel Launch" },
    taskIds: ["ln-4"],
    readTimeMin: 8,
    title: {
      zh: "海外 & 中文 6 大首发渠道实战：PH / Show HN / Reddit / V2EX / 即刻 / 小红书",
      en: "Native Launch Playbook: Product Hunt, Show HN, Reddit, V2EX, Jike & Xiaohongshu",
    },
    subtitle: {
      zh: "同一份稿子到处复制粘贴只会被全网删帖！掌握每个社区的潜规则、最佳发帖时间和可直接套用的高转化发帖模板。",
      en: "Copy-pasting one ad everywhere gets you banned. Master each community's native culture, timing, and proven post templates.",
    },
    keyMetrics: [
      { label: { zh: "基础外链导航站", en: "Directory Backlinks" }, value: "20–60 Sites" },
      { label: { zh: "PH 最佳上线日", en: "Best PH Days" }, value: "Tue–Thu 00:01 PT" },
      { label: { zh: "评论回复时效", en: "Reply SLA" }, value: "< 15 Mins" },
    ],
    whyBeginnersFail: {
      zh: "每个社区的「雷区」完全不同：在 Product Hunt 刷票会被直接清零；在 Hacker News 用“革命性 AI”标题会被秒踩；在 Reddit 用 0 积分新号甩链接会被 Shadowban；在小红书正文放外链或二维码会被立刻限流；在 V2EX 写软文不给福利会被嘲讽。",
      en: "Each platform has lethal traps: buying PH upvotes, using AI buzzwords on HN, posting links from 0-karma Reddit accounts, or putting URLs/QR codes in Xiaohongshu posts.",
    },
    sections: [
      {
        heading: { zh: "第一步：先提交 20+ 免费高 DR 导航站打底外链", en: "Step 1: Submit to 20+ Free High-DR Directories First" },
        body: {
          zh: "新域名权重（DR）为 0，Google 极难收录。先花 2 天用本站「60+ 发布导航」筛选出免费 + DoFollow 的 20 个目录逐一提交，把基础外链和域名信任度建立起来。",
          en: "New domains start at DR 0. Spend 2 days submitting to 20+ Free DoFollow directories in our 60+ list to establish baseline authority.",
        },
      },
      {
        heading: { zh: "第二步：6 大高转化渠道的「差异化打法」", en: "Step 2: Channel-Specific Native Playbooks" },
        body: {
          zh: "按「先中文小圈子修 Bug → 再海外大爆发」的节奏推进：",
          en: "Launch in waves: iterate fast in smaller communities first, then push globally:",
        },
        bullets: [
          { zh: "V2EX（/go/create 分享创造）：最有效打法 = 讲清痛点与技术栈 + 在线免登录地址 + 评论区抽送 10–20 个 Pro/App 兑换码", en: "V2EX (/go/create): explain pain + tech stack + live link + give away 10–20 Pro redeem codes in comments" },
          { zh: "小红书（消费级 iOS / 效率神器必做）：首图用 4:5 竖版打具体生活痛点，正文绝不放外链/二维码，评论区自然引导去 App Store 搜名字", en: "Xiaohongshu: 4:5 vertical pain-point cover, zero external URLs/QR codes, guide readers to search the App name" },
          { zh: "Product Hunt：选周二–周四美西 00:01 上线，备好 1270×760 宣传图 + 30 秒动图 + 真诚的 Maker 首评，前 4 小时紧盯回复", en: "Product Hunt: Tue–Thu 00:01 PT, 1270×760 visuals + 30s GIF + authentic Maker First Comment" },
          { zh: "Show HN：标题纯事实 `Show HN: Name – plain description`，零营销词，评论区坦诚写架构取舍与踩坑", en: "Show HN: factual title with zero buzzwords + candid technical comment on architecture trade-offs" },
        ],
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 被删帖/零互动的通稿写法", en: "❌ Ignored / Banned Generic Post" },
      badBody: {
        zh: "标题：「颠覆性 AI 效率神器上线啦！限时特惠扫码下载！」（小红书限流 + V2EX 被踩 + HN 直接秒沉）",
        en: "Title: 'Revolutionary AI-powered productivity game-changer! Scan QR for 50% off!' — Throttled or downvoted everywhere.",
      },
      goodTitle: { zh: "✅ 高转化原生社区写法（以 V2EX 为例）", en: "✅ High-Conversion Native Post (V2EX Example)" },
      goodBody: {
        zh: "标题：「做了 2 周的小工具上线了，帮独立开发者 1 键生成 6 平台首发文案与宣传图，送 20 个 Pro 码求拍砖」—— 真诚、具体、有直接价值与互动钩子。",
        en: "Title: 'Spent 2 weeks building a tiny tool that turns your product info into 6 native launch posts & posters — giving away 20 Pro codes for feedback.'",
      },
    },
    templates: [
      {
        title: { zh: "Product Hunt Maker 首评高转化模板（英文）", en: "Product Hunt Maker First Comment Template" },
        lang: "text",
        content: `Hey Product Hunt! 👋

I'm [Your Name], solo maker of [Product].

**Why I built it:**
Over the past year, every time I shipped a side project I wasted 8+ hours on [specific painful task]. Existing tools were either $49+/mo enterprise bloat or missing [key gap].

**What's inside v1.0:**
• [Feature 1 — concrete benefit]
• [Feature 2 — concrete benefit]
• [Feature 3 — concrete benefit]

**Pricing & PH Perk:**
Core features are free forever. For the PH community, use code PH30 for 30% off Lifetime today.

I'll be here all day answering every question — roast my landing page & pricing! 🙌`,
      },
    ],
    passChecklist: [
      { zh: "已在「60+ 发布导航」完成至少 20 个高权重目录提交", en: "Submitted to 20+ directories in the 60+ Launch Tracker" },
      { zh: "用「AI 6 平台首发文案」生成并改写了各平台原生帖", en: "Generated & tailored native posts for each platform" },
      { zh: "发布后 2 小时内回复了全部评论，并记录用户高频疑问", en: "Replied to all launch comments within 2h and logged top objections" },
    ],
    relatedAction: { href: "/launch", label: { zh: "去 60+ 发布导航 & AI 6 平台文案开干", en: "Open 60+ List & AI Launch Copy" } },
  },
  {
    slug: "seo-and-ios-aso-compounding",
    stageLevel: "Lv.5",
    stageBadge: { zh: "阶段 5 · SEO 与 iOS ASO 复利", en: "Stage 5 · SEO & ASO" },
    taskIds: ["gr-2"],
    readTimeMin: 7,
    title: {
      zh: "把脉冲流量做成 24 小时自然流量：Web SEO 矩阵 + iOS ASO 与 3.1.2 防拒审",
      en: "Compounding Organic Growth: Web SEO Matrix, iOS ASO & App Review Playbook",
    },
    subtitle: {
      zh: "首发热度 3 天就过，真正让你睡后收入持续增长的是 Google 长尾 SEO 和 App Store 自然搜索排名（ASO）。",
      en: "Launch spikes fade in 72 hours. Sustainable passive MRR comes from Google long-tail SEO and App Store Search Optimization (ASO).",
    },
    keyMetrics: [
      { label: { zh: "iOS 评分护城河", en: "Target Rating" }, value: "≥ 4.7★" },
      { label: { zh: "ASO 必做语言", en: "Core Locales" }, value: "EN / ZH / JA / KO" },
      { label: { zh: "SEO 起效周期", en: "SEO Compounding" }, value: "30–90 Days" },
    ],
    whyBeginnersFail: {
      zh: "Web 开发者只做了一个孤零零的首页，没有任何长尾着陆页或免费小工具页，Google 根本不知道该把什么搜索词排给你；iOS 开发者在用户刚打开 App 第 3 秒就弹评分框（直接收获 1 星差评），或者订阅页漏写自动续费条款和「恢复购买」按钮导致反复被 3.1.2 拒审。",
      en: "Web founders ship 1 homepage with zero long-tail pages; iOS founders pop review prompts on first launch (earning 1★ rants) or fail Apple 3.1.2 by omitting Restore Purchases and renewal copy.",
    },
    sections: [
      {
        heading: { zh: "Web SaaS 最稳的 3 类 SEO 获客页面", en: "The 3 Highest-ROI SEO Page Types for Web SaaS" },
        body: {
          zh: "别去卷大词（如 `AI tool`），专门做高购买意图的长尾页：",
          en: "Skip broad vanity terms and target high-intent long-tail pages:",
        },
        bullets: [
          { zh: "① 竞品替代页：`Best [大竞品] Alternative for [细分人群]`（搜这类词的人 100% 正在找替代品并准备付费）", en: "1) Alternative pages: 'Best [Competitor] Alternative for [Niche]'" },
          { zh: "② 免费小工具引流页：把你的核心能力切一个免费免登录小工具（如本站「落地页 5 秒转化诊断」），自然吸外链与长尾词", en: "2) Free mini-tool pages: slice 1 no-login utility (like our 5-Second Landing Page Audit) to attract backlinks" },
          { zh: "③ 深度实操教程/案例库：每篇带规范 H1/Meta/JSON-LD 并自动写入 `sitemap.xml`", en: "3) Deep guides & teardowns with clean H1/Meta/JSON-LD auto-listed in `sitemap.xml`" },
        ],
      },
      {
        heading: { zh: "iOS 独立开发：ASO 4 国本地化 + 爽点好评 + 防拒审清单", en: "iOS Indie Playbook: 4-Locale ASO, Review Timing & 3.1.2 Defense" },
        body: {
          zh: "App Store 70% 下载来自搜索框，做好这三件事转化率直接翻倍：",
          en: "70% of App Store downloads start in search — nail these 3 levers:",
        },
        bullets: [
          { zh: "① ASO 权重排序：标题（30 字）> 副标题（30 字）> 关键词栏（100 字，英文逗号分隔且不加空格、不重复标题里已有的词）；务必覆盖 EN / ZH / JA / KO（日韩客单价极高）", en: "1) ASO priority: Title (30) > Subtitle (30) > Keywords (100, no spaces after commas, no duplicates) across EN/ZH/JA/KO" },
          { zh: "② 爽点好评弹窗：只在用户刚刚完成一次成功体验（导出/打卡/学完一课）后触发 `SKStoreReviewController`，并把设置页反馈邮箱做显眼分流差评", en: "2) Trigger `SKStoreReviewController` strictly after a user win; divert unhappy users to support email" },
          { zh: "③ 提审 3.1.2 必查：付费墙必须明确写清订阅周期、价格、自动续费说明、显眼的「恢复购买」按钮，以及可点击的 Privacy / Terms 链接", en: "3) Pass Apple 3.1.2: visible duration, price, auto-renew copy, Restore Purchases button, and clickable Privacy/Terms" },
        ],
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 浪费用词的 iOS 标题与踩雷弹窗", en: "❌ Wasted ASO & Bad Review Timing" },
      badBody: {
        zh: "标题只写品牌名 `EchoApp`（完全没带核心功能词）；用户刚注册完 5 秒就弹评分；付费墙把「恢复购买」藏在角落。",
        en: "Brand-only title `EchoApp` with zero keywords; review prompt 5 seconds after launch; hidden Restore Purchases.",
      },
      goodTitle: { zh: "✅ 高自然流量 ASO + 4.8★ 护城河", en: "✅ High-Organic ASO & 4.8★ Moat" },
      goodBody: {
        zh: "标题 `EchoLearn: AI 英语影子跟读与口语练习`（精准命中 3 个核心搜词）；完成第 3 次跟读满分后轻弹系统评分；付费墙规范展示年付省 50% + 恢复购买。",
        en: "Title `EchoLearn: AI English Shadowing` (hits 3 exact search terms); review prompt after 3rd completed session; clean Apple-compliant paywall.",
      },
    },
    templates: [
      {
        title: { zh: "App Store 提审前 6 项防拒审自检清单", en: "6-Point App Review Anti-Rejection Checklist" },
        lang: "text",
        content: `[ ] 1. 付费墙有显眼可点击的「恢复购买 / Restore Purchases」按钮
[ ] 2. 订阅页写明订阅周期、精确价格、免费试用天数及到期自动续费说明
[ ] 3. 付费墙与设置页均有可打开的 Privacy Policy & Terms of Use 链接
[ ] 4. 若含账号系统，设置页必须提供「永久删除账号」功能（Guideline 5.1.1）
[ ] 5. 若含 UGC 或 AI 生成公开内容，必须提供「举报 / 屏蔽」入口
[ ] 6. 若需登录体验，在 App Review Notes 里提供可直接使用的测试账号`,
      },
    ],
    passChecklist: [
      { zh: "Web 已上线 ≥3 篇高意图长尾页/教程页（或 iOS 已完成 EN/ZH/JA/KO 本地化）", en: "3+ SEO pages live (or iOS 4-locale ASO metadata shipped)" },
      { zh: "iOS 好评弹窗仅在核心爽点触发，付费墙通过 3.1.2 全项自检", en: "Review prompt gated on user wins and paywall passes 3.1.2 checklist" },
    ],
    relatedAction: { href: "/launch", label: { zh: "去工具箱查看完整 iOS 实战与 SEO 工具", en: "Open iOS & SEO Toolkit" } },
  },
  {
    slug: "ai-api-cost-control-architecture",
    stageLevel: "Lv.5",
    stageBadge: { zh: "阶段 5 · AI 控本与高毛利架构", en: "Stage 5 · AI Cost Control" },
    taskIds: ["gr-3"],
    readTimeMin: 6,
    title: {
      zh: "AI 独立产品控本 5 铁律：如何把毛利率稳稳守在 80% 以上？",
      en: "5 Rules of AI API Cost Control: Keeping Indie SaaS Gross Margins > 80%",
    },
    subtitle: {
      zh: "很多 AI 套壳产品越火亏得越惨：免费用户疯狂刷 Token，重度 Pro 用户一个月吃掉 $50 API 账单。这套服务端架构让你从第一天就把成本锁死。",
      en: "Popular AI apps often lose money on power users and free-tier abuse. Lock down your unit economics from Day 1 with these 5 server-side rules.",
    },
    keyMetrics: [
      { label: { zh: "健康毛利率红线", en: "Target Gross Margin" }, value: "> 80%" },
      { label: { zh: "DeepSeek 单次成本", en: "DeepSeek Cost/Call" }, value: "< $0.001" },
      { label: { zh: "Pro 防刷软上限", en: "Pro Fair-Use Cap" }, value: "100 / day" },
    ],
    whyBeginnersFail: {
      zh: "新手最容易犯 3 个烧钱错：① 所有简单分类/润色/问答都直接调最贵的旗舰模型（价格贵 20–50 倍）；② 不设 `max_tokens` 和上下文截断，单次对话 Token 滚雪球；③ 号称「Pro 无限次」却不加服务端防刷软上限，被一个脚本用户一夜刷爆账单。",
      en: "Beginners route trivial tasks to 30x-more-expensive flagship models, omit `max_tokens` caps, and promise 'unlimited' without a server-side fair-use ceiling.",
    },
    sections: [
      {
        heading: { zh: "5 条可直接落地的 AI 控本铁律", en: "5 Concrete AI Cost-Control Rules" },
        body: {
          zh: "本站的独立开发 Agent 就是严格按这 5 条架构实现的：",
          en: "Our own Indie Hacker Agent is built directly on these 5 rules:",
        },
        bullets: [
          { zh: "① 零 API 搜索前置：全站关键词搜索用前端/数据库瞬间完成（$0 成本），只把需要综合推理的提问发给 LLM", en: "1) Zero-API search first: handle instant search locally/in DB ($0), call LLMs only for synthesis" },
          { zh: "② 模型分级路由：高频问答/文案用 `deepseek-chat` / `gemini-flash`（每次不到半分钱），复杂长文/代码才按需切贵模型", en: "2) Model tiering: use DeepSeek / Flash (<$0.001/call) for routine tasks" },
          { zh: "③ 严格领域护栏 + 不扣无效额度：拒绝无关闲聊防止被当成免费通用 ChatGPT 蹭接口", en: "3) Strict domain guardrail: refuse off-topic chitchat so nobody abuses you as a free ChatGPT proxy" },
          { zh: "④ 双层配额 + `max_tokens` 硬封顶：Free 每日固定次数（如 10 次/天），Pro 加合理防刷软上限（如 100 次/天），输出封顶 700–800 tokens", en: "4) Two-tier quotas + hard `max_tokens` ceiling (e.g. 700–800 tokens)" },
          { zh: "⑤ 结果缓存 & 定时批处理：全站共享的 AI 总结/每日精选由 Cron 跑 1 次入库供万人复用，绝不按访客实时重算", en: "5) Cache & batch: run shared AI curation once via Cron and serve cached DB rows to everyone" },
        ],
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 越火越亏的烧钱写法", en: "❌ Money-Losing AI Setup" },
      badBody: {
        zh: "免登录开放接口 + 全程调用顶级贵模型 + 不限输出长度 + 每次刷新页面重新调 AI 生成摘要 → 1000 个免费访客就能烧掉 $100。",
        en: "Unauthenticated endpoint + flagship model everywhere + no `max_tokens` + regenerate on every page view → 1k free visitors burn $100.",
      },
      goodTitle: { zh: "✅ 85%+ 毛利的独立开发写法", en: "✅ 85%+ Margin Indie Setup" },
      goodBody: {
        zh: "401 强制登录 + DeepSeek 路由 + `max_tokens: 800` + 每日配额（Free 10 次 / Pro 100 次软上限）+ 严格领域护栏 → 100 个活跃日活一天成本不到 ¥5。",
        en: "401 auth + DeepSeek routing + `max_tokens: 800` + daily quotas + domain guardrail → 100 active daily users cost <$0.70/day.",
      },
    },
    templates: [
      {
        title: { zh: "Next.js 服务端每日配额 + 401 控本骨架代码", en: "Next.js Server-Side Quota & 401 Guard Snippet" },
        lang: "typescript",
        content: `const FREE_DAILY_LIMIT = 10;
const PRO_SOFT_LIMIT = 100;
const usage = new Map<string, number>();

export async function guardQuota(userId: string, isPro: boolean) {
  const key = \`\${userId}:\${new Date().toISOString().slice(0, 10)}\`;
  const used = usage.get(key) || 0;
  const limit = isPro ? PRO_SOFT_LIMIT : FREE_DAILY_LIMIT;
  if (used >= limit) return { ok: false, remaining: 0 };
  usage.set(key, used + 1);
  return { ok: true, remaining: limit - used - 1 };
}`,
      },
    ],
    passChecklist: [
      { zh: "所有 AI 接口已强制 401 登录校验 + `max_tokens` 上限", en: "All AI endpoints enforce 401 auth + hard `max_tokens` limit" },
      { zh: "已按 Free / Pro 区分每日配额，并启用低成本主力模型", en: "Per-tier daily quotas active on a cost-efficient primary model" },
    ],
    relatedAction: { href: "/launch", label: { zh: "去工具箱查看完整 AI 控本与模型选型", en: "View AI Cost Control Panel" } },
  },
  {
    slug: "production-ops-monitoring-disputes",
    stageLevel: "Lv.6",
    stageBadge: { zh: "阶段 6 · 24/7 监控与防封风控", en: "Stage 6 · Ops & Risk" },
    taskIds: ["sc-1"],
    readTimeMin: 6,
    title: {
      zh: "零运维成本守住线上稳定：/api/health 探活、Sentry 告警与防 Stripe 拒付封号",
      en: "Solo Production Ops: /api/health Uptime, Sentry Alerts & Stripe Dispute Defense",
    },
    subtitle: {
      zh: "产品开始赚钱后，最怕两件事：网站半夜挂了 12 小时你毫不知情，或者 Stripe 拒付率飙升导致账号突然被冻结。",
      en: "Once revenue flows, two silent killers threaten solo founders: unnoticed overnight outages and Stripe freezes from dispute spikes.",
    },
    keyMetrics: [
      { label: { zh: "Stripe 拒付红线", en: "Stripe Dispute Limit" }, value: "< 0.75%" },
      { label: { zh: "免费探活间隔", en: "Free Uptime Ping" }, value: "Every 5 Mins" },
      { label: { zh: "基础监控月成本", en: "Starter Ops Cost" }, value: "$0/mo" },
    ],
    whyBeginnersFail: {
      zh: "很多人以为部署在 Vercel 就万事大吉，忽略了免费版 Vercel 不发宕机告警、也不记录用户浏览器里的 JS 白屏崩溃；更有人在 Stripe 收到争议提醒时置之不理，连续几笔争议直接触发风控冻结账户资金。",
      en: "Vercel Hobby doesn't send outage emails or capture browser crashes; meanwhile, ignoring a few Stripe disputes can freeze your entire payout balance.",
    },
    sections: [
      {
        heading: { zh: "30 分钟搭好全免费 3 层监控体系", en: "3-Layer Free Monitoring Stack in 30 Minutes" },
        body: {
          zh: "完全不需要花钱买昂贵 APM，独立开发者用这 3 个免费工具就够了：",
          en: "Skip expensive enterprise APMs — these 3 free tools cover 99% of solo SaaS needs:",
        },
        bullets: [
          { zh: "① 存活探活：给项目加一个 `/api/health` 接口（顺便查一下 Supabase 连通性），填进 UptimeRobot 免费版，每 5 分钟 ping 一次，挂了秒发邮件", en: "1) Uptime: expose `/api/health` (with DB ping) and monitor free every 5 min in UptimeRobot" },
          { zh: "② 流量与性能：直接用 Vercel Analytics + Speed Insights 看真实访客来源与加载速度", en: "2) Traffic & Speed: Vercel Analytics + Speed Insights" },
          { zh: "③ 崩溃捕获：用户量起来后接 Sentry 免费版（每月 5,000 条错误事件），用户浏览器白屏自动发堆栈告警", en: "3) Crash capture: Sentry free tier (5k events/mo) for frontend & API stack traces" },
        ],
      },
      {
        heading: { zh: "守住 Stripe 0.75% 拒付红线的 4 个动作", en: "4 Habits to Keep Stripe Disputes Below 0.75%" },
        body: {
          zh: "信用卡拒付（Chargeback）不仅每笔扣 $15 手续费，比例超过 0.75% 就会被 Stripe 列入高危监控：",
          en: "Chargebacks cost $15 each and push you into Stripe's monitoring program past 0.75%:",
        },
        bullets: [
          { zh: "① 在 Stripe Settings → Public details 把「账单商户名（Statement Descriptor）」写成你的产品域名（如 `INDIEHACKERS.CV`），别写看不懂的个人拼音或空壳公司名", en: "1) Set Statement Descriptor to your exact product domain so buyers recognize the charge" },
          { zh: "② 开启 Stripe Radar 3DS 验证拦截高风险盗刷卡", en: "2) Enable Stripe Radar 3DS rules against stolen cards" },
          { zh: "③ 提供一键自助 Billing Portal 取消订阅 + 爽快 7 天退款（退 $19 永远比吃一笔 $15 争议罚单划算）", en: "3) Offer 1-click Billing Portal cancellation & fast refunds (a refund always beats a $15 dispute)" },
          { zh: "④ 提前备好 1 个备用通道（如 Creem / Paddle），避免单点风控卡死现金流", en: "4) Keep a backup MoR rail (Creem/Paddle) ready so one freeze never halts revenue" },
        ],
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 裸奔运维", en: "❌ Flying Blind" },
      badBody: {
        zh: "没有 `/api/health`，没有告警邮箱，账单显示 `ZHANG SAN TECH`，退款藏得很深逼着用户直接找银行发起拒付。",
        en: "No `/api/health`, cryptic billing descriptor, and hidden cancellation that forces angry users to file chargebacks.",
      },
      goodTitle: { zh: "✅ 稳健自动告警", en: "✅ Calm Automated Ops" },
      goodBody: {
        zh: "UptimeRobot 每 5 分钟探活 `/api/health` + 清晰域名账单名 + 自助账单门户 + 7 天爽快退款，睡大觉也安心。",
        en: "UptimeRobot 5-min `/api/health` checks + domain descriptor + self-serve Billing Portal + fast refunds.",
      },
    },
    templates: [
      {
        title: { zh: "Next.js `/api/health` 标准探活接口模板", en: "Next.js `/api/health` Route Template" },
        lang: "typescript",
        content: `import { NextResponse } from "next/server";

export async function GET() {
  const started = Date.now();
  return NextResponse.json(
    { ok: true, latencyMs: Date.now() - started, ts: new Date().toISOString() },
    { status: 200, headers: { "Cache-Control": "no-store" } }
  );
}`,
      },
    ],
    passChecklist: [
      { zh: "已配置 UptimeRobot 监控 `https://你的域名/api/health`", en: "UptimeRobot monitoring `/api/health` with verified alert email" },
      { zh: "Stripe 账单商户名已设为你的产品域名并开启 Radar 风控", en: "Stripe statement descriptor matches domain & Radar 3DS enabled" },
    ],
    relatedAction: { href: "/launch", label: { zh: "去工具箱查看完整风控与运维指南", en: "Open Ops & Risk Playbook" } },
  },
  {
    slug: "build-in-public-to-exit",
    stageLevel: "Lv.6",
    stageBadge: { zh: "阶段 6 · 个人品牌、矩阵与退出变现", en: "Stage 6 · Brand, Portfolio & Exit" },
    taskIds: ["sc-4"],
    readTimeMin: 7,
    title: {
      zh: "从单产品到独立老手：Build in Public 飞轮、验真 CV 矩阵与 Micro-SaaS 高价出售",
      en: "From Solo App to Veteran: Build-in-Public Flywheel, Verified CV Portfolio & Micro-SaaS Exits",
    },
    subtitle: {
      zh: "把你的每一个小产品、真实 MRR 曲线和每周进展沉淀成可复利的个人资产；当项目跑稳，甚至可以按 2.5x–4x 年利润安全出售套现。",
      en: "Turn shipped products, verified MRR, and weekly digests into a compounding personal moat — or exit cleanly at 2.5x–4x annual profit.",
    },
    keyMetrics: [
      { label: { zh: "Micro-SaaS 常见估值", en: "Typical Exit Multiple" }, value: "2.5x–4x ARR" },
      { label: { zh: "周报复利节奏", en: "Digest Cadence" }, value: "Every Friday" },
      { label: { zh: "维护耗时目标", en: "Transferable Ops" }, value: "< 3h / week" },
    ],
    whyBeginnersFail: {
      zh: "很多人做完 3 个小项目，发完就沉底，没有把用户、信任和流量沉淀到同一个个人主页上——做第 4 个产品时依然从 0 冷启动；想卖掉成熟小项目时，又因为拿不出干净的收入验证和独立代码文档被买家狠狠压价。",
      en: "Makers ship 3 products in isolation and start from zero on product #4 — or try to sell a profitable side project without verified financials and clean handoff docs.",
    },
    sections: [
      {
        heading: { zh: "第一步：建立「Build in Public + Verified CV」个人信任飞轮", en: "Step 1: Build Your Build-in-Public + Verified CV Flywheel" },
        body: {
          zh: "独立开发者最值钱的长期资产不是某一个项目，而是「大家知道你真的能持续做出赚钱产品」的 Proof-of-Work 信誉：",
          en: "Your most durable asset isn't one app — it's a public Proof-of-Work track record:",
        },
        bullets: [
          { zh: "把所有上线产品汇总在 `indiehackers.cv/你的名字`，绑定只读 Stripe/GitHub 自动验真", en: "Unify all shipped apps on `indiehackers.cv/you` with read-only Stripe & GitHub verification" },
          { zh: "每周五在 X 和即刻发一条带真实产品截图与数据的进度复盘，持续吸引同行、种子用户和潜在买家", en: "Share a real-data progress update on X/Jike every Friday to attract users, peers & buyers" },
          { zh: "每突破整数里程碑（$1 / $500 / $1k MRR），立刻更新个人 CV 验真曲线并投稿案例库做二次曝光", en: "Turn every revenue milestone into a verified CV update & case study in our Stories library" },
        ],
      },
      {
        heading: { zh: "第二步：何时以及如何把 Micro-SaaS 卖出 2.5x–4x 好价钱", en: "Step 2: When & How to Exit a Micro-SaaS at 2.5x–4x" },
        body: {
          zh: "当一个小产品月入 $500–$5k 且你不想继续投入精力时，与其放任它慢慢过期，不如打包出售落袋为安：",
          en: "When a stable $500–$5k/mo product no longer excites you, sell it cleanly instead of letting it decay:",
        },
        bullets: [
          { zh: "准备 4 份尽调材料：12 个月只读 Stripe 收入曲线、自然流量占比（SEO/ASO 占比越高估值越高）、完整部署文档、每周运维耗时（<3h）", en: "Prepare 4 data-room assets: 12-mo verified MRR, organic traffic share, deploy docs, and weekly ops hours (<3h)" },
          { zh: "将带 Verified MRR 的 `indiehackers.cv` 个人页作为透明收入证明，挂到 Acquire.com / Flippa 或直接发给有意向的收购方", en: "Use your Verified MRR `indiehackers.cv` profile as transparent revenue proof on Acquire.com / Flippa or in direct buyer outreach" },
          { zh: "交割必走 Escrow.com 等第三方资金托管：买家打款入托管 → 转移域名/代码库/Stripe 账号 → 买家验收放款", en: "Always close via Escrow.com: buyer funds escrow → transfer domain/repo/billing → escrow releases funds" },
        ],
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 每次都从零开始", en: "❌ Restarting From Zero Every Time" },
      badBody: {
        zh: "产品散落在不同域名无人知晓、从不记录迭代过程、老项目荒废掉直接关服浪费域名和用户。",
        en: "Isolated domains, zero public progress, letting older profitable apps quietly die.",
      },
      goodTitle: { zh: "✅ 独立老手的复利飞轮", en: "✅ The Indie Veteran Flywheel" },
      goodBody: {
        zh: "所有产品沉淀在同一张 Verified CV 上互相导流，每周五固定发战报攒粉丝，成熟小项目随时可按 3x ARR 变现资助下一个更大方向。",
        en: "One Verified CV cross-promoting every app, weekly digests compounding followers, and clean 3x exits funding bigger bets.",
      },
    },
    templates: [
      {
        title: { zh: "Micro-SaaS 出售挂牌说明模板（高意图买家最看重的 5 行）", en: "High-Intent Micro-SaaS Listing Summary Template" },
        lang: "text",
        content: `• Product: [Name] — [1-line value prop]
• Verified Revenue: $[X]/mo MRR (Stripe read-only verified, [X]% net margin)
• Acquisition: [X]% organic Google SEO / App Store ASO, $0 paid ads
• Tech Stack & Ops: Next.js + Supabase + Vercel, ~2 hours/week maintenance
• Reason for Sale & Ask: Focusing on a new venture · Asking $[3x ARR] via Escrow.com`,
      },
    ],
    passChecklist: [
      { zh: "已认领并发布带真实产品与 GitHub/Stripe 数据的 `indiehackers.cv` 个人主页", en: "Published Verified CV on `indiehackers.cv/you`" },
      { zh: "连续 4 周发布周五 Build in Public 战报", en: "Shipped 4 consecutive Friday Build-in-Public digests" },
    ],
    relatedAction: { href: "/dashboard", label: { zh: "打开工作台：完善验真 CV 与产品矩阵", en: "Open Studio: Verified CV & Products" } },
  },
];
