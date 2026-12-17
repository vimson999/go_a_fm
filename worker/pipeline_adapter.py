"""Real AI video generation pipeline adapter for go_a_fm (Education v0.1).

Pipeline:
  1. DeepSeek semantic storyboarding -> scenes + 3 publish titles (with deterministic fallback)
  2. Doubao TTS (seed-tts-2.0 uranus_bigtts) with word-level timestamps -> chunks + cues
  3. FFmpeg 2-Pass EBU R128 (-16.0 LUFS / TP=-1.2 dBTP) audio normalization
  4. Remotion 9:16 (1080x1920) render (EduKnowledgeCards / IpPhotoTalk) + cover JPG
  5. Publish MP4/JPG to server/data/outputs/<task_id>/ and clean temporary work_jobs
"""

from __future__ import annotations

import base64
import json
import os
import re
import shutil
import subprocess
import time
import urllib.request
import uuid
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple

PROJECT_ROOT = Path(__file__).resolve().parent.parent
RENDERER_DIR = PROJECT_ROOT / "renderer"
SERVER_DATA_DIR = PROJECT_ROOT / "server" / "data"
UPLOADS_DIR = SERVER_DATA_DIR / "uploads"
OUTPUTS_DIR = SERVER_DATA_DIR / "outputs"
WORK_JOBS_DIR = PROJECT_ROOT / "worker" / "work_jobs"

FALLBACK_ENV_FILES = [
    PROJECT_ROOT / ".env",
    PROJECT_ROOT / "server" / ".env",
    Path("/Users/v9/Documents/3---work/06---dev---python/dig_ytb/dig_ytb_channel/.env"),
]

VOICE_MAP: Dict[str, str] = {
    "zh_female_warm": "zh_female_mizai_uranus_bigtts",
    "zh_female_clear": "zh_female_qingchezizi_uranus_bigtts",
    "zh_male_story": "zh_male_liufei_uranus_bigtts",
    "zh_male_finance": "zh_male_dayi_uranus_bigtts",
}

ALLOWED_TTS_ENDPOINT = "https://openspeech.bytedance.com/api/v3/tts/unidirectional"
DEEPSEEK_ENDPOINT = "https://api.deepseek.com/chat/completions"


@dataclass
class RenderOutput:
    actual_seconds: int
    video_url: str
    cover_url: str
    publish_titles: List[str]


ProgressCallback = Callable[[str, int, str], None]


def _load_runtime_env() -> Dict[str, str]:
    """Load required keys from process env first, falling back to local .env files without logging secrets."""
    env = dict(os.environ)
    needed = {"DOUBAO_TTS_API_KEY", "DEEPSEEK_API_KEY"}
    if needed.issubset({k for k in needed if env.get(k)}):
        return env

    candidates = []
    if env.get("AUTO_FILM_ENV_FILE"):
        candidates.append(Path(env["AUTO_FILM_ENV_FILE"]))
    candidates.extend(FALLBACK_ENV_FILES)

    for path in candidates:
        if not path.is_file():
            continue
        for raw_line in path.read_text(encoding="utf-8", errors="ignore").splitlines():
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            k = k.strip()
            v = v.strip().strip('"').strip("'")
            if k and not env.get(k):
                env[k] = v
    return env


def _ffprobe_duration(media_path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(media_path),
        ],
        text=True,
    ).strip()
    return float(out)


def _split_script_for_tts(text: str, max_chars: int = 220) -> List[str]:
    cleaned = re.sub(r"\s+", " ", text).strip()
    sentences = [s.strip() for s in re.split(r"(?<=[。！？!?；;\n])", cleaned) if s.strip()]
    chunks: List[str] = []
    buf = ""
    for sent in sentences:
        if len(sent) > max_chars:
            if buf:
                chunks.append(buf)
                buf = ""
            for i in range(0, len(sent), max_chars):
                chunks.append(sent[i : i + max_chars])
            continue
        if buf and len(buf) + len(sent) > max_chars:
            chunks.append(buf)
            buf = ""
        buf += sent
    if buf:
        chunks.append(buf)
    return chunks or [cleaned]


