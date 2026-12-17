# HANDOVER_LOG — go_a_fm

## 2026-12-16

### 今日完成工作
1. **竞品拆解与方案定型**：
   - 完成 `小程序参考/` 10 张竞品截图分析，确立抢客策略与多赛道（教育号 / 大健康 / 财经研报 / 泛知识）架构。
   - 输出 [docs/PRD.md](./docs/PRD.md) 与 [docs/STITCH_UI_PROMPTS.md](./docs/STITCH_UI_PROMPTS.md)（含微信官方「小程序虚拟支付」与首批 20 个限量免费体验兑换码设计）。
2. **Git 仓库初始化与隐私隔离**：
   - 在 `auto_film` 目录初始化 `main` 分支并绑定远端 `https://github.com/vimson999/go_a_fm.git`。
   - 配置 `.gitignore` 严格排除 `小程序参考/`、`design/`、`.env`、`*.sqlite` 及生成的兑换码本地文件，避免参考图或卡密泄露。
3. **后端核心服务落盘并验证通过 (`server/`)**：
   - 采用 Node 22 原生 `node:sqlite`（ACID 事务）+ Express + TypeScript，完成认证、积分账本、虚拟支付下单与幂等回调、20 个限量兑换码生成与防刷核销、AI 洗稿接口与异步渲染任务队列。
   - 运行 `npm run build` 零错误、`npm test` 3/3 全通过、`npm run seed:20` 成功生成首批 20 个兑换码（本地位于 `server/data/seed_codes_SEED_BATCH_01.txt`，未入库）。
4. **Taro 小程序前端骨架 (`miniapp/`) 与渲染 Worker (`worker/`) 落盘**：
   - 完成 Taro 4 (React + TS) 5 Tab + 3 二级页骨架与微信虚拟支付前端封装。
   - 完成 Python 标准库轮询 Worker（`worker.py` + `pipeline_adapter.py`），通过 `py_compile` 语法检查。

### 待确认与下一步安排
- 待 `miniapp` npm 依赖安装完成后执行 `npm run typecheck` 验证；
- 待用户在 Google Stitch 跑完高保真稿并放入 `design/` 后，立即按高保真稿 1:1 还原小程序 UI；
- 推送到 `https://github.com/vimson999/go_a_fm.git` 前，确认仓库隐私设置（Private）及是否执行首版 commit & push。

### 2026-12-16 下午补充：二创视觉与导航重构
- 收到用户核心纠偏：首版 Stitch 提示词过于贴近竞品蓝白长条模板，缺乏原创二创辨识度。
- 经确认定型为 **方向 B「编辑部纸感·极简杂志风」（暖象牙白 `#F7F5F0` + 墨黑 `#141414` + 松绿 `#1B5E4B` + 朱砂红 `#D9482B` + Bento 网格 + 9:16 样片横滑画廊）**，并重构为 **精简 4 Tab（片场 / 创作台 / 灵感库 / 我的）**（成片片库与实时队列并入「我的」主视图）。
- 已彻底重写 `docs/STITCH_UI_PROMPTS.md`（7 个全新原创高保真页面提示词，明确写死 Anti-Clone 约束，禁止科技蓝/彩虹长条/Emoji），并同步更新 `docs/PRD.md`、`miniapp/src/app.config.ts`、`miniapp/src/app.scss`、`miniapp/src/pages/create/index.tsx` 与 `miniapp/src/pages/profile/index.tsx`。

### 2026-12-16 晚间收尾：Stitch 7 页高保真 1:1 还原与微信小程序编译验收通过
- 解压并审阅用户从 Google Stitch 导出的 7 页编辑部纸感高保真设计稿（`design/stitch_editorial_paper_video_studio/`），定稿开干。
- 1:1 将全部 7 页还原到 `miniapp/` Taro 4 (React + TS) 代码中：
  - 新增 `src/custom-tab-bar/`（4 Tab 自定义底栏，含墨黑 `+` 胶囊「创作台」锚点与 `env(safe-area-inset-bottom)`）；
  - 精修 `home`（Bento 网格 + 9:16 样片横滑画廊）、`create`（口播直出/AI洗稿双模式 + 视觉缩略图 4 选 1 + IP 照片动态上传槽 + 吸顶实长结算提交栏）、`resources`（松绿每日秒选题卡 + 文案库一键带入）、`profile`（游客态合规卡 + 实时成片片库与 5s 进度轮询）、`pricing`（补齐 5 档 SKU 微信虚拟支付直购 + 20 码墨黑横幅 + 3 行费率表）、`redeem`（票券撕裂线风 20 码核销页）、`works-detail`（成片播放/复制标题/存相册）。
  - 消除全部外链临时占位图，采用纯代码/视觉组件渲染，适配微信真机环境。
