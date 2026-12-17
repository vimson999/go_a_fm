# PROJECT_STATUS — go_a_fm（教育号 AI 出片工作台 · Web v0.1 + 微信小程序底座）

- **当前阶段**：Web v0.1（教育号专版）全链路打通并通过真实 AI 出片端到端验收（`localhost:8787` 立即可用）
- **最后更新**：2026-12-17
- **工作目录**：`/Users/v9/Documents/3---work/04---dev---xcx/auto_film`
- **远程仓库**：`origin -> https://github.com/vimson999/go_a_fm.git`

## 已完成产物与全量验收
- [x] **Day 1 新增 · 邀约制极简网页工作台 (`web/`)**：
  - [web/index.html](./web/index.html) / [web/styles.css](./web/styles.css) / [web/app.js](./web/app.js)：延续暖象牙宣纸 `#F7F5F0` + 墨黑 `#141414` + 松绿 `#1B5E4B` + 朱砂 `#D9482B` 杂志美学，聚焦教育号 v0.1 闭环（登录/兑换码、2 个教育示范文案、**教研知识卡片** + **IP 照片口播** 2 套模板、2 个精品教育音色、多图上传、进度轮询、成片在线播放、MP4 下载与 3 组发布标题一键复制）。
- [x] **后端 API (`server/`)** — `npm run build` 0 报错、`npm test` **4/4 全通过**：
  - 新增 `POST /api/auth/web-login`（网页账号登录与新用户 150 积分赠送）、`POST /api/uploads/ip-photo`（5MB 内 JPG/PNG/WEBP 本地持久化上传）及静态资源托管（`/`、`/uploads`、`/outputs`）。
- [x] **独立 9:16 竖屏 Remotion 渲染器 (`renderer/`)** — `tsc --noEmit` 0 报错：
  - 复用共享运行时（`node_modules -> /Users/v9/Downloads/report-video/engine/node_modules`，未改动原研报工程），内置 `.remotion-bundle` 缓存与视频号 `19.5:9` 安全区校准（`SubtitleBar` 锁定 `y=1266..1398`）。
  - 首发 2 套数据驱动模板：[EduKnowledgeCards.tsx](./renderer/src/compositions/EduKnowledgeCards.tsx)（5 种教研版式：`hook_title`/`formula_derive`/`compare_vs`/`bullet_cards`/`takeaway_summary`）与 [IpPhotoTalk.tsx](./renderer/src/compositions/IpPhotoTalk.tsx)（Ken Burns 缓动运镜 + 顶部大字 + 浮动笔记卡）。
- [x] **真实 AI 渲染 Worker (`worker/`)** — 端到端实测 `PASS`：
  - [pipeline_adapter.py](./worker/pipeline_adapter.py) 接入 **DeepSeek 语义分镜与标题提炼** + **豆包 TTS (`seed-tts-2.0` 字级时间戳)** + **FFmpeg 2-Pass `-16.0 LUFS` 混音** + **Remotion 1080×1920@30fps 渲染** + 7 天旧作业自动清理；实测 26 秒教育示范片全流程耗时约 33 秒（含首次打包），音画流、封面帧与 `-16.01 LUFS` 响度均验收通过。
- [x] **一键启动脚本**：[start_local.sh](./start_local.sh)（同时拉起 `8787` Web/API 服务与轮询渲染 Worker）。
- [x] **既有微信小程序底座 (`miniapp/`)**：保持完整未动，留待 Phase 2（30 天 ≥ 5 笔陌生人付费后启动）。

## 下一步待办（换机回家后按 [docs/PROJECT_PLAN.md](./docs/PROJECT_PLAN.md) 执行）
- [ ] **回家环境恢复**：`git clone` 后按 `README.md` 配置 `.env`（`DOUBAO_TTS_API_KEY` + `DEEPSEEK_API_KEY`）、安装 `server` 与 `renderer` 依赖并执行 `./start_local.sh`。
- [ ] **M1.5 视觉破局（去 PPT 感）**：新增 **「逐幕 AI 实时生成 Remotion/SVG 动画引擎 + `tsc` 自动纠错兜底」**（Pro 档 20 积分/分），拿《勾股定理》《物理实验》等 150–350 字教研短片实测出真动画样片；同时实测 `IpPhotoTalk` 真人照片出片效果。
- [ ] **Day 1~5 冷启动获客**：产 3 条强对比样片，每天 1 条公域帖 + 10 条精准私信，开放公网隧道（`cloudflared` / 轻量云）发放 `SEED_BATCH_01` 首批 20 码，守住 Day 7（≥5 位真老师）/ Day 30（≥5 笔陌生人付费）硬裁决线。
