#!/bin/bash
HERE="$(cd "$(dirname "$0")" && pwd)"
exec "$HERE/Game/_launcher/start-local.sh" "$HERE/Game" 8792 "" "Винтовые v33"
