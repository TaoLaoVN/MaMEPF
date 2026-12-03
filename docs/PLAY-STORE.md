# Phát hành MaMEPF lên Google Play

## 1. Build bản phát hành

App phát hành là bản Kotlin + Jetpack Compose trong `android-native/` (bản Capacitor trong `frontend/android/` chỉ còn để tham khảo).

```powershell
cd android-native
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-17.0.20.101-hotspot"   # JDK 17-21; JDK 25 chưa dùng được với Kotlin
.\gradlew.bat testDebugUnitTest bundleRelease
```

Kết quả: `android-native/app/build/outputs/bundle/release/app-release.aab`.

Mỗi lần tải bản mới lên Play phải tăng `versionCode` trong `android-native/app/build.gradle.kts`
(hiện là 6 / 2.3.1; bản Capacitor cũ là 1).

Bảng tra tiêu chuẩn lấy từ `backend/standards_data` (dùng chung với bản web). Muốn kiểm tra bộ tính
khi sửa công thức TypeScript, sinh lại dữ liệu đối chiếu: `cd frontend && npx vite-node ../android-native/tools/gen-electrical-fixtures.ts`
và `gen-other-fixtures.ts`, rồi chạy lại test.

## 2. Khóa ký (upload key)

- Tệp `frontend/android/app/mamepf-upload.jks` và `keystore.properties` nằm cạnh nó (bản native đọc khóa từ đây)
  đã được `.gitignore`; **không commit**.
- **Sao lưu cả hai tệp** ra nơi an toàn (trình quản lý mật khẩu, ổ ngoài). Mất khóa thì
  phải xin Google đặt lại upload key.
- Khi tạo ứng dụng trên Play Console, chọn **Play App Signing** (mặc định). Google giữ khóa
  ký phân phối; khóa trong repo chỉ là khóa tải lên.

## 3. Các bước trên Play Console (người chủ tài khoản thực hiện)

1. Đăng ký tài khoản nhà phát triển (25 USD, một lần). Tài khoản cá nhân mới cần
   closed test với ít nhất 12 người thử trong 14 ngày liên tục trước khi mở production.
2. Tạo ứng dụng: tên **MaMEPF**, ngôn ngữ mặc định Tiếng Việt, loại App, miễn phí.
3. Tải `app-release.aab` lên track Internal testing để thử, sau đó Closed → Production.
4. Điền Store listing (mục 4), Chính sách quyền riêng tư (mục 5), Data safety, Content rating,
   Target audience (người lớn), Ads: không có quảng cáo.
5. Gửi duyệt.

## 4. Nội dung Store listing

**Tên (≤30 ký tự):** MaMEPF – Tính toán MEP

**Mô tả ngắn (≤80 ký tự):** Điện, HVAC, nước, PCCC. Điện Việt Nam theo TCVN 7447. Chạy offline.

**Mô tả đầy đủ:**

MaMEPF là công cụ tính toán cơ điện (MEP) cho kỹ sư và sinh viên, chạy hoàn toàn trên máy, không cần mạng.

- Điện: chọn dây dẫn và CB, sụt áp, phụ tải, bù công suất, máy phát, UPS, chiếu sáng, bảng tải. Chế độ Việt Nam đối chiếu TCVN 7447 (hài bậc ba, tuyến song song, thời gian cắt TN/TT, dây bảo vệ PE).
- HVAC: tải lạnh, chọn ống gió.
- Cấp thoát nước: chọn đường ống.
- PCCC: tính sprinkler.
- Bảng tiến độ cáp theo lô, quản lý dự án, xuất CSV/Excel.
- Mỗi kết quả ghi rõ nguồn tiêu chuẩn; mục thiếu dữ liệu hiển thị "Chưa kiểm tra" thay vì đoán.

Lưu ý: MaMEPF là công cụ hỗ trợ, không thay thế nhận định và trách nhiệm của kỹ sư chuyên môn.
Kết quả phải được kiểm tra lại với tiêu chuẩn hiện hành trước khi đưa vào thiết kế hoặc thi công.

**Danh mục:** Công cụ (Tools) hoặc Năng suất. **Email liên hệ:** support.mamepf@mahung.space. **Website:** https://mamepf.mahung.space

**Hình ảnh cần chuẩn bị:** icon 512×512 PNG, feature graphic 1024×500, tối thiểu 2 ảnh chụp
màn hình điện thoại. Biểu tượng hiện trong `res/mipmap-*` vẫn là biểu tượng mặc định của
Capacitor; nên thay bằng logo MaMEPF trước khi phát hành.

## 5. Chính sách quyền riêng tư (đăng lên một URL công khai)

> **Chính sách quyền riêng tư – MaMEPF** (cập nhật 03/11/2026)
>
> MaMEPF không thu thập, không lưu trữ trên máy chủ và không chia sẻ dữ liệu cá nhân của bạn.
> Ứng dụng Android chạy ở chế độ ngoại tuyến: mọi phép tính và dữ liệu dự án bạn nhập được xử lý
> và lưu ngay trên thiết bị của bạn.
>
> - Ứng dụng không yêu cầu tài khoản, không dùng quảng cáo, không dùng công cụ phân tích hay theo dõi của bên thứ ba.
> - Ứng dụng Android không yêu cầu quyền Internet hay quyền bộ nhớ; đường dẫn tài liệu tham chiếu và website mở bằng trình duyệt khi bạn bấm vào.
> - Thuyết minh và kết quả chỉ được đưa ra ngoài ứng dụng khi bạn chủ động sao chép hoặc chia sẻ.
> - Gỡ cài đặt ứng dụng sẽ xóa toàn bộ dữ liệu đã lưu trên thiết bị.
> - Ứng dụng không dành cho trẻ em dưới 13 tuổi.
>
> Liên hệ: support.mamepf@mahung.space · https://mamepf.mahung.space

## 6. Khai báo Data safety (gợi ý)

- Thu thập dữ liệu: **Không**. Chia sẻ dữ liệu: **Không**.
- Dữ liệu được mã hóa khi truyền: không áp dụng (không truyền dữ liệu người dùng).
- Người dùng có thể yêu cầu xóa dữ liệu: gỡ ứng dụng.

Hãy xác nhận lại với bản build cuối cùng trước khi gửi khai báo.
