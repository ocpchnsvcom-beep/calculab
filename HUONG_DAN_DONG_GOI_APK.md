# Hướng dẫn đóng gói APK — Sổ Nổi Shipper

Gói ZIP này chứa **toàn bộ mã nguồn đầy đủ (không lược bỏ)** của ứng dụng **Sổ Nổi Shipper** (bao gồm bong bóng nổi bấm giữ mic giọng nói tiếng Việt, tự động tách thông tin khách/khu vực/số đơn/số tiền, đối soát app ngân hàng đưa dư nợ về 0đ, lịch sử theo ngày), cấu hình Capacitor và dự án Android gốc trong thư mục `android/`.

---

## Cách 1: Tự động tạo file `.apk` bằng GitHub Actions (Không cần cài Android Studio)

1. Giải nén file `so-noi-shipper-android-apk.zip`.
2. Tạo một kho lưu trữ (Repository) mới trên GitHub và tải toàn bộ thư mục vừa giải nén lên (bao gồm cả thư mục ẩn `.github/workflows/build-apk.yml`).
3. Vào tab **Actions** trên GitHub -> chọn workflow **Build Android APK (Sổ Nổi Shipper)** -> bấm **Run workflow**.
4. Chờ khoảng 2–3 phút build xong, bấm vào mục **Artifacts** để tải file **`SoNoiShipper-debug-apk`** (`app-debug.apk`) về điện thoại Android và cài đặt.

---

## Cách 2: Đóng gói `.apk` trên máy tính bằng Android Studio

### Yêu cầu
- Node.js 18 hoặc 20 trở lên
- Android Studio (kèm Android SDK 34 và JDK 17)

### Các bước thực hiện
Mở Terminal / Command Prompt tại thư mục vừa giải nén và chạy lần lượt:

```bash
# 1. Cài toàn bộ thư viện (React, Vite, Tailwind, Capacitor Android)
npm install

# 2. Build bản web production vào thư mục dist/
npm run build

# 3. Đồng bộ bản web + quyền Micro sang dự án Android
npx cap sync android

# 4. Mở dự án trong Android Studio
npx cap open android
```

Trong Android Studio:
- Đợi Gradle Sync chạy xong.
- Chọn menu **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
- File `.apk` thành phẩm nằm tại:
  `android/app/build/outputs/apk/debug/app-debug.apk`

---

## Cách 3: Đóng gói bằng dòng lệnh Gradle (không cần mở giao diện Android Studio)

Sau khi chạy `npm install && npm run build && npx cap sync android`:

```bash
cd android
gradle assembleDebug
```

File APK được xuất tại `android/app/build/outputs/apk/debug/app-debug.apk`.

---

## Quyền Android
- `RECORD_AUDIO`: ghi âm khi giữ bong bóng (dùng bộ nhận giọng nói của máy, cần có ứng dụng Google).
- `MODIFY_AUDIO_SETTINGS`, `VIBRATE`, `INTERNET`.

## Lưu ý
- Bong bóng chỉ nổi bên trong app.
- `android/app/sonoi-debug.keystore` là khóa ký cố định để cài đè không mất dữ liệu. Nên để kho GitHub ở chế độ riêng tư.
- Nếu máy đã cài bản ký bằng khóa khác, phải gỡ bản cũ một lần (mất sổ cũ).
