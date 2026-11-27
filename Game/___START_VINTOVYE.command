#!/bin/bash
HERE="$(cd "$(dirname "$0")" && pwd)"
exec "$HERE/_launcher/start-local.sh" "$HERE" 8792 "" "Винтовые v34"
