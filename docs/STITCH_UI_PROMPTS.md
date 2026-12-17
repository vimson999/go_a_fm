# Google Stitch 原创高保真设计规格与提示词包 — 「编辑部纸感 · 极简杂志风」

> **视觉定位**：**Editorial Warm Paper Studio（暖纸墨黑 · 极简杂志编辑部风）**
> **结构重构**：**精简 4 Tab 导航（片场 / 创作台 / 灵感库 / 我的）** + **Bento Grid 便当盒网格** + **9:16 竖屏样片横滑画册**
> **重要提醒**：请在 Google Stitch 中**新建一个空白 Project**（不要在刚才蓝白旧项目里续写，避免 Stitch 继承旧配色），先发送「Screen 1」，确认风格后再在同一新项目里依次生成 Screen 2 ~ Screen 7。

---

## 0. 全局原创设计规范（Design System — 彻底去“蓝白工具模板味”）

- **画布尺寸**：iOS 微信小程序（390×844pt），顶部保留极简状态栏与右上角微信胶囊（`••• | ◉`），一级页底部采用 **4 个图标文字的极简细线底栏**：`片场`、`创作台`（主位视觉突出：墨黑圆角胶囊或微隆起按钮）、`灵感库`、`我的`。
- **严禁元素（Anti-Clone Rules）**：
  - 严禁科技蓝/宝蓝按钮（No `#1668FF`）
  - 严禁大块橙/蓝/紫彩虹渐变长条横幅
  - 严禁廉价系统 Emoji 图标（统一使用极细线性矢量图标 Thin-stroke minimalist icons）
  - 严禁传统 5 Tab 或“公告+4宫格+功能介绍说明书”长条堆砌
- **色彩系统（Warm Editorial Palette）**：
  - **主画布底色**：暖象牙宣纸白 `#F7F5F0`
  - **表面卡片**：纯白 `#FFFFFF` 或 柔雾纸白 `#FBF9F5`，配 `1px solid #E6E0D4` 极细暖灰描边，圆角 `20px`，极轻自然阴影或无阴影（靠描边和留白拉开层级）
  - **主品牌行动色（Primary CTA / 选中态）**：深墨黑 `#141414`（文字纯白 `#FFFFFF`），极度克制高级
  - **知识/信任强调色（Secondary Accent）**：松石墨绿 `#1B5E4B`（用于选中标签、完成状态、已省积分、松绿质感卡片）
  - **价格/限量/热点强调色（Highlight Accent）**：复古朱砂红 `#D9482B`（仅点缀于“限量 20 席”、首单 ¥39 价格、热榜角标，绝不大面积铺满）
  - **文字层级**：主标题 `#141414`（高对比杂志感衬线/粗黑体混排）、正文 `#3A3835`、次要说明 `#78736A`、分割线 `#E6E0D4`
- **排版质感**：大号醒目中文标题（带微妙的英文小号眉标如 `STUDIO · ISSUE 01`、`BENTO WORKSPACE`）、充裕呼吸感留白、数字全部等宽粗体（Tabular Nums）。

---

## Screen 1：片场首页（Tab 1 · 杂志感 Bento + 样片画册）

