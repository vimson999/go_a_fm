# go_a_fm（晓山明 · 智影工坊）

面向教育号与知识创作者的 AI 自动化竖屏视频工作台（9:16 安全区校准 + 实长结算账本 + Remotion 代码级渲染）。

## 目录结构
- `web/`：极简编辑部纸感网页工作台（v0.1 首发，免编译静态托管于 `/`）
- `server/`：Node 22 + SQLite + Express API（账号登录、积分账本、20 码兑换、图片上传、任务队列）
- `renderer/`：Remotion 4.0.519 竖屏渲染引擎（含 `EduKnowledgeCards` 与 `IpPhotoTalk` 双模板）
- `worker/`：Python 轮询渲染 Worker（DeepSeek 语义分镜 + 豆包 2.0 TTS 字级时间戳 + FFmpeg `-16 LUFS` 混音）
- `miniapp/`：Taro 4 微信小程序端（已编译通过，留待 Phase 2 上线）
- `docs/`：产品 PRD、UI 提示词与项目行动计划（见 [docs/PROJECT_PLAN.md](./docs/PROJECT_PLAN.md)）

## 换新机器 / 回家一键启动指南

### 1. 克隆并安装依赖（Node 22+、Python 3.10+、FFmpeg）
```bash
git clone https://github.com/vimson999/go_a_fm.git
cd go_a_fm
cp .env.example .env
# 在 .env 中填入 DOUBAO_TTS_API_KEY 和 DEEPSEEK_API_KEY

# 安装服务端依赖
cd server && npm install && npm test && npm run seed:20 && cd ..

# 安装渲染器依赖（若本机已有共享 engine/node_modules，也可直接 ln -sfn 软链）
cd renderer && npm install && cd ..
```

### 2. 一键启动 Web + API + 渲染 Worker
```bash
./start_local.sh
```
浏览器打开 <http://127.0.0.1:8787>，点「免填账号 · 一键先试 150 积分」即可直接生成并下载 9:16 视频。

### 3. 微信小程序端（Phase 2 备用）
```bash
cd miniapp
npm install
npm run typecheck
npm run dev:weapp
```
