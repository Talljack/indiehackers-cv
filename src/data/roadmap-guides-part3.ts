import type { RoadmapGuide } from "@/data/roadmap-guides";

export const ROADMAP_GUIDES_PART_3: RoadmapGuide[] = [
  {
    slug: "distribution-first-channel-lock",
    stageLevel: "Lv.1",
    stageBadge: { zh: "阶段 1 · 分发优先法则", en: "Stage 1 · Distribution-First" },
    taskIds: ["val-2"],
    readTimeMin: 6,
    title: {
      zh: "分发优先：写第一行代码前，锁定你的前 10 个付费用户具体在哪",
      en: "Distribution-First: Pinpoint Your First 10 Paying Users Before Coding",
    },
    subtitle: {
      zh: "AI 编程把开发门槛降到了几乎为零，真正决定你赚不赚钱的不是代码量，而是你写代码前有没有想清楚「用户从哪来」。",
      en: "AI coding made building easy — distribution is now the entire moat. Map your exact buyer channel before writing line 1.",
    },
    keyMetrics: [
      { label: { zh: "上线前锁定渠道", en: "Locked Channels" }, value: "1 Primary + 1 Backup" },
      { label: { zh: "目标帖子/词验证", en: "Signal Audit" }, value: "20 Recent Threads" },
      { label: { zh: "获客成本目标", en: "Early CAC" }, value: "$0 Organic" },
    ],
    whyBeginnersFail: {
      zh: "90% 技术出身的独立开发者都是「先写 2 个月代码，上线那天再发愁去哪找用户」。结果发完朋友圈、V2EX、Product Hunt 三天热度一过，流量归零，彻底失去迭代动力。",
      en: "90% of technical founders code for 2 months first, then wonder where users are on launch day. Three days after PH, traffic drops to zero.",
    },
    sections: [
      {
        heading: { zh: "第一步：从 4 类免费自然流量里挑 1 个主战场", en: "Step 1: Pick 1 Primary Organic Engine" },
        body: {
          zh: "独立开发者冷启动不要投付费广告，优先从这 4 类零预算渠道中选最贴合你产品形态的 1 个：",
          en: "Skip paid ads early — pick the 1 zero-budget channel that naturally matches your product:",
        },
        bullets: [
          { zh: "① 搜索意图型（工具/SaaS）：Google 长尾词（如 `convert X to Y`, `best [competitor] alternative`）", en: "1) Search Intent (Web tools): Google long-tail & competitor alternative keywords" },
          { zh: "② App Store 搜索型（iOS 细分刚需）：月搜量高但前 5 名界面陈旧或评分 <4.2★ 的 ASO 关键词", en: "2) App Store Search (iOS): active ASO terms with outdated or <4.2★ incumbents" },
          { zh: "③ 垂直社区型（B2B / 爱好者）：特定 Subreddit（如 r/TeslaModel3, r/freelance）、垂直 Discord/Slack 或 V2EX 节点", en: "3) Niche Communities: specific subreddits, Discord groups, or V2EX nodes" },
          { zh: "④ 视觉种草型（消费级 App）：小红书痛点图文 + X (Twitter) 对比动图/战报卡片", en: "4) Visual Discovery (Consumer): Xiaohongshu pain-point carousels & X demo clips" },
        ],
      },
      {
        heading: { zh: "第二步：做一次 15 分钟「渠道活水体检」", en: "Step 2: Run a 15-Minute Channel Liquidity Check" },
        body: {
          zh: "打开你选定的渠道，实际翻最近 7 天的 20 条内容/搜索结果：确认每天都有真实用户在求助、评论区有活跃互动、且社区版规允许真诚分享解决方案。",
          en: "Inspect the last 7 days (20 threads/results) to confirm active buyer demand and community rules that allow genuine maker sharing.",
        },
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 模糊的分发幻想", en: "❌ Vague Distribution Hope" },
      badBody: {
        zh: "「上线后发 Product Hunt、发小红书、做 SEO，好产品自带流量。」—— 没有具体关键词、没有具体板块，上线当天根本不知道发给谁。",
        en: "'I'll post on PH, do SEO, and go viral.' — No specific keywords, no specific subreddits, zero launch traction.",
      },
      goodTitle: { zh: "✅ 可执行的分发锁定表", en: "✅ Concrete Distribution Lock" },
      goodBody: {
        zh: "「锁定 r/EnglishLearning + 小红书『雅思口语跟读』词条 + App Store 关键词 `shadowing english`，已收藏 12 条高赞求助帖，MVP 一好立刻回帖送测。」",
        en: "'Locked r/EnglishLearning + App Store keyword `english shadowing` + 12 bookmarked help threads ready for Day-1 warm outreach.'",
      },
    },
    templates: [
      {
        title: { zh: "写代码前必填的「分发渠道锁定表」（Markdown）", en: "Pre-Code Distribution Lock Table (Markdown)" },
        lang: "markdown",
        content: `| 维度 | 你的具体填写内容 | 是否已验证 |
|---|---|---|
| 主获客渠道 | 例：App Store ASO + 小红书痛点图文 | ✅ |
| 3 个精准搜索词 | 例：影子跟读 / 英语口语练习 / 雅思跟读 | ✅ |
| 2 个目标垂直社区 | 例：r/EnglishLearning / 即刻英语圈 | ✅ |
| 前 10 位种子用户来源 | 例：最近 7 天在社区求助口语工具的 15 位发帖人 | ✅ |`,
      },
    ],
    passChecklist: [
      { zh: "已明确锁定 1 个主获客渠道 + 3 个具体长尾词/社区板块", en: "Locked 1 primary channel + 3 concrete keywords/communities" },
      { zh: "已收藏至少 10 条近 7 天的真实用户求助帖或竞品词条", en: "Bookmarked 10+ recent buyer threads or competitor SERPs" },
    ],
    relatedAction: { href: "/launch", label: { zh: "去工具箱查看 9 大出海/中文渠道详解", en: "View 9-Channel Playbook" } },
  },
  {
    slug: "48h-waitlist-presale-validation",
    stageLevel: "Lv.1",
    stageBadge: { zh: "阶段 1 · 48 小时低成本验证", en: "Stage 1 · 48h Validation" },
    taskIds: ["val-4"],
    readTimeMin: 6,
    title: {
      zh: "用真实行为验证需求：48 小时预约页与早鸟预售实操",
      en: "Validate With Behavioral Commitment: 48-Hour Waitlist & Pre-Sale",
    },
    subtitle: {
      zh: "别写 3 个月代码再看市场反应。用 48 小时做出一个能收邮箱或收早鸟定金的单页，用真金白银决定要不要继续干。",
      en: "Don't code for 3 months in the dark. Ship a 48-hour waitlist or pre-sale page and let real actions decide if it's worth building.",
    },
    keyMetrics: [
      { label: { zh: "搭建耗时", en: "Build Time" }, value: "≤ 48 Hours" },
      { label: { zh: "合格留资率", en: "Target Conversion" }, value: "≥ 8%" },
      { label: { zh: "开工绿灯信号", en: "Greenlight Signal" }, value: "20 Emails / 3 Pre-Orders" },
    ],
    whyBeginnersFail: {
      zh: "把「朋友夸奖」和「小红书点赞」当成了需求验证。点赞零成本，真正能预测付费的只有两件事：愿意留下常用邮箱等上线通知，或者愿意直接掏 $9–$29 锁早鸟名额。",
      en: "Mistaking likes and polite compliments for demand. Only email signups or early-bird pre-orders prove real willingness to pay.",
    },
    sections: [
      {
        heading: { zh: "48 小时验证页必备的 4 个区块（多一个都多余）", en: "The Only 4 Blocks Your 48-Hour Validation Page Needs" },
        body: {
          zh: "用 Next.js 或 Carrd 一晚上就能拼完，直接上生产域名：",
          en: "Build it in one evening and deploy live immediately:",
        },
        bullets: [
          { zh: "① 直击痛点的一句话大标题（直接借用你在差评里挖到的用户原话）", en: "1) Pain-point headline using exact words from user reviews" },
          { zh: "② 1 张清晰的产品原型图 / 30 秒交互 GIF（用真实录屏或 Figma 快速出图）", en: "2) 1 crisp product mockup or 30s GIF preview" },
          { zh: "③ 3 条核心卖点 + 透明的早鸟价格锚点（如「正式版 $29，前 20 名早鸟 $9 买断」）", en: "3) 3 concrete benefits + transparent early-bird pricing" },
          { zh: "④ 邮箱预约输入框（或直接挂一条 Stripe Payment Link 收早鸟预售，不开发完自动全额退）", en: "4) Email capture box or a live Stripe Payment Link for early-bird pre-orders" },
        ],
      },
      {
        heading: { zh: "看数据做决策：继续干还是立刻换方向？", en: "Read the Numbers: Build or Pivot?" },
        body: {
          zh: "把页面发到你选定的 2 个垂直社区带来 150–300 个精准访客后，直接看转化率：留资率 > 8% 或有人直接预付 → 立刻开干 14 天 MVP；如果 300 个精准访客只有 2 个人留邮箱 → 立刻改定位或换题，你刚省下了整整 3 个月生命！",
          en: "Send 150–300 targeted visitors from 2 communities. >8% signup or any pre-sale = greenlight 14-day MVP. <1% conversion = pivot now and save 3 months.",
        },
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 先闷头写完再验证", en: "❌ Build First, Pray Later" },
      badBody: {
        zh: "花 60 天写了登录、后台、暗色主题、支付、国际化，上线后发了 3 个社区总共只有 1 个注册，沉没成本太高不舍得放弃。",
        en: "60 days coding auth, admin panels, and i18n — launches to 1 signup and massive sunk-cost regret.",
      },
      goodTitle: { zh: "✅ 48 小时先测转化", en: "✅ 48-Hour Smoke Test First" },
      goodBody: {
        zh: "周六做出单页 + 3 张高保真界面图，周日发到目标社区，拿到 34 个精准邮箱和 4 笔 $19 早鸟预售 → 周一信心满满开写 MVP。",
        en: "Saturday: 1-page site + mockups. Sunday: 34 targeted emails + 4 pre-orders at $19. Monday: start coding with certainty.",
      },
    },
    templates: [
      {
        title: { zh: "验证页数据决策对照表（Markdown）", en: "48h Validation Decision Matrix (Markdown)" },
        lang: "markdown",
        content: `| 精准访客数 | 预约邮箱 / 预售数 | 转化率 | 下一步动作 |
|---|---|---|---|
| 200+ | < 5 邮箱、0 预售 | < 2.5% | ❌ 痛点不够痛，立刻换切口或换题 |
| 200+ | 15–30 邮箱 | 8%–15% | ⚠️ 邮件回访 5 人确认付费意愿后再开工 |
| 200+ | 3+ 笔真实早鸟预售 | 强付费信号 | ✅ 立刻启动 14 天 MVP 开发 |`,
      },
    ],
    passChecklist: [
      { zh: "48 小时内上线了带清晰定价与留资/预售入口的验证页", en: "48-hour validation page live with clear CTA" },
      { zh: "导入了至少 150+ 精准社区访客并记录真实转化率", en: "Drove 150+ targeted visitors and logged conversion rate" },
    ],
    relatedAction: { href: "/launch?tab=roast", label: { zh: "上线后立刻跑一次 5 秒落地页体检", en: "Run a 5-Second Page Roast" } },
  },
  {
    slug: "indie-ui-design-craft",
    stageLevel: "Lv.2",
    stageBadge: { zh: "阶段 2 · 商业级 UI 审美", en: "Stage 2 · UI Craft" },
    taskIds: ["bld-2"],
    readTimeMin: 6,
    title: {
      zh: "程序员也能做出高质感商业 UI：shadcn/ui、图标优先与 390px 移动端适配",
      en: "Ship Funded-Looking UI Solo: shadcn/ui, Icon-First Controls & 390px Mobile",
    },
    subtitle: {
      zh: "用户愿不愿意掏出信用卡，70% 取决于打开你网站前 3 秒的视觉信任感。不需要学 Figma，守住这 5 条工程化 UI 规范就行。",
      en: "70% of buyer trust forms in the first 3 seconds. No Figma degree needed — enforce these 5 engineering UI rules.",
    },
    keyMetrics: [
      { label: { zh: "主强调色上限", en: "Brand Accent Cap" }, value: "1 Color" },
      { label: { zh: "顶栏导航上限", en: "Top Nav Links" }, value: "≤ 4 Items" },
      { label: { zh: "手机端必测宽度", en: "Mobile Viewport" }, value: "390px Zero Overflow" },
    ],
    whyBeginnersFail: {
      zh: "常见的「一看就是练手项目」特征：顶部塞 8 个导航项导致手机端挤出屏幕、到处堆砌「点击这里查看详情」文字按钮、浅色模式下弹窗还是黑底白字或浅灰字看不清、以及卡片间距忽大忽小。",
      en: "Classic amateur tells: 8 navbar links overflowing mobile screens, stacked verbose text buttons, broken light/dark modal contrast, and inconsistent spacing.",
    },
    sections: [
      {
        heading: { zh: "5 条可直接写进项目规范的 UI 铁律", en: "5 UI Guardrails to Put in Your Repo Rules" },
        body: {
          zh: "把这 5 条直接写进你的 `AGENTS.md`，每次让 AI 改页面都自动遵守：",
          en: "Drop these 5 rules into `AGENTS.md` so every UI change stays cohesive:",
        },
        bullets: [
          { zh: "① 组件底座统一：Web 一律基于 Tailwind + shadcn/ui + Lucide Icons；iOS 一律用原生 SwiftUI + SF Symbols", en: "1) Stick to Tailwind + shadcn/ui + Lucide (Web) or SwiftUI + SF Symbols (iOS)" },
          { zh: "② 图标优先按钮（Icon-First）：关闭、复制、搜索、切换、返回、删除等无歧义操作一律用干净的图标按钮 + `aria-label`，告别满屏文字按钮", en: "2) Icon-first buttons with `aria-label` for unambiguous actions (close, copy, search, toggle, delete)" },
          { zh: "③ 手机端顶栏零溢出：`< 640px` 顶栏只保留 Logo + 搜索/登录/菜单 3 个紧凑图标，其余放进抽屉菜单，并在 `body` 加 `overflow-x-hidden`", en: "3) Mobile navbar zero-overflow: Logo + 3 compact icon triggers on `<640px`, rest in drawer, plus `overflow-x-hidden`" },
          { zh: "④ 亮暗双色强制对称：所有模态框、输入框、标签都同时写 `bg-white dark:bg-[#0B0B0F]` 与清晰文字色", en: "4) Light/dark parity on every modal, input, and badge" },
          { zh: "⑤ 登录用全局居中弹窗，不要把登录表单塞在页面中间打断阅读", en: "5) Use a clean centered login modal instead of inline auth walls" },
        ],
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 练手味 UI", en: "❌ Amateur UI" },
      badBody: {
        zh: "顶栏 7 个链接 + 5 个文字按钮，手机打开直接截断；页面同时用紫色、绿色、蓝色、橙色 4 种按钮抢焦点。",
        en: "7 nav links + 5 text buttons clipped on iPhone; 4 competing bright button colors fighting for attention.",
      },
      goodTitle: { zh: "✅ 商业级极简 UI", en: "✅ Commercial-Grade UI" },
      goodBody: {
        zh: "顶栏 4 项清晰聚焦，手机端自动收起为 3 图标 + 抽屉；全站 1 个翡翠绿主色聚焦唯一核心 CTA，亮暗双色皆通透。",
        en: "4 focused nav links, clean mobile drawer, 1 emerald accent guiding the single primary CTA in both light and dark modes.",
      },
    },
    templates: [
      {
        title: { zh: "可直接放进 `AGENTS.md` 的 UI 审美硬规范", en: "Copyable UI Rules for `AGENTS.md`" },
        lang: "markdown",
        content: `## UI & Responsive Guardrails
- **Icon-First Buttons**: Use clean icon-only buttons with descriptive \`aria-label\` for close, copy, search, toggle, delete, and back.
- **Mobile 390px Zero Overflow**: Top navbar keeps <= 4 links on desktop and compact icon triggers + drawer on mobile; \`body\` uses \`overflow-x-hidden\`.
- **Light/Dark Parity**: Every modal, card, and input must define explicit light & dark backgrounds and high-contrast text.`,
      },
    ],
    passChecklist: [
      { zh: "390px 手机端实测首页、工具页、定价页均无横向滚动条", en: "Zero horizontal scroll at 390px across Home, App, and Pricing" },
      { zh: "浅色与深色模式下所有按钮、输入框、弹窗文字清晰可读", en: "All buttons, inputs, and modals pass contrast in both light & dark modes" },
    ],
    relatedAction: { href: "/launch", label: { zh: "去工具箱查看推荐 UI 组件与设计资源", en: "Browse UI & Design Toolkit" } },
  },
  {
    slug: "agent-skills-workflow",
    stageLevel: "Lv.2",
    stageBadge: { zh: "阶段 2 · Agent Skills 提速", en: "Stage 2 · Agent Skills" },
    taskIds: ["bld-3"],
    readTimeMin: 6,
    title: {
      zh: "给 Cursor / Claude Code 配齐好用 Skills：把踩坑经验沉淀为永久复利",
      en: "Supercharge Cursor & Claude Code With Reusable Agent Skills",
    },
    subtitle: {
      zh: "同样用 AI 写代码，为什么有人一天上线一个成熟 SaaS，有人改三天还全是 Bug？核心差距在于有没有沉淀可复用的 Skills。",
      en: "Why do some solo devs ship polished SaaS apps in a weekend with AI while others fight regressions? Reusable Agent Skills.",
    },
    keyMetrics: [
      { label: { zh: "核心推荐 Skills", en: "Core Skills" }, value: "4–6 Focused" },
      { label: { zh: "迭代速度提升", en: "Velocity Gain" }, value: "3x–5x" },
      { label: { zh: "踩坑复用率", en: "Mistake Prevention" }, value: "Permanent" },
    ],
    whyBeginnersFail: {
      zh: "每次开新项目都要重新跟 AI 强调「别改坏暗色模式」「别忘了 401 鉴权」「别提交 .env」「怎么部署 Vercel」——既浪费 Token，又总会在关键时刻漏掉某条导致线上出事故。",
      en: "Repeating the same instructions in every chat wastes tokens and guarantees you'll forget critical security or deploy rules under pressure.",
    },
    sections: [
      {
        heading: { zh: "独立开发者最值得装的 5 类高杠杆 Skills", en: "5 Highest-Leverage Skills for Indie Hackers" },
        body: {
          zh: "不用贪多，配齐这 5 类就能覆盖从设计、开发、排错到上线增长的全流程：",
          en: "You don't need 100 skills — these 5 cover design, coding, debugging, SEO, and release:",
        },
        bullets: [
          { zh: "① 前端设计 Skill（如 `ui-ux-pro-max` / `frontend-design`）：保证配色、排版、响应式和组件质感在线", en: "1) Frontend Design Skill: enforces typography, spacing, responsive & visual polish" },
          { zh: "② 系统化排错 Skill（`systematic-debugging`）：强制先查根因与日志再动手修，杜绝盲目猜代码越改越乱", en: "2) Systematic Debugging Skill: root-cause investigation before editing code" },
          { zh: "③ 完成前验证 Skill（`verification-before-completion`）：强制先跑 `npm run build` 和线上状态校验再宣称完成", en: "3) Verification Skill: requires build + live checks before claiming done" },
          { zh: "④ SEO 审计 Skill（`seo-audit`）：自动查 Meta、OG 图、Sitemap、JSON-LD 和内链结构", en: "4) SEO Audit Skill: checks metadata, OG cards, sitemap, and structured data" },
          { zh: "⑤ 独立开发增长手册 Skill（Web SaaS / iOS Growth Playbook）：把你自己的 Stripe/StoreKit/冷启动经验沉淀成标准 SOP", en: "5) Personal Growth Playbook Skill: codifies your own Stripe, StoreKit & launch lessons" },
        ],
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 每次临场手写长 Prompt", en: "❌ Ad-Hoc Prompts Every Time" },
      badBody: {
        zh: "每次开新对话靠临场发挥，AI 风格忽变、经常漏掉鉴权和手机端适配，修完一个 Bug 引入两个新 Bug。",
        en: "Inconsistent style, missing auth checks, broken mobile layouts, and recurring bugs on every new project.",
      },
      goodTitle: { zh: "✅ Skills + AGENTS.md 复利体系", en: "✅ Compounding Skills System" },
      goodBody: {
        zh: "每解决一个复杂线上问题，花 2 分钟提炼 3 行规则写进自己的 `SKILL.md`，以后所有新项目天然自带老手级架构和防坑护栏。",
        en: "Every solved production issue becomes a 3-line rule in `SKILL.md` — every future app starts at senior level.",
      },
    },
    templates: [
      {
        title: { zh: "最小可用自定义 `SKILL.md` 模板", en: "Minimal Custom `SKILL.md` Template" },
        lang: "markdown",
        content: `---
name: my-indie-release-checklist
description: Run before deploying any Web SaaS or iOS update to production.
---
1. Verify all AI / write API routes return HTTP 401 when unauthenticated.
2. Run \`npm run build\` and confirm zero TypeScript / ESLint errors.
3. Check 390px mobile viewport and both light/dark themes.
4. After deploy, curl \`/api/health\` (200) and key protected endpoints (401).`,
      },
    ],
    passChecklist: [
      { zh: "已在常用 AI 编程工具中配置至少 3 个高频实战 Skills", en: "Configured at least 3 high-leverage Skills in your AI IDE" },
      { zh: "仓库根目录已建立 `AGENTS.md` 记录项目专属约定", en: "Added project `AGENTS.md` with your stack & release rules" },
    ],
    relatedAction: { href: "/launch", label: { zh: "去工具箱浏览精选 Agent Skills 列表", en: "Browse Curated Agent Skills" } },
  },
  {
    slug: "saas-ios-legal-compliance",
    stageLevel: "Lv.3",
    stageBadge: { zh: "阶段 3 · 合规与邮件到达率", en: "Stage 3 · Legal & Email" },
    taskIds: ["mon-3"],
    readTimeMin: 6,
    title: {
      zh: "一次补齐支付与苹果必查合规：法律 3 件套、账号注销导出与发信域名防进垃圾箱",
      en: "Complete Legal & Deliverability Checklist: Privacy/Terms/Refund, GDPR & Resend DNS",
    },
    subtitle: {
      zh: "别等 Stripe 冻结审核或 Apple 拒审才临时补页面。用 30 分钟一次性把网站和 App 的合规底座搭齐。",
      en: "Avoid Stripe holds and App Store rejections. Ship all required legal pages, account deletion, and email DNS records in 30 minutes.",
    },
    keyMetrics: [
      { label: { zh: "法律必备页", en: "Legal Pages" }, value: "Privacy / Terms / Refund" },
      { label: { zh: "邮件防垃圾箱", en: "Email Auth" }, value: "DKIM + SPF + DMARC" },
      { label: { zh: "Apple 5.1.1 必查", en: "Apple 5.1.1" }, value: "In-App Delete Account" },
    ],
    whyBeginnersFail: {
      zh: "很多人觉得法律页和邮件 DNS 是「大公司才要管的事」，结果：① Paddle/Creem 审核直接打回；② iOS 上架因缺「删除账号」卡在 Guideline 5.1.1；③ 注册验证码和付款收据全进了用户的 Gmail 垃圾箱。",
      en: "Skipping legal pages and email DNS leads to MoR review rejections, Apple 5.1.1 rejections, and login OTPs landing straight in Spam.",
    },
    sections: [
      {
        heading: { zh: "合规 3 件套 + 账号自助导出/注销", en: "Legal Trio + Self-Serve Data Export & Account Deletion" },
        body: {
          zh: "所有公开页脚与结账页底部固定挂载 `/privacy`、`/terms`、`/refund`，并在登录后的设置页提供：",
          en: "Link `/privacy`, `/terms`, `/refund` in your footer & checkout, and ship these 2 buttons in Settings:",
        },
        bullets: [
          { zh: "① 一键导出个人数据（`/api/account/export` 返回 JSON 下载，满足 GDPR 数据可携带权）", en: "1) One-click JSON data export (`/api/account/export`)" },
          { zh: "② 永久注销账号（`/api/account/delete` 要求二次确认后清理业务数据并删除 Auth 用户，满足 Apple 5.1.1 与 GDPR）", en: "2) Permanent account deletion (`/api/account/delete` with confirmation)" },
        ],
      },
      {
        heading: { zh: "发信域名 4 项配置（防止验证码和周报进垃圾箱）", en: "4 Email Deliverability Rules (Stay Out of Spam)" },
        body: {
          zh: "使用 Resend 绑定自己的域名发信时，务必在域名 DNS 后台配齐：",
          en: "When sending via Resend on your custom domain, verify all 4:",
        },
        bullets: [
          { zh: "① 在域名商后台添加 Resend 给出的 DKIM、SPF TXT/MX 记录并等待状态变绿（Verified）", en: "1) Add DKIM & SPF DNS records until Resend shows Verified" },
          { zh: "② 添加一条 `_dmarc` TXT 记录：`v=DMARC1; p=none;`", en: "2) Add `_dmarc` TXT record: `v=DMARC1; p=none;`" },
          { zh: "③ 发件人用 `hello@yourdomain.com`，并设置真实可收信的 `reply_to`（千万别用没人看的 `noreply`）", en: "3) Send from `hello@yourdomain.com` with a real `reply_to` address" },
          { zh: "④ 所有周报/营销邮件底部加一键退订链接 + `List-Unsubscribe` 请求头", en: "4) Add 1-click unsubscribe links + `List-Unsubscribe` header on digests" },
        ],
      },
    ],
    comparison: {
      badTitle: { zh: "❌ 容易被拒审与进垃圾箱的配置", en: "❌ Rejection & Spam-Prone Setup" },
      badBody: {
        zh: "没有退款页、注销账号要发邮件找人工、用 `onboarding@resend.dev` 测试域直接给线上用户发信。",
        en: "Missing refund page, manual-only account deletion, and sending prod emails from `onboarding@resend.dev`.",
      },
      goodTitle: { zh: "✅ 一次性过审的规范配置", en: "✅ Clean Approval-Ready Setup" },
      goodBody: {
        zh: "3 个法律页齐全 + 工作台自助导出/注销 + 已验证自有域名 DKIM/SPF/DMARC + 真实 `reply_to` 与一键退订。",
        en: "All 3 legal pages + self-serve export/delete + verified custom domain DNS + real `reply_to` & 1-click unsubscribe.",
      },
    },
    templates: [
      {
        title: { zh: "DNS 必配 DMARC 记录（直接复制到域名解析后台）", en: "Copyable DMARC DNS Record" },
        lang: "text",
        content: `Type: TXT
Host / Name: _dmarc
Value: v=DMARC1; p=none; rua=mailto:support@yourdomain.com`,
      },
    ],
    passChecklist: [
      { zh: "`/privacy`、`/terms`、`/refund` 线上访问均返回 200", en: "`/privacy`, `/terms`, `/refund` all return HTTP 200" },
      { zh: "工作台已支持 JSON 导出数据与永久注销账号", en: "JSON export and account deletion working in Studio" },
      { zh: "Resend 自定义域名 DKIM/SPF/DMARC 全部 Verified", en: "Custom sending domain Verified with DKIM/SPF/DMARC" },
    ],
    relatedAction: { href: "/privacy", label: { zh: "参考本站合规页面写法", en: "Inspect Our Privacy Page" } },
  },
  {
    slug: "live-checkout-webhook-testing",
    stageLevel: "Lv.3",
    stageBadge: { zh: "阶段 3 · 线上支付实测验收", en: "Stage 3 · Live Checkout QA" },
    taskIds: ["mon-4"],
    readTimeMin: 5,
    title: {
      zh: "上线前最后一道保险：真实 $1 线上支付 + Webhook 验签 + 退款全链路验收",
      en: "Final Pre-Launch Gate: Live $1 Checkout, Webhook Verification & Refund Test",
    },
    subtitle: {
      zh: "本地 Test Mode 跑通不代表线上能收钱！用 10 分钟走完这 5 步真实生产测试，确保第 1 个海外客户付款就能秒开通。",
      en: "Sandbox success doesn't guarantee live billing works. Run this 10-minute 5-step live test before your first real customer pays.",
    },
    keyMetrics: [
      { label: { zh: "验收耗时", en: "QA Duration" }, value: "10 Minutes" },
      { label: { zh: "Webhook 目标状态", en: "Webhook Status" }, value: "HTTP 200" },
      { label: { zh: "实测成本", en: "Net Cost" }, value: "$0 (Refunded)" },
    ],
    whyBeginnersFail: {
      zh: "80% 线上收款事故都出在环境变量错配：Vercel 里填了 Test Key (`sk_test_`)、或者换过 Webhook Endpoint 后忘了更新 `STRIPE_WEBHOOK_SECRET` (`whsec_`)，导致用户扣了钱但 Webhook 全返回 `400 Invalid Signature`。",
      en: "80% of live billing failures are env mismatches: leaving `sk_test_` in production or forgetting to update `whsec_` after rotating webhooks.",
    },
    sections: [
      {
        heading: { zh: "5 步生产环境真钱验收流程", en: "5-Step Live Production Billing Walkthrough" },
        body: {
          zh: "用自己的真实银行卡在生产域名走一遍完整闭环：",
          en: "Use your own card on your live domain to test the full loop:",
        },
        bullets: [
          { zh: "① 检查 Vercel Production Env：`STRIPE_SECRET_KEY` 必须以 `sk_live_` 开头，Webhook URL 指向 `https://正式域名/api/webhooks/stripe`（注意不要填带 307 跳转的 `www.` 或旧预览域名！）", en: "1) Verify `sk_live_` in Vercel Prod Env and webhook URL points to your canonical non-redirecting domain" },
          { zh: "② 在 Stripe 创建 1 个 90% 折扣码（或直接用低价单品）完成一笔真实付款", en: "2) Apply a live coupon or pay a small amount to complete real checkout" },
          { zh: "③ 立刻打开 Stripe Developers → Webhooks → Recent deliveries，确认返回 `200 OK` 而非 `307 / 400 / 500`", en: "3) Check Stripe Webhook deliveries — confirm `200 OK` (no 307/400/500)" },
          { zh: "④ 刷新你的应用确认 Pro 权益已秒解锁、订单表已入库、收据邮件已进主收件箱（而非垃圾箱）", en: "4) Confirm Pro unlocked, order logged in DB, and receipt email landed in Inbox" },
          { zh: "⑤ 在应用内点「管理订阅」验证 Billing Portal 可正常打开，最后在 Stripe 后台把自己的测试订单全额退款", en: "5) Open Billing Portal from your app, then refund your test charge in Stripe" },
        ],
      },
    ],
    comparison: {
      badTitle: { zh: "❌ Webhook 常见 307 陷阱", en: "❌ The Silent 307 Redirect Trap" },
      badBody: {
        zh: "在 Stripe Webhook 填了 `https://www.yourdomain.com/api/webhooks/stripe`，但域名把 `www.` 307 重定向到了裸域 → Stripe 不跟随 POST 重定向，所有回调全部失败！",
        en: "Pointing Stripe webhooks to `www.` when `www.` 307-redirects to apex — Stripe won't follow POST redirects and every webhook silently fails!",
      },
      goodTitle: { zh: "✅ 规范直连主域名", en: "✅ Canonical Apex Webhook URL" },
      goodBody: {
        zh: "先用 `curl -I` 确认主域名无 307 跳转，再把无跳转的规范 URL 填进 Stripe Webhook，实测投递 `200 OK`。",
        en: "Verify zero redirects with `curl -I` first, register the canonical URL in Stripe, and confirm `200 OK` delivery.",
      },
    },
    templates: [
      {
        title: { zh: "一键检查 Webhook 端点是否存在 307 跳转的命令", en: "Check Webhook Endpoint for Redirects" },
        lang: "bash",
        content: `curl -s -o /dev/null -w "HTTP:%{http_code} REDIRECT:%{redirect_url}\\n" \\
  -X POST https://yourdomain.com/api/webhooks/stripe
# 正常应返回 400 (缺签名) 而非 307/308 跳转！`,
      },
    ],
    passChecklist: [
      { zh: "确认 Webhook URL 无 307/308 重定向，线上投递返回 `200 OK`", en: "Webhook URL has zero redirects and returns `200 OK`" },
      { zh: "真钱付款 → Pro 自动解锁 → 收据邮件送达 → 账单门户 → 退款全部测通", en: "Full live checkout → unlock → receipt → portal → refund verified" },
    ],
    relatedAction: { href: "/pricing", label: { zh: "去定价页测试结账跳转", en: "Test Live Checkout Flow" } },
  },
];