def _synthesize_doubao_chunk(
    text: str,
    speaker: str,
    speed: float,
    api_key: str,
    out_mp3: Path,
) -> Tuple[float, List[Dict[str, Any]]]:
    speech_rate = max(-50, min(100, round((speed - 1.0) * 100)))
    payload = {
        "user": {"uid": "go_a_fm_edu"},
        "req_params": {
            "text": text,
            "speaker": speaker,
            "audio_params": {
                "format": "mp3",
                "sample_rate": 24000,
                "speech_rate": speech_rate,
                "enable_subtitle": True,
            },
        },
    }
    req = urllib.request.Request(
        ALLOWED_TTS_ENDPOINT,
        data=json.dumps(payload).encode("utf-8"),
        method="POST",
        headers={
            "Content-Type": "application/json",
            "X-Api-Key": api_key,
            "X-Api-Resource-Id": "seed-tts-2.0",
            "X-Api-Request-Id": str(uuid.uuid4()),
        },
    )
    # Bypass local proxy for direct domestic Volcengine endpoint reliability
    opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
    with opener.open(req, timeout=45) as resp:
        raw_lines = resp.read().decode("utf-8")

    audio_chunks: List[bytes] = []
    words: List[Dict[str, Any]] = []
    for line in raw_lines.splitlines():
        line = line.strip()
        if not line:
            continue
        obj = json.loads(line)
        code = obj.get("code", 0)
        if code == 20000000:
            break
        if code != 0:
            raise RuntimeError(f"Doubao TTS error code={code}: {obj.get('message', '')}")
        if obj.get("data"):
            audio_chunks.append(base64.b64decode(obj["data"]))
        sentence = obj.get("sentence") or {}
        for w in sentence.get("words") or []:
            words.append(
                {
                    "text": w.get("word", ""),
                    "start": float(w.get("startTime", 0.0)),
                    "end": float(w.get("endTime", 0.0)),
                }
            )

    if not audio_chunks:
        raise RuntimeError("Doubao TTS returned empty audio stream")

    out_mp3.write_bytes(b"".join(audio_chunks))
    duration = _ffprobe_duration(out_mp3)
    return duration, words


def _synthesize_full_audio(
    script_text: str,
    voice_id: str,
    speech_rate: float,
    job_dir: Path,
    api_key: str,
) -> Tuple[Path, float, List[Dict[str, Any]]]:
    speaker = VOICE_MAP.get(voice_id, VOICE_MAP["zh_female_warm"])
    chunks = _split_script_for_tts(script_text, max_chars=220)
    part_paths: List[Path] = []
    all_words: List[Dict[str, Any]] = []
    offset_sec = 0.0

    for idx, chunk_text in enumerate(chunks):
        part_mp3 = job_dir / f"tts_part_{idx:02d}.mp3"
        dur, words = _synthesize_doubao_chunk(chunk_text, speaker, speech_rate, api_key, part_mp3)
        part_paths.append(part_mp3)
        if words:
            for w in words:
                all_words.append(
                    {
                        "text": w["text"],
                        "start": round(offset_sec + w["start"], 3),
                        "end": round(offset_sec + w["end"], 3),
                    }
                )
        else:
            # Proportional fallback if a specific chunk returned no word timestamps
            chars = list(chunk_text)
            step = dur / max(1, len(chars))
            for ci, ch in enumerate(chars):
                all_words.append(
                    {
                        "text": ch,
                        "start": round(offset_sec + ci * step, 3),
                        "end": round(offset_sec + (ci + 1) * step, 3),
                    }
                )
        offset_sec += dur

    concat_list = job_dir / "concat.txt"
    concat_list.write_text("\n".join(f"file '{p.name}'" for p in part_paths), encoding="utf-8")
    raw_wav = job_dir / "voice_raw.wav"
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-f",
            "concat",
            "-safe",
            "0",
            "-i",
            str(concat_list),
            "-ar",
            "48000",
            "-ac",
            "2",
            str(raw_wav),
        ],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )

    # 2-Pass EBU R128 normalization (-16.0 LUFS / -1.2 dBTP)
    norm_wav = job_dir / "audio_norm.wav"
    pass1 = subprocess.run(
        [
            "ffmpeg",
            "-hide_banner",
            "-i",
            str(raw_wav),
            "-af",
            "loudnorm=I=-16.0:TP=-1.2:LRA=7.0:print_format=json",
            "-f",
            "null",
            "-",
        ],
        capture_output=True,
        text=True,
    )
    match = re.search(r'\{\s*"input_i"\s*:[\s\S]*?\}', pass1.stderr or "")
    if match:
        m = json.loads(match.group(0))
        af = (
            f"loudnorm=I=-16.0:TP=-1.2:LRA=7.0:linear=true:"
            f"measured_I={m['input_i']}:measured_TP={m['input_tp']}:"
            f"measured_LRA={m['input_lra']}:measured_thresh={m['input_thresh']}:"
            f"offset={m['target_offset']}"
        )
    else:
        af = "loudnorm=I=-16.0:TP=-1.2:LRA=7.0"

    subprocess.run(
        ["ffmpeg", "-y", "-i", str(raw_wav), "-af", af, "-ar", "48000", "-ac", "2", str(norm_wav)],
        check=True,
        stdout=subprocess.DEVNULL,
        stderr=subprocess.DEVNULL,
    )
    total_dur = _ffprobe_duration(norm_wav)
    return norm_wav, total_dur, all_words


