"""Async polling render worker for go_a_fm.

Pulls queued render tasks from the API server (no inbound public port required on your Mac/GPU node),
reports stage progress heartbeats, and submits final duration + CDN URLs to trigger credit settlement.
"""

from __future__ import annotations

import json
import os
import sys
import time
import urllib.error
import urllib.request
from typing import Any, Dict, Optional

from pipeline_adapter import render_task_video

API_BASE = os.environ.get("API_BASE", "http://127.0.0.1:8787/api").rstrip("/")
WORKER_TOKEN = os.environ.get("WORKER_TOKEN", "dev-worker-secret")
POLL_INTERVAL_SEC = float(os.environ.get("POLL_INTERVAL_SEC", "2.0"))


def api_post(path: str, payload: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    body = json.dumps(payload or {}).encode("utf-8")
    req = urllib.request.Request(
        f"{API_BASE}{path}",
        data=body,
        method="POST",
        headers={
            "Content-Type": "application/json",
            "X-Worker-Token": WORKER_TOKEN,
        },
    )
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.loads(resp.read().decode("utf-8"))


def run_once() -> bool:
    claimed = api_post("/worker/claim")
    task = claimed.get("task")
    if not task:
        return False

    task_id = task["id"]
    print(f"[worker] claimed task={task_id} style={task.get('style_id')} ratio={task.get('aspect_ratio')}")

    def report_progress(status: str, progress: int, stage_label: str) -> None:
        api_post(
            f"/worker/tasks/{task_id}/progress",
            {"status": status, "progress": progress, "stageLabel": stage_label},
        )

    try:
        output = render_task_video(task, report_progress)
        done = api_post(
            f"/worker/tasks/{task_id}/complete",
            {
                "actualSeconds": output.actual_seconds,
                "videoUrl": output.video_url,
                "coverUrl": output.cover_url,
                "publishTitles": output.publish_titles,
            },
        )
        t = done.get("task", {})
        print(
            f"[worker] completed task={task_id} actual={t.get('actual_seconds')}s "
            f"charged={t.get('actual_credits')} refunded={t.get('refunded_credits')}"
        )
    except Exception as exc:  # noqa: BLE001
        print(f"[worker] failed task={task_id}: {exc}", file=sys.stderr)
        api_post(f"/worker/tasks/{task_id}/fail", {"errorMessage": str(exc)})

    return True


def main() -> None:
    single_shot = "--once" in sys.argv
    print(f"[worker] starting polling loop -> {API_BASE} (dry_run={os.environ.get('WORKER_DRY_RUN', '0')})")
    while True:
        try:
            did_work = run_once()
            if single_shot:
                break
            if not did_work:
                time.sleep(POLL_INTERVAL_SEC)
        except urllib.error.URLError as err:
            print(f"[worker] API unreachable: {err}", file=sys.stderr)
            if single_shot:
                sys.exit(1)
            time.sleep(POLL_INTERVAL_SEC * 2)
        except KeyboardInterrupt:
            print("\n[worker] stopped.")
            break


if __name__ == "__main__":
    main()
