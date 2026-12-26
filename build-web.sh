#!/usr/bin/env bash
# Biên dịch mã nguồn web (React/Vite) thành app.html + assets/ để WebView chạy được.
set -euo pipefail
ROOT="$(cd "$(dirname "$0")" && pwd)"
WWW="$ROOT/app/src/main/assets/www"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# Build trong thư mục tạm để node_modules không bị đóng vào APK
cp -R "$WWW/." "$TMP/"
rm -rf "$TMP/app.html" "$TMP/assets"
cd "$TMP"
bun install --frozen-lockfile
bun run lint || echo "CẢNH BÁO: kiểm tra kiểu có lỗi"
bun run build -- --base=./

rm -rf "$WWW/assets" "$WWW/app.html"
cp -R dist/assets "$WWW/assets"
cp dist/index.html "$WWW/app.html"
echo "Đã build web vào $WWW/app.html"
