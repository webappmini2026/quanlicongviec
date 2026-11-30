# HƯỚNG DẪN TRIỂN KHAI MY TASK (GOOGLE SHEETS + APPS SCRIPT + PWA + ANDROID APK)

## BƯỚC 1: TẠO GOOGLE SHEETS
1. Truy cập Google Drive cá nhân (https://drive.google.com) bằng tài khoản Google của bạn.
2. Nhấn **Mới (New) -> Google Trang tính (Google Sheets) -> Bảng tính trống**.
3. Đặt tên file là: `MY_TASK_DATABASE` (không chia sẻ công khai file này để bảo mật dữ liệu cá nhân).

## BƯỚC 2: TẠO GOOGLE APPS SCRIPT
1. Tại Google Sheets vừa tạo, mở menu **Tiện ích mở rộng (Extensions) -> Apps Script**.
2. Đổi tên dự án Apps Script thành `MY_TASK_API`.
3. Kiểm tra múi giờ trong phần **Cài đặt dự án (Project Settings)**: chọn `(GMT+07:00) Hồ Chí Minh (Asia/Ho_Chi_Minh)`.

## BƯỚC 3: CÀI ĐẶT TOÀN BỘ MÃ NGUỒN BACKEND
Tạo lần lượt 7 tệp mã nguồn trong trình soạn thảo Apps Script (tương ứng thư mục `gas-backend/`):
1. `Config.gs` (dán nội dung tệp `gas-backend/Config.gs`)
2. `Database.gs` (dán nội dung tệp `gas-backend/Database.gs`)
3. `TaskService.gs` (dán nội dung tệp `gas-backend/TaskService.gs`)
4. `ReminderService.gs` (dán nội dung tệp `gas-backend/ReminderService.gs`)
5. `StatisticsService.gs` (dán nội dung tệp `gas-backend/StatisticsService.gs`)
6. `ExportService.gs` (dán nội dung tệp `gas-backend/ExportService.gs`)
7. `Code.gs` (thay thế tệp mặc định bằng nội dung `gas-backend/Code.gs`)

Sau đó:
- Chọn hàm **`initializeDatabase`** trên thanh công cụ và nhấn **Chạy (Run)**.
- Cấp quyền truy cập Google Sheets, Drive và MailApp khi Google hỏi.
- Xem **Nhật ký thực thi (Execution Log)** để lấy giá trị `apiToken` được tự động sinh (hoặc vào **Cài đặt dự án -> Thuộc tính tập lệnh (Script Properties)** để xem `API_SECRET_TOKEN`).
- Để bật nhắc nhở Email tự động hàng ngày: chọn hàm **`setupReminderTrigger`** và nhấn **Chạy (Run)** 1 lần.

## BƯỚC 4: TRIỂN KHAI APPS SCRIPT THÀNH WEB APP
1. Nhấn **Triển khai (Deploy) -> Tùy chọn triển khai mới (New deployment)**.
2. Chọn loại: **Ứng dụng web (Web app)**.
3. **Thực thi dưới tên (Execute as)**: `Tôi (Me)`.
4. **Người có quyền truy cập (Who has access)**: `Bất kỳ ai (Anyone)` (API được bảo vệ bằng `API_SECRET_TOKEN` kiểm tra ở máy chủ).
5. Nhấn **Triển khai (Deploy)** và sao chép **URL ứng dụng web** (`https://script.google.com/macros/s/.../exec`).

## BƯỚC 5: CẤU HÌNH URL API TRONG ỨNG DỤNG
1. Mở ứng dụng **MY TASK** -> chọn tab **Cá nhân** ở thanh điều hướng dưới màn hình.
2. Mở mục **Kết nối Google Sheets (Apps Script)**.
3. Dán **URL Web App** và **Mã xác thực (API_SECRET_TOKEN)** vừa tạo ở Bước 3-4.
4. Nhấn **Kiểm tra & Lưu kết nối**. Từ lúc này mọi thao tác Thêm/Sửa/Xóa công việc, Ghi chú, Lịch, Thống kê đều đồng bộ trực tiếp lên Google Sheets thật.

## BƯỚC 6: CHẠY THỬ ỨNG DỤNG TRÊN TRÌNH DUYỆT ĐIỆN THOẠI
1. Mở URL ứng dụng bằng Chrome trên điện thoại Android (qua HTTPS).
2. Kiểm tra thao tác thêm công việc, kéo thanh tiến độ, xem lịch, xem thống kê, xuất Excel/PDF và tải lại trang để xác nhận dữ liệu lưu bền vững.

## BƯỚC 7: CẤU HÌNH PWA
1. Ứng dụng đã tích hợp sẵn `manifest.json`, `service-worker.js`, `vite-plugin-pwa` và bộ icon chuẩn Android (`192x192`, `512x512`, `maskable`).
2. Trên Chrome Android, nhấn **Cài đặt ứng dụng MY TASK** ngay trong tab **Cá nhân** hoặc từ menu trình duyệt **Thêm vào màn hình chính**.

## BƯỚC 8: SỬ DỤNG CAPACITOR ĐỂ TẠO DỰ ÁN ANDROID
Chạy các lệnh sau trên máy tính đã cài Node.js 20+ và Java JDK 17+:
```bash
npm install
npm install @capacitor/core @capacitor/cli @capacitor/android
npm run build
npx cap add android
npx cap sync android
```
Tệp `capacitor.config.json` đã được cấu hình sẵn với:
- `appId`: `com.mytask.personal`
- `appName`: `MY TASK`
- `webDir`: `dist`
- `androidScheme`: `https`

## BƯỚC 9: MỞ DỰ ÁN BẰNG ANDROID STUDIO
```bash
npx cap open android
```
Hoặc mở trực tiếp thư mục `android/` bằng Android Studio. Đợi Gradle đồng bộ xong.
- Thay biểu tượng ứng dụng bằng công cụ **Image Asset Studio** (Right-click `app/res` -> **New -> Image Asset**) dùng tệp `public/pwa-512x512.png`.
- Kiểm tra quyền Internet trong `android/app/src/main/AndroidManifest.xml`:
  `<uses-permission android:name="android.permission.INTERNET" />`
  `<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />`

## BƯỚC 10: BUILD APK (DEBUG & RELEASE)
1. **Build APK Debug (cài thử nhanh)**:
   - Menu **Build -> Build Bundle(s) / APK(s) -> Build APK(s)**.
   - Tệp APK nằm tại `android/app/build/outputs/apk/debug/app-debug.apk`.
2. **Build APK Release & Ký số APK**:
   - Tạo keystore:
     ```bash
     keytool -genkey -v -keystore mytask-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias mytask
     ```
   - Trong Android Studio: **Build -> Generate Signed Bundle / APK -> APK -> Next**.
   - Chọn tệp `mytask-release.jks`, nhập mật khẩu keystore & alias `mytask`.
   - Chọn **release**, bật cả **V1 (Jar Signature)** và **V2 (Full APK Signature)** -> **Finish**.
   - Tệp APK hoàn chỉnh nằm tại `android/app/build/outputs/apk/release/app-release.apk`.

## BƯỚC 11: CÀI ĐẶT VÀ KIỂM TRA TRÊN ĐIỆN THOẠI ANDROID
1. Chép `app-release.apk` sang điện thoại Android hoặc cài qua `adb install android/app/build/outputs/apk/release/app-release.apk`.
2. Bật **Cài đặt ứng dụng từ nguồn không xác định** nếu cài trực tiếp qua tệp APK.
3. Mở **MY TASK**, kiểm tra kết nối HTTPS với Google Apps Script, kiểm tra thông báo khi tắt Wi-Fi/4G và nút tải lại dữ liệu.
