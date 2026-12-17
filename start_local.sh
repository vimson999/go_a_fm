#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
PORT="${PORT:-8787}"

echo "[go_a_fm] Starting API & Web server on http://127.0.0.1:${PORT} ..."
(
  cd "${ROOT_DIR}/server"
  PORT="${PORT}" npm start
) &
SERVER_PID=$!

cleanup() {
  echo ""
  echo "[go_a_fm] Stopping server (PID ${SERVER_PID})..."
  kill "${SERVER_PID}" >/dev/null 2>&1 || true
}
trap cleanup EXIT INT TERM

sleep 2
echo "[go_a_fm] Starting real AI render worker (DeepSeek + Doubao TTS + Remotion 9:16)..."
echo "[go_a_fm] Open browser at: http://127.0.0.1:${PORT}"
cd "${ROOT_DIR}/worker"
API_BASE="http://127.0.0.1:${PORT}/api" python3 worker.py