def _words_to_cues(words: List[Dict[str, Any]], total_dur: float) -> List[Dict[str, Any]]:
    """Group word-level timestamps into crisp 8~16 char subtitle clauses."""
    cues: List[Dict[str, Any]] = []
    buf_text = ""
    buf_start: Optional[float] = None
    buf_end = 0.0
    punct = set("，。！？；：、,.!?;:")

    def flush() -> None:
        nonlocal buf_text, buf_start, buf_end
        cleaned = buf_text.strip()
        cleaned = re.sub(r"^[，。！？；：、,.!?;:]+", "", cleaned)
        cleaned = re.sub(r"[，。；：、,;]+$", "", cleaned)
        if cleaned and buf_start is not None:
            # Pick a 2-5 char highlight token when possible
            tokens = re.findall(r"[\u4e00-\u9fffA-Za-z0-9πr²]+", cleaned)
            hi = max(tokens, key=len) if tokens else ""
            cues.append(
                {
                    "id": len(cues) + 1,
                    "startSec": round(buf_start, 3),
                    "endSec": round(max(buf_start + 0.25, buf_end), 3),
                    "text": cleaned,
                    "highlight": hi[:6] if len(hi) >= 2 else "",
                }
            )
        buf_text = ""
        buf_start = None

    for idx, w in enumerate(words):
        t = str(w.get("text") or "")
        if not t:
            continue
        if buf_start is None:
            buf_start = float(w["start"])
        buf_text += t
        buf_end = float(w["end"])
        has_punct = any(c in punct for c in t)
        plain_len = len(re.sub(r"[，。！？；：、,.!?;:\s]", "", buf_text))
        next_word = str(words[idx + 1].get("text") or "") if idx + 1 < len(words) else ""
        # Avoid breaking right before a trailing particle like 的/了/地/着
        next_is_particle = next_word in {"的", "了", "地", "得", "着", "吗", "呢", "吧"}
        if (has_punct and plain_len >= 5) or (plain_len >= 17 and not next_is_particle) or plain_len >= 20:
            flush()

    flush()
    if cues:
        cues[-1]["endSec"] = round(max(cues[-1]["endSec"], total_dur), 3)
    return cues


