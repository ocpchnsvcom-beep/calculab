# Hướng dẫn đóng gói CalcuLab thành Android APK (100% thuần client — không cần server)

Ứng dụng **CalcuLab** đã được lược bỏ hoàn toàn phần AI server để chạy **100% độc lập trên thiết bị Android** (máy tính khoa học, lập trình, đồ thị trực quan, lịch sử, xuất PDF, chế độ tối, đa ngôn ngữ và đồng bộ Firebase).

## Yêu cầu môi trường
- **Node.js** 20 trở lên
- **Android Studio** (đã cài Android SDK & JDK 17+)

## Các bước tạo file APK bằng Capacitor

1. **Giải nén file `calculab-apk-source.zip`** và mở Terminal tại thư mục dự án:
   ```bash
   npm install
   ```

2. **Biên dịch bản build tĩnh (`dist/`):**
   ```bash
   npm run build
   ```

3. **Cài Capacitor Android và tạo dự án Android:**
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npx cap add android
   npx cap sync android
   ```

4. **Xuất file APK:**
   - **Cách 1 (Android Studio):**
     ```bash
     npx cap open android
     ```
     Sau đó chọn **Build > Build Bundle(s) / APK(s) > Build APK(s)**.
   - **Cách 2 (Dòng lệnh Gradle):**
     ```bash
     cd android
     ./gradlew assembleDebug
     ```
     File APK xuất ra tại: `android/app/build/outputs/apk/debug/app-debug.apk`.

## Lưu ý
- Nút **Tải ZIP (APK)** trên giao diện web sẽ **tự động ẩn đi** khi ứng dụng chạy bên trong APK Android (Capacitor native).
- Toàn bộ tính năng tính toán khoa học, vẽ đồ thị, lịch sử cục bộ và xuất PDF hoạt động **offline hoàn toàn** không cần server riêng.
