#!/usr/bin/env bash
# 云水堂 · 冒烟测试（本地 / 任意 CI 可用）
# 用法：bash scripts/smoke.sh [端口]
# 检查：语法 → 启动 → /api/regions → /api/hall → 首页 → 真实 WebSocket 握手
set -euo pipefail

PORT="${1:-8931}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT"

echo "— 语法检查"
node --check server.js

echo "— 启动服务 (端口 $PORT)"
PORT="$PORT" node server.js > /tmp/yst-smoke.log 2>&1 &
SRV=$!
cleanup() { kill "$SRV" 2>/dev/null || true; }
trap cleanup EXIT

for _ in $(seq 1 40); do
  if curl -sf "http://127.0.0.1:$PORT/api/regions" >/dev/null; then break; fi
  sleep 0.3
done

echo "— 区域表"
curl -s "http://127.0.0.1:$PORT/api/regions"; echo

echo "— 堂况（广东省堂）"
curl -s "http://127.0.0.1:$PORT/api/hall?region=guangdong&room=lianhua"; echo

echo "— 首页"
curl -s -o /dev/null -w "index %{http_code}\n" "http://127.0.0.1:$PORT/"

echo "— WebSocket 握手"
PORT="$PORT" node -e '
const WebSocket = require("ws");
const port = process.env.PORT;
const ws = new WebSocket(`ws://127.0.0.1:${port}/ws?region=guangdong&room=lianhua`);
const t = setTimeout(() => { console.error("握手超时"); process.exit(1); }, 5000);
ws.on("message", (m) => {
  const msg = JSON.parse(m);
  if (msg.t === "init") {
    console.log(`init ok: region=${msg.region} room=${msg.room} instance=${msg.instance} name=${msg.name}`);
    clearTimeout(t); ws.close(); process.exit(0);
  }
});
ws.on("error", (e) => { console.error(e.message); process.exit(1); });
'

echo "✅ 冒烟通过"
