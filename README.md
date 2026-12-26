# calculab apk source — Dự án Android APK (Tạo bởi APKForge Studio)

- **Package ID:** `com.apkforge.calculabapksource`
- **Phiên bản:** `1.0.0` (Version Code `1`)
- **Android SDK:** Min SDK 24 · Target SDK 35
- **Chế độ nguồn:** WebViewAssetLoader (Offline Bundle trong app/src/main/assets/www)

> **Lưu ý:** phần web phải được build trước (`bash build-web.sh`, cần Node 22 và Bun). GitHub Actions tự làm bước này. Nếu dùng Android Studio, hãy chạy lệnh đó trước khi build APK.

## Cách 1: Build APK tự động trên Cloud bằng GitHub Actions (Không cần cài Android Studio)

1. Tạo một repository mới trên GitHub và tải toàn bộ các file trong gói ZIP này lên nhánh `main`.
2. Vào tab **Actions** trên GitHub -> chọn workflow **Build Android APK**.
3. Sau khoảng 2 phút, tải file `.apk` cài đặt trực tiếp cho điện thoại Android ở mục **Artifacts**.

## Cách 2: Build trực tiếp bằng Android Studio

1. Mở **Android Studio** -> chọn **Open** -> trỏ đến thư mục đã giải nén này.
2. Đợi Gradle đồng bộ tự động (JDK 17).
3. Chọn **Build > Build Bundle(s) / APK(s) > Build APK(s)**.

## Tạo Keystore ký số phát hành Google Play

```bash
keytool -genkey -v -keystore release.keystore \
  -alias release-key \
  -keyalg RSA -keysize 2048 \
  -validity 9125 \
  -dname "CN=APKForge Studio, O=APKForge Studio, C=VN"
```

Sau đó đặt các biến môi trường `KEYSTORE_FILE`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD` trước khi chạy `gradle assembleRelease`.