**Stitch Prompt（直接复制，新建 Stitch 项目后首条发送）：**
> Design an original, ultra-refined WeChat Mini Program mobile screen (390×844, iOS style with subtle WeChat top-right capsule button and a minimalist 4-tab bottom navigation bar: 片场 [active], 创作台 [prominent black pill accent], 灵感库, 我的) for a next-gen AI creator video studio called "一稿成片" (or "快出片 Studio").
>
> STRICT AESTHETIC DIRECTION — "Editorial Warm Paper" (inspired by Notion, Kinfolk magazine, Apple Notes, and modern Chinese editorial design):
> - Background: warm ivory paper `#F7F5F0`
> - Cards: crisp white `#FFFFFF` with refined `1px solid #E6E0D4` hairline borders and `20px` radius (NO cheap drop shadows, NO tech blue, NO rainbow gradient banners, NO cartoon emojis)
> - Primary CTA & Ink: deep obsidian black `#141414`
> - Trust Accent: deep pine green `#1B5E4B`
> - Rare Highlight Accent: terracotta vermilion `#D9482B` (used sparingly for price/limited-seat badges)
> - Typography: editorial high-contrast Chinese typography with tiny uppercase English eyebrows (e.g., `EDITORIAL VIDEO STUDIO`) and clean thin-stroke line icons.
>
> Layout from top to bottom (completely avoiding generic marketing landing pages):
> 1. **Minimalist Editorial Header**:
>    - Left: tiny eyebrow `AUTO FILM STUDIO` above bold title "片场" (`#141414`).
>    - Right: sleek outlined pill badge in `#D9482B` tint: "限量20码 · 领300分".
> 2. **Clean Track Selector Strip** (underlined editorial tabs, NOT blue bubbles):
>    - `教育号` (active with crisp `#141414` bold text and `2px` underline), `大健康`, `财经研报`, `泛知识IP`.
> 3. **Hero Quick-Start Card (Editorial Input-Ready Bento Block)**:
>    - Crisp white card (`#FFFFFF`, `1px solid #E6E0D4`) with generous padding:
>    - Top eyebrow in pine green `#1B5E4B`: `01 · 粘贴文案 / 导入PDF · 1分钟出片`
>    - Bold magazine headline: "把你的专业观点，变成体面的高清短视频"
>    - Interactive pseudo-input box (`#F7F5F0` inset rounded box) showing placeholder "粘贴口播文案，或丢进文章/研报/政策图..." with a solid obsidian black `#141414` pill button on right: "去创作 →"
>    - Subtle bottom metadata row inside card: "免登录先逛样片 · 注册赠 150 积分 · 视频号安全区防遮挡".
> 4. **Asymmetric Bento Grid (2-column refined tiles)**:
>    - Left tall/square tile (deep pine green `#1B5E4B` card with cream text): thin icon, title "AI 智能洗稿", subtitle "文章/PDF/拍照一键转爆款口播稿", tiny arrow `↗`.
>    - Right stacked 2 mini white tiles (`1px solid #E6E0D4`):
>      * Top mini tile: "今日高潜选题" with `#D9482B` dot "8条更新"
>      * Bottom mini tile: "首单尝鲜包" with `#D9482B` bold "¥39" and subtext "250积分"
> 5. **Horizontal 9:16 Showcase Gallery ("成片质感画廊 · 点选做同款")**:
>    - Horizontal scrollable tall 9:16 realistic video poster preview cards (ratio ~2:3, 2.3 cards visible across width) with dark/editorial video frame mockups, clean floating tag at top-left, and rate pill at bottom:
>      * Card 1 (Warm Dark Paper + Bold Typography mockup): tag "基础 · 10分/分", title "重点词大字报"
>      * Card 2 (Clean Financial Data Card mockup): tag "基础 · 10分/分", title "结构化卡片 PPT"
>      * Card 3 (Cinematic Moody Real-Footage mockup): tag "进阶 · 15分/分", title "暗调实拍混剪"
>      * Card 4 (Minimalist Creator Portrait mockup): tag "进阶 · 15分/分", title "IP 照片口播"
> 6. **Ultra-clean Editorial Footer Strip**:
>    - Subtle thin-bordered warm cream note (`#FBF9F5`): "AI 辅助生成说明：本工具使用生成式 AI 辅助制作，成片含“AI辅助生成”合规标识。" + centered muted ICP text below.

---

## Screen 2：创作台（Tab 2 · 极简专注编导工作台）

