# go_a_fm Render Worker

零外部 Python 依赖（仅使用 Python 3 标准库），通过主动轮询后端队列拉取任务，无需在本地 Mac/渲染机暴露公网端口。

## 本地联调（Dry-Run 模式）
```bash
cd worker
API_BASE=http://127.0.0.1:8787/api WORKER_TOKEN=dev-worker-secret WORKER_DRY_RUN=1 python3 worker.py
```

## 接入正式渲染管线
在 `pipeline_adapter.py` 的 `_render_real_video()` 中接入现有：
1. LLM 分镜与重点词提取
2. TTS / 克隆音色合成
3. Whisper 字幕时间戳对齐
4. Remotion / HyperFrames 纯数据驱动渲染（4 套模板）
5. FFmpeg BGM 压低 + 2-Pass `-16 LUFS` + 封面抽帧 + 上传 COS/OSS
