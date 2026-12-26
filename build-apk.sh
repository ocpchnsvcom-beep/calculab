#!/usr/bin/env bash
set -euo pipefail

echo "Building calculab apk source (com.apkforge.calculabapksource) v1.0.0..."
if ! command -v gradle >/dev/null 2>&1; then
  echo "Gradle chưa được cài đặt. Hãy mở thư mục này bằng Android Studio hoặc đẩy lên GitHub để tự động build APK bằng GitHub Actions."
  exit 1
fi

bash "$(dirname "$0")/build-web.sh"
gradle assembleDebug assembleRelease
echo "Hoàn tất! File APK nằm trong thư mục app/build/outputs/apk/"
