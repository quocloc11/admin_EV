#!/usr/bin/env bash
set -euo pipefail

if [[ -z "${EV_APP_DIR:-}" ]]; then
  EV_APP_DIR="$(mktemp -d)"
  trap 'rm -rf -- "$EV_APP_DIR"' EXIT
  git clone --depth 1 --branch fix/charger-waiting-state https://github.com/quocloc11/Do_ap_App.git "$EV_APP_DIR"
  npm --prefix "$EV_APP_DIR" ci --legacy-peer-deps
fi

export EV_APP_DIR
export VITE_API_URL=/api
export EXPO_PUBLIC_API_URL=/api
npm run build:platform
test -f dist/app/index.html
