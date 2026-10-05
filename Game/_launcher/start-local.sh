#!/bin/bash
set -u
if [ "$#" -lt 4 ]; then exit 2; fi
GAME="$1"
START_PORT="$2"
PATH_PART="$3"
TITLE="$4"
BASE="$(cd "$(dirname "$0")" && pwd)"
ARCH="$(uname -m)"
case "$ARCH" in
  arm64|aarch64) SERVER="$BASE/serve-mac-arm64" ;;
  x86_64|amd64) SERVER="$BASE/serve-mac-amd64" ;;
  *) SERVER="" ;;
esac
SAFE="$(printf '%s' "$TITLE" | tr ' /' '__')"
PORTFILE="${TMPDIR:-/tmp}/aka-gst-${SAFE}-$$.port"
PIDFILE="${TMPDIR:-/tmp}/aka-gst-${SAFE}.pid"
LOG="${TMPDIR:-/tmp}/aka-gst-${SAFE}.log"
rm -f "$PORTFILE"
if [ -f "$PIDFILE" ]; then
  OLD="$(cat "$PIDFILE" 2>/dev/null || true)"
  if [ -n "$OLD" ]; then kill "$OLD" 2>/dev/null || true; fi
  rm -f "$PIDFILE"
fi
start_bundled(){
  [ -n "$SERVER" ] && [ -f "$SERVER" ] || return 1
  chmod +x "$SERVER" 2>/dev/null || true
  xattr -d com.apple.quarantine "$SERVER" 2>/dev/null || true
  nohup "$SERVER" "$GAME" "$START_PORT" "$PORTFILE" >"$LOG" 2>&1 &
  echo $! > "$PIDFILE"
  return 0
}
start_python(){
  command -v python3 >/dev/null 2>&1 || return 1
  local p="$START_PORT"
  while [ "$p" -lt $((START_PORT+30)) ]; do
    nohup python3 -m http.server "$p" --bind 127.0.0.1 --directory "$GAME" >"$LOG" 2>&1 &
    local pid=$!
    sleep .15
    if kill -0 "$pid" 2>/dev/null; then echo "$pid" > "$PIDFILE"; printf '%s' "$p" > "$PORTFILE"; return 0; fi
    p=$((p+1))
  done
  return 1
}
start_bundled || start_python || {
  osascript -e "display alert \"$TITLE\" message \"Не удалось запустить локальный сервер.\" as critical" 2>/dev/null || true
  exit 1
}
for _ in 1 2 3 4 5 6 7 8 9 10 11 12 13 14 15 16 17 18 19 20 21 22 23 24 25 26 27 28 29 30; do
  [ -s "$PORTFILE" ] && break
  sleep .1
done
if [ ! -s "$PORTFILE" ]; then
  # Bundled binary may have been blocked by local security; one clean Python fallback.
  if [ -f "$PIDFILE" ]; then kill "$(cat "$PIDFILE")" 2>/dev/null || true; fi
  rm -f "$PORTFILE"
  start_python || {
    osascript -e "display alert \"$TITLE\" message \"Локальный сервер не запустился. Правый клик по START → Открыть, затем повтори.\" as critical" 2>/dev/null || true
    exit 1
  }
fi
PORT="$(cat "$PORTFILE")"
URL="http://127.0.0.1:${PORT}/${PATH_PART}"
open "$URL"
printf '%s\n' "$TITLE: $URL"