**Stitch Prompt（直接复制，在同一新 Stitch 项目中继续发送）：**
> Design the "创作台" (Focused Studio Composer) screen matching the exact same "Editorial Warm Paper" design system (`#F7F5F0` warm paper background, `#FFFFFF` hairline-bordered `#E6E0D4` cards, `#141414` obsidian black primary actions, `#1B5E4B` pine green accent, `#D9482B` vermilion highlight, 390×844 WeChat Mini Program with 4-tab bar + elevated sticky generate bar).
>
> Layout from top to bottom:
> 1. **Editorial Mode Switcher (Clean pill toggle in `#EDE9DF` track)**:
>    - Left active pill (`#141414` black with white text): "口播文案直出"
>    - Right inactive pill: "AI 洗稿 · PDF/图/长文"
> 2. **Distraction-Free Script Paper Card (looks like a refined editorial notepad)**:
>    - Clean top toolbar inside white card: subtle label `SCRIPT · 口播文稿` on left; minimal text-icon buttons on right: "粘贴", "选文案", "AI润色" (in `#1B5E4B`).
>    - Large airy textarea showing realistic Chinese script text with clean line-height (1.7).
>    - Thin divider + subtle bottom status row: "286 字 · 预计 01:08" on left, "定位卡：张老师·升学 ▾" chip on right.
> 3. **Visual Style Filmstrip Selector ("视觉模板 · 4选1")**:
>    - Horizontal scrollable editorial thumbnail cards (showing authentic mini previews of each style, NOT plain text chips):
>      * "重点词大字报" (Selected: `2px solid #141414` border + pine green check badge, "10分/分")
>      * "结构化卡片 PPT" ("10分/分")
>      * "暗调实拍混剪" (vermilion dot "推荐", "15分/分")
>      * "IP 照片口播" ("15分/分")
> 4. **Compact Director Parameters Bento Card (clean 2x2 or sleek list rows with hairline dividers)**:
>    - **画幅比例**：minimalist icon toggles `9:16 竖屏(安全区校准)` [active `#141414`] | `16:9 横屏`
>    - **配音音色**：`沉稳财经男声` + sleek mini waveform preview button "试听" + right chevron "全部 / 克隆 ›"
>    - **语速与配乐**：compact pill row `0.9x` `1.0x` [active] `1.1x` `1.2x` + inline pine-green toggle "智能配乐 · -16 LUFS"
> 5. **Elevated Bottom Sticky Checkout Bar** (warm white `#FFFFFF` with `1px solid #E6E0D4` top border):
>    - Left: bold tabular number "预扣 15 积分" + tiny muted line "按实长结算 · 多退少不补 · 余额 300"
>    - Right: sleek solid obsidian black `#141414` capsule CTA button "生成视频 ✦".

---

## Screen 3：创作台 · AI 洗稿模式（文章/PDF/拍照一键转口播）

**Stitch Prompt（直接复制）：**
> Design the "AI 洗稿 · PDF/图/长文" mode state of the "创作台" screen in the exact same "Editorial Warm Paper" design system (`#F7F5F0` background, `#FFFFFF` cards with `#E6E0D4` borders, `#141414` obsidian ink, `#1B5E4B` pine green, `#D9482B` vermilion, 390×844 WeChat Mini Program).
>
> Layout from top to bottom:
> 1. Top mode switcher with right pill "AI 洗稿 · PDF/图/长文" active (`#1B5E4B` pine green fill with white text).
> 2. **Source Ingestion Bento Card ("导入原始资料")**:
>    - 3 minimalist architectural tiles with thin line icons and subtle dashed warm borders (`#D6CFC2`):
>      * "传 PDF / 研报"
>      * "拍照 / 选图识字"
>      * "粘贴文章/笔记" (active subtle `#141414` border)
>    - Clean warm-paper inset text box below for pasting raw material.
> 3. **Editorial Rewrite Recipe Card ("口播改写配方")**:
>    - Track pills: `教育号`, `大健康`, `财经研报` [active `#141414`], `泛知识`
>    - Hook structure pills: `反常识开头` [active `#1B5E4B`], `痛点直击`, `3点干货`, `研报拆解`
>    - Target length pills: `60秒快评`, `2分钟精讲` [active], `3-5分钟深度`
>    - Full-width solid obsidian black `#141414` button: "一键洗成爆款口播稿".
> 4. **Generated Script Preview Card (Editorial Proof Sheet style)**:
>    - Top vermilion eyebrow badge `黄金 3 秒钩子已生成` + readable preview snippet + bottom full-width pine-green `#1B5E4B` button "导入创作台直接出片 →".

---

## Screen 4：灵感库（Tab 3 · 多赛道选题与可改写文案杂志）