def _fallback_storyboard(script_text: str, title: str) -> Dict[str, Any]:
    sents = [s.strip() for s in re.split(r"[。！？!?\n]+", script_text) if len(s.strip()) >= 6]
    if not sents:
        sents = [script_text.strip()]
    layouts = ["hook_title", "formula_derive", "compare_vs", "bullet_cards", "takeaway_summary"]
    n_scenes = min(5, max(3, len(sents)))
    step = max(1, len(sents) // n_scenes)
    scenes = []
    for i in range(n_scenes):
        group = sents[i * step : (i + 1) * step if i < n_scenes - 1 else len(sents)]
        head = (group[0] if group else title)[:22]
        scenes.append(
            {
                "layoutType": layouts[i % len(layouts)],
                "kicker": ["开篇看点", "核心拆解", "对比避坑", "关键步骤", "结论总结"][i % 5],
                "headline": head,
                "keyword": head[:5],
                "subline": group[-1][:34] if group else "",
                "points": [g[:26] for g in group[:3]],
                "anchorQuote": (group[0] if group else "")[:10],
            }
        )
    seed = (sents[0] if sents else title)[:16]
    return {
        "title": title or seed,
        "publishTitles": [
            f"建议收藏｜{seed}，三步一次讲透",
            f"很多家长和同学都踩过坑：{seed}",
            f"1分钟教研笔记：{seed}",
        ],
        "scenes": scenes,
    }


def _plan_with_deepseek(script_text: str, title: str, api_key: str) -> Dict[str, Any]:
    if not api_key:
        return _fallback_storyboard(script_text, title)

    prompt = (
        "你是资深中国教研短视频导演。请把下面口播文案拆分成 4~6 幕竖屏教研可视化分镜，并生成 3 条爆款视频号/抖音标题。\n"
        "严格返回 JSON 对象，字段如下：\n"
        '{"title":"精炼主标题(<=18字)","publishTitles":["标题1","标题2","标题3"],"scenes":[{"layoutType":"hook_title|formula_derive|compare_vs|bullet_cards|takeaway_summary","kicker":"4字内小标签","headline":"幕大标题(<=18字)","keyword":"2~6字核心词","subline":"一句话补充(<=28字)","points":["要点1(<=22字)","要点2","要点3"],"formulaResult":"仅formula_derive填结论公式如S=πr²","wrongLabel":"仅compare_vs填如常见误区","wrongItems":["误区1"],"rightLabel":"仅compare_vs填如正确做法","rightItems":["做法1"],"anchorQuote":"该幕对应的口播原句前8~12字"}]}\n'
        "注意：第1幕固定 hook_title，最后一幕用 takeaway_summary；中间根据内容灵活选用 formula_derive / compare_vs / bullet_cards；所有文字必须提炼自原文，禁止编造。\n\n"
        f"参考标题：{title}\n口播原文：\n{script_text}"
    )

    body = {
        "model": "deepseek-chat",
        "messages": [{"role": "user", "content": prompt}],
        "response_format": {"type": "json_object"},
        "temperature": 0.3,
    }
    try:
        req = urllib.request.Request(
            DEEPSEEK_ENDPOINT,
            data=json.dumps(body).encode("utf-8"),
            method="POST",
            headers={
                "Content-Type": "application/json",
                "Authorization": f"Bearer {api_key}",
            },
        )
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        content = data["choices"][0]["message"]["content"]
        parsed = json.loads(content)
        if isinstance(parsed.get("scenes"), list) and len(parsed["scenes"]) >= 2:
            return parsed
    except Exception:
        pass
    return _fallback_storyboard(script_text, title)


def _align_scenes_to_cues(
    raw_scenes: List[Dict[str, Any]],
    cues: List[Dict[str, Any]],
    total_dur: float,
) -> List[Dict[str, Any]]:
    """Anchor each scene's startSec to matching spoken cue timestamps monotonically."""
    n = len(raw_scenes)
    if n == 0:
        return []

    starts: List[float] = [0.0]
    last_cue_idx = 0

    for i in range(1, n):
        anchor = re.sub(r"[^\u4e00-\u9fffA-Za-z0-9]", "", str(raw_scenes[i].get("anchorQuote") or ""))[:8]
        matched_idx = None
        if len(anchor) >= 3 and cues:
            probe = anchor[:4]
            for ci in range(last_cue_idx + 1, len(cues)):
                clean_cue = re.sub(r"[^\u4e00-\u9fffA-Za-z0-9]", "", cues[ci]["text"])
                if probe in clean_cue:
                    matched_idx = ci
                    break
        if matched_idx is not None:
            last_cue_idx = matched_idx
            starts.append(float(cues[matched_idx]["startSec"]))
        else:
            # Even interpolation between last known start and total_dur
            prev = starts[-1]
            remaining_scenes = n - i
            est = prev + max(2.5, (total_dur - prev) / (remaining_scenes + 1))
            starts.append(round(min(total_dur - 1.5, est), 3))

    aligned: List[Dict[str, Any]] = []
    for i, sc in enumerate(raw_scenes):
        start_sec = round(starts[i], 3)
        end_sec = round(starts[i + 1], 3) if i + 1 < n else round(total_dur, 3)
        if end_sec <= start_sec + 0.8:
            end_sec = round(min(total_dur, start_sec + 2.0), 3)
        aligned.append(
            {
                "id": f"scene_{i + 1:02d}",
                "startSec": start_sec,
                "endSec": end_sec,
                "layoutType": sc.get("layoutType") or "bullet_cards",
                "kicker": str(sc.get("kicker") or f"第{i + 1}步")[:10],
                "headline": str(sc.get("headline") or "核心要点")[:28],
                "keyword": str(sc.get("keyword") or "")[:12],
                "subline": str(sc.get("subline") or "")[:45],
                "points": [str(p)[:34] for p in (sc.get("points") or [])[:4]],
                "formulaResult": str(sc.get("formulaResult") or "")[:24],
                "wrongLabel": str(sc.get("wrongLabel") or "常见误区")[:12],
                "wrongItems": [str(x)[:30] for x in (sc.get("wrongItems") or [])[:3]],
                "rightLabel": str(sc.get("rightLabel") or "正确做法")[:12],
                "rightItems": [str(x)[:30] for x in (sc.get("rightItems") or [])[:3]],
            }
        )
    return aligned


def _cleanup_old_work_jobs(max_age_days: int = 7) -> None:
    if not WORK_JOBS_DIR.exists():
        return
    cutoff = time.time() - max_age_days * 86400
    for entry in WORK_JOBS_DIR.iterdir():
        if entry.is_dir():
            try:
                if entry.stat().st_mtime < cutoff:
                    shutil.rmtree(entry, ignore_errors=True)
            except OSError:
                pass


def render_task_video(task: Dict[str, Any], report_progress: ProgressCallback) -> RenderOutput:
    if os.environ.get("WORKER_DRY_RUN", "0") == "1":
        return _render_dry_run(task, report_progress)
    return _render_real_video(task, report_progress)


def _render_dry_run(task: Dict[str, Any], report_progress: ProgressCallback) -> RenderOutput:
    report_progress("scripting", 25, "智能语义分镜与重点词提取中")
    time.sleep(0.4)
    report_progress("scripting", 45, "AI 配音合成与气口字幕对齐中")
    time.sleep(0.4)
    report_progress("rendering", 75, f"套用模板渲染成片中 ({task.get('style_id')})")
    time.sleep(0.4)
    report_progress("rendering", 92, "2-Pass -16 LUFS 混音与定稿中")
    time.sleep(0.3)

    estimated = int(task.get("estimated_seconds") or 60)
    actual_seconds = max(15, int(estimated * 0.85))
    title = str(task.get("title") or "短视频作品")
    return RenderOutput(
        actual_seconds=actual_seconds,
        video_url=f"https://example.com/mock/{task['id']}.mp4",
        cover_url=f"https://example.com/mock/{task['id']}.jpg",
        publish_titles=[
            f"建议收藏｜{title}",
            f"1分钟讲透：{title}",
            f"很多人还不知道！{title}",
        ],
    )


def _render_real_video(task: Dict[str, Any], report_progress: ProgressCallback) -> RenderOutput:
    env = _load_runtime_env()
    doubao_key = env.get("DOUBAO_TTS_API_KEY", "")
    deepseek_key = env.get("DEEPSEEK_API_KEY", "")
    if not doubao_key:
        raise RuntimeError("缺少 DOUBAO_TTS_API_KEY，无法执行真实语音合成")

    task_id = str(task["id"])
    script_text = str(task["script_text"]).strip()
    title = str(task.get("title") or "教研口播视频").strip()
    style_id = "ip_photo_talk" if task.get("style_id") == "ip_photo_talk" else "structured_ppt"
    voice_id = str(task.get("voice_id") or "zh_female_warm")
    speech_rate = float(task.get("speech_rate") or 1.0)

    job_dir = WORK_JOBS_DIR / task_id
    job_dir.mkdir(parents=True, exist_ok=True)
    out_dir = OUTPUTS_DIR / task_id
    out_dir.mkdir(parents=True, exist_ok=True)

    try:
        # Step 1: Semantic Storyboarding
        report_progress("scripting", 22, "DeepSeek 教研语义分镜与标题提炼中")
        plan = _plan_with_deepseek(script_text, title, deepseek_key)
        resolved_title = str(plan.get("title") or title)[:30]
        publish_titles = [str(t) for t in (plan.get("publishTitles") or [])[:3]]

        # Step 2: Doubao TTS + Timestamps + Loudness Norm
        report_progress("scripting", 46, "豆包 TTS 合成与毫秒级字幕对齐中")
        norm_wav, total_dur, words = _synthesize_full_audio(
            script_text, voice_id, speech_rate, job_dir, doubao_key
        )
        cues = _words_to_cues(words, total_dur)
        aligned_scenes = _align_scenes_to_cues(plan.get("scenes") or [], cues, total_dur)

        # Stage uploaded IP photos into job_dir if present
        photo_files: List[str] = []
        raw_photos = json.loads(task.get("ip_photo_urls_json") or "[]")
        for idx, url in enumerate(raw_photos):
            if not isinstance(url, str):
                continue
            rel = url.lstrip("/")
            if rel.startswith("uploads/"):
                src_file = SERVER_DATA_DIR / rel
                if src_file.is_file():
                    dst_name = f"photo_{idx}{src_file.suffix.lower() or '.jpg'}"
                    shutil.copy2(src_file, job_dir / dst_name)
                    photo_files.append(dst_name)

        job_json = {
            "title": resolved_title,
            "styleId": style_id,
            "durationSec": round(total_dur, 3),
            "audioFile": norm_wav.name,
            "photoFiles": photo_files,
            "scenes": aligned_scenes,
            "cues": cues,
        }
        job_json_path = job_dir / "job.json"
        job_json_path.write_text(json.dumps(job_json, ensure_ascii=False, indent=2), encoding="utf-8")

        # Step 3: Remotion 9:16 Render + Cover
        report_progress("rendering", 72, "Remotion 9:16 竖屏渲染与混音压制中")
        out_mp4 = out_dir / "final.mp4"
        out_cover = out_dir / "cover.jpg"

        proc = subprocess.run(
            [
                "node",
                str(RENDERER_DIR / "render_job.mjs"),
                "--job",
                str(job_json_path),
                "--out",
                str(out_mp4),
                "--cover",
                str(out_cover),
            ],
            cwd=str(RENDERER_DIR),
            capture_output=True,
            text=True,
        )
        if proc.returncode != 0:
            err_tail = (proc.stderr or proc.stdout or "Remotion render failed")[-400:]
            raise RuntimeError(f"渲染失败：{err_tail}")

        report_progress("rendering", 95, "成片验收与按实长结算积分中")
        actual_seconds = max(1, round(_ffprobe_duration(out_mp4)))

        return RenderOutput(
            actual_seconds=actual_seconds,
            video_url=f"/outputs/{task_id}/final.mp4",
            cover_url=f"/outputs/{task_id}/cover.jpg",
            publish_titles=publish_titles,
        )
    finally:
        shutil.rmtree(job_dir, ignore_errors=True)
        _cleanup_old_work_jobs(7)
