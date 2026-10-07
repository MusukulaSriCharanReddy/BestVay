#!/usr/bin/env bash
# BestVay Unix / Git Bash / macOS / WSL Launcher
set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" >/dev/null 2>&1 && pwd)"
cd "$DIR"

if ! command -v node >/dev/null 2>&1; then
    echo "[ERROR] Node.js is not found in PATH. Please install Node.js v18+."
    exit 1
fi

node "$DIR/run.mjs" "$@"