**Stitch Prompt（直接复制）：**
> Design the "灵感库" (Editorial Topic & Script Library) screen in the exact same "Editorial Warm Paper" design system (`#F7F5F0` background, `#FFFFFF` `#E6E0D4`-bordered cards, `#141414` black, `#1B5E4B` pine green, `#D9482B` vermilion, 390×844 WeChat Mini Program with 4-tab bar, 灵感库 active).
>
> Layout from top to bottom:
> 1. Minimal header: eyebrow `INSPIRATION ARCHIVE` + bold title "灵感库", right side compact filter icon.
> 2. Underlined editorial track tabs: `教育号` (active), `大健康`, `财经研报`, `泛知识IP`.
> 3. **Featured Daily Briefing Card (Deep Pine Green `#1B5E4B` Magazine Card)**:
>    - Cream eyebrow `TODAY'S PICKS · 每日秒选题`
>    - Large crisp white/cream title: "今天拍什么？8 条高完播选题已整理"
>    - Two clean inline topic preview rows inside with tiny numbers `01`, `02` and right arrow `→`.
> 4. **Category Pill Filter Row**: `全部`, `行业文案库` [active `#141414`], `100个爆款开头`, `变现与避坑`.
> 5. **Editorial Script Cards (Clean Magazine Article-Card List)**:
>    - Card 1: vermilion tag "家庭教育 · 高赞逐字稿", bold title "初中家长最容易踩的 3 个陪读误区", 2-line muted serif/sans excerpt, bottom clean hairline divider with left metadata "约 1分10秒 · 适合大字报" and right compact `#141414` pill button "改写并出片 →".
>    - Card 2: pine green tag "爆款开头 · 反常识结构", bold title "家有初二孩子的，千万别再一味刷难题了", excerpt, bottom CTA "套用开头 →".
>    - Card 3: subtle warm-cream utility Bento row (2 columns): Left "官方视频号样片 ↗" (links to WeChat Channels), Right "企微创作群 · 领码 ↗".

---

## Screen 5：我的与作品片库（Tab 4 · 个人资产 + 实时渲染成片合并视图）

**Stitch Prompt（直接复制）：**
> Design the "我的" (Creator Profile, Credits & Video Works Vault combined) screen in the exact same "Editorial Warm Paper" design system (`#F7F5F0` background, `#FFFFFF` `#E6E0D4`-bordered cards, `#141414` black, `#1B5E4B` pine green, `#D9482B` vermilion, 390×844 WeChat Mini Program with 4-tab bar, 我的 active).
> Because we streamlined to 4 tabs, the user's generated videos & live render queue live right here as the centerpiece below the compact creator header!
>
> Layout from top to bottom:
> 1. **Compact Creator Identity & Balance Card** (`#FFFFFF` with `1px solid #E6E0D4`):
>    - Top row: minimalist avatar, bold name "林老师聊升学", muted `ID 804219`, pine-green pill badge "体验会员".
>    - Balance strip (`#F7F5F0` inset block): left side big bold tabular number `300` + label "可用积分"; right side two crisp side-by-side pills: obsidian black "充值套餐" and outlined `#141414` "输兑换码".
> 2. **Creator Assets Mini Strip (3-column minimalist tiles)**:
>    - "定位卡 · 1/2" | "IP 照片 · 12张" | "声音克隆 · 未开通"
> 3. **My Works / Render Queue Section ("我的成片与任务")** with subtle filter tabs (`全部` [active], `渲染中 1`, `已完成`):
>    - **Task Card 1 (Rendering)**: Left dark 9:16 mini poster with crisp radial progress ring `68%`; Right: bold title "2026中考政策变化解读，家长必看3点", subtle tag "暗调实拍混剪 · 9:16", thin pine-green progress bar + text "渲染合成中 · 预扣 20 分".
>    - **Task Card 2 (Completed)**: Left sharp 9:16 editorial cover thumbnail with `01:24` badge; Right: bold title "黄金创高后最该盯紧的两个指标", pine-green settlement note "实扣 14 分 · 已自动退回 6 分", compact bottom action row: "复制标题", "预览", and black pill "存相册".
> 4. **Clean Minimalist Settings Footer List**: "套餐与积分规则", "积分明细", "人工客服 / 企微群", "隐私协议与备案号".

---

## Screen 6：套餐充值与微信虚拟支付页（Pricing & Virtual Payment）

