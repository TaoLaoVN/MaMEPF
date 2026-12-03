# Cẩm Nang Toàn Diện: Đưa Ứng Dụng MaMEPF Lên Google Play (CH Play)

Tài liệu này được biên soạn chuẩn xác theo quy định phát hành mới nhất của Google Play Store (áp dụng cho tài khoản cá nhân & tổ chức), đã chuẩn bị sẵn toàn bộ hình ảnh, nội dung giới thiệu, khai báo an toàn dữ liệu và lệnh đóng gói bản phát hành.

---

## 1. Danh Mục Tài Nguyên Đã Chuẩn Bị Sẵn (Ready-to-use Assets)

Toàn bộ các tệp đồ họa chuẩn theo đặc tả của Google Play Console đã được sinh và lưu tại thư mục [`docs/play-store/`](file:///d:/MaMEPF/docs/play-store/):

| Loại tài nguyên | Quy cách Google Play | Tệp sẵn có trong dự án | Trạng thái |
|---|---|---|---|
| **Biểu tượng ứng dụng (App Icon)** | 512 × 512 px, 32-bit PNG, không bo góc | [`docs/play-store/icon-512.png`](file:///d:/MaMEPF/docs/play-store/icon-512.png) | ✅ Đã tối ưu |
| **Đồ họa nổi bật (Feature Graphic)** | 1024 × 500 px, JPG/PNG, không alpha | [`docs/play-store/feature-graphic-1024x500.png`](file:///d:/MaMEPF/docs/play-store/feature-graphic-1024x500.png) | ✅ Đã sinh sẵn |
| **Ảnh chụp màn hình (Screenshots)** | Tỷ lệ 16:9 hoặc 9:16, tối thiểu 2 ảnh | [`docs/play-store/screenshot-1-tcvn.png`](file:///d:/MaMEPF/docs/play-store/screenshot-1-tcvn.png)<br/>[`docs/play-store/screenshot-2-home.png`](file:///d:/MaMEPF/docs/play-store/screenshot-2-home.png) | ✅ Đã chuẩn bị |
| **Android App Icons (Mipmaps)** | mdpi đến xxxhdpi, adaptive icon `#0a1128` | [`android-native/app/src/main/res/`](file:///d:/MaMEPF/android-native/app/src/main/res/) | ✅ Đã cập nhật vào code |

> [!NOTE]
> Google Play tự động áp dụng mặt nạ hình squircle bo góc tròn (adaptive mask). Vì vậy tệp `icon-512.png` giữ nguyên viền vuông phẳng, không cần tự bo góc.

---

## 2. Thông Tin Store Listing (Sao chép trực tiếp vào Console)

### 2.1. Tiêu đề & Mô tả ngắn
- **Tên ứng dụng (Tối đa 30 ký tự):**
  ```text
  MaMEPF – Tính toán MEP & TCVN
  ```
  *(Độ dài: 29/30 ký tự)*

- **Mô tả ngắn (Tối đa 80 ký tự):**
  ```text
  Tính điện, HVAC, nước, PCCC. Điện Việt Nam theo TCVN 7447. Chạy 100% offline.
  ```
  *(Độ dài: 77/80 ký tự)*

### 2.2. Mô tả đầy đủ (Full Description)
Sao chép toàn bộ khối văn bản dưới đây dán vào ô **Mô tả đầy đủ** trên Play Console:

```text
MaMEPF là bộ công cụ tính toán cơ điện (MEP - Mechanical, Electrical, Plumbing, Fire) chuyên nghiệp dành cho kỹ sư thiết kế, giám sát thi công và sinh viên khối ngành kỹ thuật công trình. Ứng dụng hoạt động hoàn toàn ngoại tuyến (100% Offline), tính toán tức thì, không cần kết nối mạng.

PHÂN HỆ TÍNH TOÁN ĐIỆN THEO TIÊU CHUẨN VIỆT NAM (TCVN 7447):
• Chọn tiết diện dây dẫn & cáp điện (đồng Cu / nhôm Al, cách điện PVC / XLPE từ 1.5 đến 240 mm²).
• Tra cứu trực tiếp bảng khả năng mang dòng theo phương pháp lắp đặt A1 đến G (TCVN 7447-5-52:2010).
• Hiệu chỉnh nhiệt độ môi trường, nhóm mạch bó sát, và tuyến cáp song song (lên đến 6 tuyến).
• Giảm trừ công suất do sóng hài bậc ba theo Bảng E.52.1 (TCVN 7447-5-52 Phụ lục E).
• Kiểm tra đoạn nhiệt dòng ngắn mạch I²t theo TCVN 7447-4-43:2010 (Bảng 43A).
• Kiểm tra thời gian ngắt bảo vệ chống điện giật cho hệ nối đất TN (Zs × Ia ≤ U0) và TT (RA × IΔn ≤ 50V) theo TCVN 7447-4-41:2010.
• Xác định tiết diện dây tiếp địa bảo vệ PE theo TCVN 7447-5-54:2015.

BỘ CÔNG CỤ TÍNH TOÁN MEP QUỐC TẾ (BS / IEC / ASHRAE / NFPA):
1. Hệ Điện (Electrical):
   - Tính sụt áp trên đường dây (Voltage Drop).
   - Dự tính phụ tải tối đa (Maximum Demand).
   - Tính dung lượng tụ bù công suất phản kháng (Power Factor Correction).
   - Chọn công suất máy phát điện (Generator) và bộ lưu điện (UPS).
   - Tính toán chiếu sáng không gian (Lighting Design).
   - Bảng tổng hợp tủ điện phân phối (Panel Schedule).

2. Cơ điện lạnh & Thông gió (HVAC):
   - Dự tính tải lạnh theo diện tích và công năng (Cooling Load).
   - Chọn kích thước ống gió tròn và chữ nhật (Duct Sizing).
   - Tính lưu lượng gió tươi & số lần trao đổi khí (ACH / Ventilation).
   - Tính chọn công suất Chiller & áp suất tĩnh quạt (Fan Static Pressure).

3. Cấp thoát nước (Plumbing):
   - Tính chọn đường kính ống cấp nước theo lưu lượng và tổn thất áp (Pipe Sizing).
   - Nhu cầu dùng nước công trình & dung tích bể nước sinh hoạt.
   - Tính cột áp và công suất bơm nước (Pump Head).
   - Chọn đường kính ống thoát nước thải & bẫy mỡ (Drainage & Grease Trap).

4. Phòng cháy chữa cháy (Fire Protection):
   - Tính mật độ phun và lưu lượng hệ thống Sprinkler tự động.
   - Tính toán công suất và cột áp máy bơm chữa cháy (Fire Pump).
   - Tính thể tích bể chứa nước PCCC dự phòng.
   - Tính lưu lượng hệ thống hút khói sự cố hành lang & tăng áp buồng thang.

TÍNH NĂNG NỔI BẬT:
• Minh bạch kỹ thuật: Mỗi kết quả đều dẫn chiếu rõ ràng điều khoản, bảng số liệu và tiêu chuẩn áp dụng; trường thiếu dữ liệu hiển thị "Chưa kiểm tra" thay vì mặc định đúng.
• Hoàn toàn ngoại tuyến: Dữ liệu tính toán lưu trực tiếp trên thiết bị của bạn, bảo mật tuyệt đối.
• Giao diện trực quan: Thiết kế phẳng hiện đại, tối ưu cho thao tác trên màn hình điện thoại công trường.

Lưu ý: Ứng dụng là công cụ trợ giúp tính toán sơ bộ. Người dùng cần đối chiếu với hồ sơ thiết kế chi tiết và quy chuẩn xây dựng hiện hành trước khi áp dụng thi công thực tế.
```

### 2.3. Thiết lập thông tin danh mục & Liên hệ
- **Loại ứng dụng (App Type):** Ứng dụng (App).
- **Danh mục (Category):** Năng suất (Productivity) hoặc Công cụ (Tools).
- **Thẻ (Tags):** Kỹ thuật, Công cụ, Năng suất, Xây dựng.
- **Email hỗ trợ:** support.mamepf@mahung.space
- **Trang web:** https://mamepf.mahung.space
- **Số điện thoại:** (Không bắt buộc).

---

## 3. Chính Sách Quyền Riêng Tư (Privacy Policy)

Google Play bắt buộc ứng dụng phải có 1 đường link URL công khai chứa chính sách quyền riêng tư. Vì MaMEPF là app offline 100% không thu thập dữ liệu, nội dung chính sách rất đơn giản và an toàn:

### Cách tạo link URL miễn phí trong 2 phút:
Bạn có thể đăng nội dung dưới đây lên:
1. **GitHub Gist / GitHub Pages** (ví dụ: `https://<ten-user>.github.io/mamepf-privacy`)
2. **Google Sites / Notion Public Page**

### Nội dung chính sách (Markdown / Plaintext):
```markdown
# Chính Sách Quyền Riêng Tư – Ứng Dụng MaMEPF

Cập nhật lần cuối: Tháng 11/2026

Ứng dụng **MaMEPF** cam kết bảo vệ quyền riêng tư của người dùng:

1. Thu thập dữ liệu:
Ứng dụng KHÔNG thu thập, KHÔNG lưu trữ trên máy chủ và KHÔNG chia sẻ bất kỳ dữ liệu cá nhân, thông tin định danh hay dữ liệu thiết bị nào của bạn.

2. Hoạt động ngoại tuyến:
Mọi thông số kỹ thuật, bài tính toán và dữ liệu dự án bạn nhập được xử lý cục bộ và lưu trữ ngay trong bộ nhớ thiết bị của bạn. Khi gỡ cài đặt ứng dụng, toàn bộ dữ liệu này sẽ bị xóa cùng ứng dụng.

3. Quyền hạn ứng dụng:
Ứng dụng không yêu cầu các quyền nhạy cảm (như Vị trí, Danh bạ, Camera, Micro hay Bộ nhớ ngoài). Ứng dụng cũng không yêu cầu quyền Internet; liên kết tài liệu tham chiếu và website mở bằng trình duyệt khi bạn chủ động nhấn vào.

4. Dịch vụ bên thứ ba:
Ứng dụng không tích hợp dịch vụ quảng cáo, không sử dụng công cụ phân tích theo dõi (Analytics/Tracking).

5. Trẻ em:
Ứng dụng là công cụ kỹ thuật dành cho người lớn (kỹ sư, sinh viên), không hướng tới đối tượng trẻ em dưới 13 tuổi.

6. Liên hệ:
Nếu có bất kỳ thắc mắc nào về chính sách quyền riêng tư, vui lòng gửi email về: support.mamepf@mahung.space
Website: https://mamepf.mahung.space
```

---

## 4. Hướng Dẫn Khai Báo Biểu Mẫu Play Console

### 4.1. Khai báo An toàn dữ liệu (Data Safety)
Vào mục **Chính sách và chương trình** $\rightarrow$ **An toàn dữ liệu**:
1. *Ứng dụng của bạn có thu thập hoặc chia sẻ bất kỳ loại dữ liệu người dùng nào không?* $\rightarrow$ Chọn **Không (No)**.
2. Lưu và hoàn tất phần An toàn dữ liệu.

### 4.2. Phân loại nội dung (Content Rating - Khảo sát IARC)
Vào mục **Phân loại nội dung** $\rightarrow$ **Bắt đầu làm bảng câu hỏi**:
- Điền email liên hệ: support.mamepf@mahung.space.
- Chọn danh mục: **Tiện ích, Năng suất, Liên lạc hoặc Khác**.
- Trả lời: Chọn **Không** cho toàn bộ câu hỏi liên quan đến bạo lực, tình dục, ngôn từ tục tĩu, chất kích thích, cờ bạc, chia sẻ vị trí hoặc tính năng mạng xã hội.
- Kết quả IARC dự kiến: **PEGI 3 / Everyone** (Mọi lứa tuổi).

### 4.3. Đối tượng mục tiêu & Nội dung (Target Audience)
- Chọn độ tuổi: **18 tuổi trở lên** (Kỹ sư, người đi làm, sinh viên).
- Ứng dụng có vô tình thu hút trẻ em không? $\rightarrow$ Chọn **Không**.

### 4.4. Quyền riêng tư & Quảng cáo (Ads & Privacy)
- *Ứng dụng của bạn có chứa quảng cáo không?* $\rightarrow$ Chọn **Không, ứng dụng của tôi không chứa quảng cáo**.
- *Quyền truy cập ứng dụng:* Chọn **Tất cả chức năng đều dùng được mà không cần quyền truy cập đặc biệt**.

---

## 5. Quy Trình Đóng Gói File Phát Hành (.aab)

App phát hành là bản native Kotlin/Compose trong thư mục `android-native/`.

### Bước 1: Kiểm tra khóa ký (Upload Key)
Ứng dụng đọc khóa ký từ `android-native/app/build.gradle.kts` theo cấu hình:
- Tệp khóa: `frontend/android/app/mamepf-upload.jks` (hoặc tạo khóa mới nếu chưa có).
- Tệp thông tin: `keystore.properties` đặt cùng thư mục khóa:
  ```properties
  storePassword=mat_khau_keystore
  keyPassword=mat_khau_key
  keyAlias=mamepf-key-alias
  storeFile=../frontend/android/app/mamepf-upload.jks
  ```

> [!TIP]
> Nếu bạn chưa có tệp `.jks`, bạn có thể tạo nhanh bằng công cụ `keytool` đi kèm JDK:
> ```powershell
> keytool -genkey -v -keystore mamepf-upload.jks -alias mamepf -keyalg RSA -keysize 2048 -validity 10000
> ```

### Bước 2: Tăng mã phiên bản (Version Code)
Trước mỗi lần tải bản mới lên Play Store, mở [`android-native/app/build.gradle.kts`](file:///d:/MaMEPF/android-native/app/build.gradle.kts) và tăng:
```kotlin
versionCode = 6       // Tăng thêm 1 đơn vị mỗi lần phát hành (vd: 5 -> 6)
versionName = "2.3.1" // Phiên bản hiển thị cho người dùng
```

### Bước 3: Chạy lệnh build file `.aab`
Mở PowerShell tại thư mục `D:\MaMEPF\android-native`:
```powershell
cd D:\MaMEPF\android-native
$env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk"
.\gradlew.bat testDebugUnitTest bundleRelease
```

File đóng gói hoàn tất sẽ nằm tại:
`D:\MaMEPF\android-native\app\build\outputs\bundle\release\app-release.aab`

---

## 6. Lộ Trình Duyệt App (Quy Định 14 Ngày Thử Nghiệm)

Google áp dụng quy định bắt buộc đối với **tài khoản nhà phát triển cá nhân mở sau tháng 11/2023**:

```mermaid
flowchart LR
    A["1. Đăng ký Developer Account ($25)"] --> B["2. Tạo ứng dụng & Điền Store Listing"]
    B --> C["3. Tải app-release.aab lên Internal Testing"]
    C --> D["4. Mở Closed Testing (Thử nghiệm kín)"]
    D --> E["5. Duy trì tối thiểu 12 người thử trong 14 ngày liên tục"]
    E --> F["6. Gửi đơn yêu cầu cấp quyền Production"]
    F --> G["7. Phát hành chính thức lên CH Play"]
```

### Cách thực hiện Closed Testing hiệu quả:
1. Mời 12 đến 20 bạn bè, đồng nghiệp hoặc sinh viên tham gia nhóm Google Groups.
2. Trong Play Console $\rightarrow$ **Closed testing**, thêm danh sách Google Groups này vào.
3. Gửi đường link tham gia thử nghiệm (dạng `https://play.google.com/apps/testing/com.mamepf.app`) cho người dùng cài đặt app.
4. Giữ app cài trên máy người dùng trong 14 ngày liên tục.
5. Sau 14 ngày, nút **Apply for Production** sẽ sáng lên để bạn gửi Google duyệt chính thức.
