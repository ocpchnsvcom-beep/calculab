# Hướng dẫn đóng gói APK cho VoiceStudio

Gói ZIP này đã bao gồm **đầy đủ 100% mã nguồn Android và các tài nguyên liên kết bắt buộc** (locales, tokens, brand logo, native C++ JNI cho OmniVoice/llama.cpp/LAME MP3, và Gradle wrapper) để build trực tiếp ra file `.apk`.

## Thông số cấu hình đã thiết lập

- **Tên ứng dụng**: `VoiceStudio`
- **Application ID**: `sh.voicestudio.mobile`
- **Phiên bản**: `0.6.4-beta.2` (versionCode: `6004002`)
- **Android SDK**: `minSdk 29` / `targetSdk 36` / `compileSdk 36`
- **NDK / CMake**: `27.1.12297006` / `3.22.1`
- **Kiến trúc CPU (ABI)**: `arm64-v8a, x86_64`
- **Biến thể build**: `assembleRelease` (R8 Minify: `false`)
- **Giao diện mặc định**: `dark` / Bảng màu `default`

---

## Cách 1: Build APK tự động trên GitHub Actions (Không cần cài Android Studio)

1. Tạo một repository mới trên GitHub (Public hoặc Private).
2. Giải nén file ZIP này và đẩy (push) toàn bộ lên nhánh `main`.
3. Vào tab **Actions** → chọn workflow **Build VoiceStudio Android APK** → bấm **Run workflow**.
4. Chờ quá trình biên dịch hoàn tất (~15-20 phút lần đầu cho native C++), tải file `.apk` ở mục **Artifacts**.

---

## Cách 2: Build APK trực tiếp trên máy tính (Windows 10/11, macOS, Linux)

### Yêu cầu môi trường
- **JDK 21** (Temurin 21 — không dùng JDK 24/27).
- **Android SDK** (Android Studio hoặc Command-line Tools) có cài `platforms;android-36`, `ndk;27.1.12297006`, `cmake;3.22.1`.
- **Python 3** và **Bash** (trên Windows dùng **Git Bash** đi kèm Git for Windows).

### Chạy lệnh build
- **Windows 10/11**: Nhấp đúp file `BUILD-APK-WINDOWS.bat` hoặc mở PowerShell/Git Bash tại thư mục giải nén:
  ```bat
  BUILD-APK-WINDOWS.bat
  ```
- **macOS / Linux**:
  ```bash
  chmod +x build-apk.sh
  ./build-apk.sh
  ```

File APK đầu ra nằm tại:
`mobile/android/app/build/outputs/apk/release/`

---

## Ký số Release Keystore (Tùy chọn khi phát hành Google Play)

Nếu bạn muốn ký bằng khóa riêng (thay vì debug key mặc định):
```bash
keytool -genkey -v -keystore voicestudio-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias voicestudio
```
Sau đó thiết lập biến môi trường trước khi chạy Gradle:
- `VOICESTUDIO_ANDROID_KEYSTORE=/duong/dan/voicestudio-release.jks`
- `VOICESTUDIO_ANDROID_KEYSTORE_PASSWORD=...`
- `VOICESTUDIO_ANDROID_KEY_ALIAS=voicestudio`
- `VOICESTUDIO_ANDROID_KEY_PASSWORD=...`