**Stitch Prompt（直接复制）：**
> Design the "套餐与积分" (Pricing & WeChat Official Virtual Payment) secondary screen in the exact same "Editorial Warm Paper" design system (`#F7F5F0` background, `#FFFFFF` `#E6E0D4`-bordered cards, `#141414` black, `#1B5E4B` pine green, `#D9482B` vermilion, 390×844 WeChat Mini Program, back chevron `<` at top-left, NO bottom tab bar).
>
> Layout from top to bottom:
> 1. **Editorial Header**: eyebrow `CREDITS & PLANS` + bold title "按实长结算，透明无套路", subtle 1-line subtitle "生成前预估，成片按真实秒数扣费，多退少不补，失败全额退回。".
> 2. **Limited 20 Seed Codes Editorial Banner (Deep Obsidian `#141414` sleek dark card with cream & vermilion text)**:
>    - Left: vermilion pill "首批限量 20 席 · 剩 18 席", bold cream title "持有体验兑换码？免费领 300 积分"
>    - Right: crisp warm-white `#F7F5F0` pill button with black text "去兑换 →".
> 3. **Pricing Cards (Clean Architectural Magazine Pricing Cards)**:
>    - **Card 1 — Hero Entry Offer (`#FFFFFF` card with crisp `2px solid #141414` border & vermilion corner badge "首单限购1次")**:
>      * Left: bold title "首单尝鲜包", pine-green subtitle "250 积分 · 解锁全部 4 套风格"
>      * Right: large editorial price "¥39" (`#D9482B`) with muted strikethrough "¥79"
>      * Clean minimal checklist (thin check icons): "约 25 分钟基础视频 / 16 分钟实拍混剪", "可传 1 套 IP 照片（10张）+ 2 张定位卡"
>      * Full-width solid obsidian `#141414` CTA: "微信支付 ¥39 立即开通".
>    - **Card 2 — Starter Pack (`#FFFFFF` hairline card)**:
>      * "体验包" + subtle badge "7天补差升级" | bold price "¥99"
>      * "700 积分 · 约 70 分钟基础视频 · 支持开电子发票"
>      * Full-width outlined `#141414` CTA: "微信支付 ¥99 购买".
>    - **Card 3 — Pro Creator Pack (Warm tinted `#FBF9F5` card)**:
>      * "高频创作包" + pine-green badge "赠永久克隆音色" | bold price "¥599"
>      * "5,000 积分 · VIP 优先渲染队列 · 5 张定位卡".
>    - **Card 4 — Voice Clone Add-on**:
>      * "专属声音克隆" | bold price "¥199" (strikethrough "¥299")
>      * "永久使用 · 首次复刻 + 10 次重刻 · 支持团队共享".
> 4. **Clean Tabular Rate Card ("积分消耗标准")**: minimalist 3-row architectural table inside one white card:
>    - `基础风格（大字报 / 结构化PPT）` — `10 积分 / 分钟`
>    - `进阶风格（实拍混剪 / IP口播）` — `15 积分 / 分钟`
>    - `高阶定制（粒子快评 / 敬请期待）` — `25 积分 / 分钟`
> 5. **Calm Compliance Footnote**: thin warm-bordered box stating "积分充值到账后不支持退款（重复扣款或平台故障除外）；小程序内统一使用微信官方“小程序虚拟支付”，数字权益不可提现或转让。"

---

## Screen 7：20 席限量兑换码核销页（Redeem Code Screen）

**Stitch Prompt（直接复制）：**
> Design the "兑换免费额度" (Limited 20 Seed Codes Redemption) secondary screen in the exact same "Editorial Warm Paper" design system (`#F7F5F0` background, `#FFFFFF` `#E6E0D4`-bordered cards, `#141414` black, `#1B5E4B` pine green, `#D9482B` vermilion, 390×844 WeChat Mini Program, back chevron `<` at top-left, NO bottom tab bar).
>
> Layout from top to bottom:
> 1. **Editorial Ticket Card (Refined white ticket-style card with subtle perforated hairline divider in the middle)**:
>    - Top half: vermilion pill "首批种子体验 · 限量 20 席", bold magazine headline "输入兑换码，立领 300 积分", muted description "解锁全部 4 套高质感模板与 1 套 IP 照片槽位（每批次每人限领 1 次）".
>    - Bottom half (below subtle dashed perforation):
>      * High-contrast warm-paper monospace input box (`#F7F5F0`, `1px solid #D6CFC2`) with placeholder `AFM-XXXX-XXXX` and right inline "粘贴" text button.
>      * Full-width solid obsidian `#141414` CTA button: "立即核销到账".
>      * Centered muted caption: "还没拿到体验码？" + pine-green link "加企微群咨询领取 →".
> 2. **Redemption History Card ("我的核销记录")**:
>    - Clean hairline-bordered white card showing 1 crisp redeemed item: "首批限量体验码 · +300 积分" on left, pine-green "已到账" badge on right, monospace code + timestamp below.