- 解决 Taro 4.0.9 与 Webpack 5.97+ 的 `webpackbar` 校验冲突及 `babel-preset-taro` 缺少 `@babel/preset-react` / `@babel/plugin-proposal-class-properties` 问题。
- **验收结果**：`miniapp` `npm run typecheck` 0 报错、`npm run build:weapp` 编译退出码 0，成功生成完整微信包 `miniapp/dist/`（含 `custom-tab-bar` 与全部 8 页面）。

## 2026-12-17

### Day 1：Web v0.1 极简工作台与真实 AI 出片全链路打通
1. **战略收敛与架构复用**：
   - 基于 15 轮 `/grill-me` 对齐结果，前 30 天锁定 **教育号 / 教培专版邀约制网页版 v0.1**（冻结小程序提审与虚拟支付至收到 ≥ 5 笔陌生人付费后再启动），零新建多余分支，直接复用 `auto_film/server` 账本/兑换码/任务底座与 `dig_ytb_channel/.env` 现成豆包 TTS / DeepSeek 密钥（运行期按需读取，不写入仓库）。
2. **服务端网页能力补全 (`server/`)**：
   - 在 `src/services/authService.ts` 抽出共享 `upsertUserByOpenId` 并新增 `loginWithWebAccount`（`POST /api/auth/web-login`）；新增 `src/services/uploadService.ts`（`POST /api/uploads/ip-photo`，JPG/PNG/WEBP ≤ 5MB）；`src/index.ts` 挂载 `/` (`web/`)、`/uploads`、`/outputs`。
   - `npm run build` 0 报错，`npm test` **4/4 全通过**（新增网页登录+兑换单测），并完成 HTTP 首页与登录接口实测。
3. **极简纸感 Web 工作台 (`web/`)**：
   - 完成 `index.html` / `styles.css` / `app.js`：登录/兑换码弹窗、2 个教育示范文案、2 套教育模板（`structured_ppt` 教研知识卡片 & `ip_photo_talk` IP 照片口播）、2 个首发教育音色（`zh_female_warm` / `zh_male_story`）、IP 照片多图上传预览、实时任务轮询、成片内嵌播放、MP4 下载与 3 组发布标题一键复制。
4. **Remotion 9:16 渲染器 (`renderer/`) 与真实 Worker (`worker/`)**：
   - 新建 `renderer/`（软链共享 `/Users/v9/Downloads/report-video/engine/node_modules`，未修改原研报项目），实现 `EduKnowledgeCards`（5 种教研版式）与 `IpPhotoTalk`（Ken Burns 运镜 + 浮动笔记卡），并缓存 `.remotion-bundle` 加速二次渲染。
   - 更新 `worker/pipeline_adapter.py` 打通 DeepSeek 分镜 → 豆包 2.0 TTS 字级时间戳字幕 → FFmpeg 2-Pass `-16.0 LUFS` → Remotion `1080×1920@30fps` → 7 天临时作业自动清理；端到端实测生成 26s 数学推导示范片（`h264 1080x1920@30fps`、`aac 48kHz`、`I=-16.01 LUFS`、`cover.jpg`），画面抽帧目检通过；新增一键启动脚本 [start_local.sh](./start_local.sh)。
5. **交互精修、可迁移性整理与项目计划沉淀（准备换机推送）**：
   - 修复 `web/` 登录弹窗占位提示误解与缺省试用卡点，新增「免填账号 · 一键先试 150 积分」与回车提交；补全 `renderer/package.json` 完整依赖、新增 `.env.example` 与 `.gitignore`（屏蔽 `.swc/`、`renderer/.remotion-bundle/`、`worker/work_jobs/`、`uploads/`、`outputs/`）；撰写完整的 [docs/PROJECT_PLAN.md](./docs/PROJECT_PLAN.md)（含 30 天冷启动计划与下一阶段「去 PPT 感 · 逐幕 AI 生成 Remotion/SVG 动画引擎」技术路线）。
