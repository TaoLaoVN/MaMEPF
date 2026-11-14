# MaMEPF — Kế hoạch và trạng thái dự án

Cập nhật: 14/11/2026, đối chiếu trực tiếp với code (HEAD `f7fdef7`).
Tài liệu này thay thế `MAME-PLAN.md` (27/09) và `MAME-STATUS.md` cũ.
Baseline upstream: `f53605a`, MIT; giữ nguyên LICENSE và lịch sử.

## 1. Mục tiêu và nguyên tắc

Bộ công cụ tính toán MEP bằng tiếng Việt cho kỹ sư và sinh viên, chạy được trên web (React/TypeScript + FastAPI) và Android native (Kotlin/Compose, offline). Lõi chuyên môn là luồng **điện Việt Nam theo TCVN 7447**: tính dòng tải, chọn dây, kiểm tra sụt áp, phối hợp CB, bảo vệ.

- Mỗi kết quả có giả thiết, nguồn dữ liệu, phiên bản tiêu chuẩn và kiểm tra đạt / không đạt / **chưa kiểm tra**. Không tuyên bố "tuân thủ TCVN".
- TCVN tra trên internet: danh mục VSQI để xác minh số hiệu/phiên bản; bản tiêu chuẩn để đối chiếu điều khoản và số liệu. Lưu URL, ngày truy cập, trang/bảng, SHA-256 trong registry/data files. Không đưa PDF tiêu chuẩn vào Git (`work/references/`).
- Không lấy bảng BS rồi đổi nhãn TCVN. Dữ liệu ngoài miền hỗ trợ phải báo lỗi, không kẹp biên hay tự đổi phương pháp.
- Bản TS offline (web, Android) phải khớp backend Python: dùng fixture đối chiếu chung.

## 2. Hiện trạng đã xác minh bằng code (14/11/2026)

| Hạng mục | Kết quả |
|---|---|
| `pytest` (backend) | **339 passed** |
| `vitest` (frontend) | **206 passed**, 8 file |
| `tsc --noEmit`, `eslint --max-warnings 0`, `vite build` | 0 lỗi |
| Test Android (`testDebugUnitTest`, kết quả build gần nhất) | 9 test, 0 lỗi (CalculatorSpecs 3, ElectricalParity 1, OtherParity 1, VietnamEngineParity 4) — đọc từ báo cáo đã có, **chưa chạy lại** |
| `app-release.aab` | Có, build 14/11/2026 |
| `npm audit` | còn cảnh báo mức moderate ở chuỗi công cụ dev (trước đây ghi 10 mục), không vào bundle |
| Phiên bản | Android **2.2.0 (code 4)**; `frontend/package.json` vẫn **2.1.0** (lệch, xem mục 4) |
| Kích thước | 302 file trong Git; app native ~5.500 dòng Kotlin |

Ghi chú xác minh: tôi dựng môi trường Python tạm để chạy pytest vì `.venv` không còn trong checkout `D:\MaMEPF` (repo đã chuyển khỏi OneDrive). Chưa chạy lại Gradle, chưa chạy smoke test trình duyệt/thiết bị.

### Cấu trúc code hiện có

- **Backend** (`backend/`): adapter Việt Nam (`adapters/vietnam/`), engine điện/HVAC/nước/PCCC, dữ liệu TCVN (`standards_data/vietnam/`: registry + `tcvn_7447_5_52`, `4_43`, `4_41`, `5_54`), API (`api/routes/`: electrical, mechanical, plumbing, fire, vietnam, compliance, boq, reports, exports, projects).
- **Web** (`frontend/`): 25 công cụ trong `data/modules.ts` (Điện 10, HVAC 4, Nước 6, PCCC 4, Báo cáo 1), trang Điện Việt Nam, Compliance, Batch Schedule, Projects; engine offline TS (`engines/`), `lang="vi"`, mọi tool có `nameVi`.
- **Android native** (`android-native/`): app Kotlin/Compose `com.mamepf.app`, engine điện/cơ/nước/PCCC/Việt Nam port từ TS, fixture sinh từ `tools/gen-*-fixtures.ts`.
- **Tài liệu** (`docs/`): `PLAY-STORE.md`, `HUONG-DAN-LEN-CH-PLAY.md`, `RELEASE-NOTES-v2.2.0.md`, `VIETNAM-INSTALLATION-METHODS.md`, `VIETNAM-TOOLS.md`, `YEU-CAU-VIET-HOA.md`, `STANDARDS_REFERENCE.md`, ảnh Play Store.

## 3. Các phase đã hoàn thành

### Phase 0 — Nền dự án (27/09/2026)
Môi trường, baseline test/build, tài liệu kiến trúc.

### Phase 1 — Hồ sơ tiêu chuẩn và dữ liệu Việt Nam (27/09/2026)
- Registry TCVN có số hiệu/năm, tương đương IEC, nguồn, ngày tra, SHA-256, mức kiểm chứng. Ưu tiên 7447-5-52:2010 và 7447-4-43:2010; catalog 7447-4-41:2010, 7447-5-54:2015, 6434-1:2008, 6592-2:2009.
- Adapter Việt Nam riêng, phân biệt 2/3 dây mang tải; API đọc danh mục/phạm vi/nguồn (`/api/vietnam/standards`).
- Phương pháp lắp đặt: A1, A2, B1, B2, C, D1, D2, E, F tam giác/phẳng, G ngang/đứng (12 lựa chọn); F/G từ 25 mm², không nội suy.

### Phase 2 — Luồng tính điện dùng được (27/09/2026)
- Chọn đồng thời dây đủ tải, đủ bảo vệ quá tải (Ib ≤ In ≤ Iz, I2 ≤ 1,45 Iz), đủ sụt áp (cosφ, điện kháng). I2 do người dùng khai báo.
- CB tự chọn hoặc nhập cố định; so sánh khả năng cắt với dòng ngắn mạch người dùng nhập; thiếu dữ liệu → "chưa kiểm tra".
- Không tìm được tiết diện → kết quả không đạt, không gọi cáp lớn nhất là đạt.
- UI tiếng Việt có đơn vị, kiểm tra nhập; đổi đầu vào thì kết quả cũ không còn hiệu lực.

### Phase 3 — Mở rộng tính toán và bảo vệ (27/09/2026, phần có dữ liệu đã đối chiếu)
- Nhôm: cột nhôm B.52.2–B.52.5, B.52.11/B.52.13; tối thiểu 10 mm² (Bảng 52.2).
- Nhóm mạch E/F theo B.52.17 hàng 1; G một mạch; D1/D2 chôn đất.
- Hài bậc ba (Bảng E.52.1, cáp 4/5 lõi; cáp một lõi bị từ chối); quy tắc trung tính 524.2.
- Tuyến song song (523.7), tối đa 6 tuyến giống hệt; cáp một lõi > 50 mm² đồng/70 mm² nhôm chỉ cảnh báo Phụ lục H.
- I²t: TCVN 7447-4-43, 434.5.2 + Bảng 43A.
- Thời gian cắt theo hệ nối đất TN/TT: TCVN 7447-4-41, Bảng 41.1, 411.4.4, 411.5.3, RCD ≤ 30 mA (415.1).
- Dây PE: TCVN 7447-5-54, Bảng 54.2, công thức 543.1.2, hạn chế TT.
- Bài tính mẫu độc lập đã mã hóa thành test: E.52.2 (39 A → 6 mm²; 20% hài → 10 mm²; 40% → 10 mm² theo trung tính; 50% → 16 mm²), Bảng 43A (6 kA/0,2 s: PVC đồng 23,3 mm², XLPE đồng 9,4 mm²), Bảng 41.1, Bảng 54.2, spot check 13 ô nhôm.

### Phase 4 — Hồ sơ dự án/báo cáo PDF/Excel/catalogue: đã loại khỏi phạm vi (27/09/2026)
Lưu ý thực tế: code kế thừa upstream (route `boq`, `reports`, `exports`, `projects`, trang Projects, Batch Schedule) **vẫn còn trong repo** và được build. Chúng không thuộc phạm vi cam kết, chưa được audit; không gắn nhãn đã kiểm chứng. Xem mục 4 về quyết định giữ hay gỡ.

### Phase 5 — Phát hành nội bộ (27/09/2026)
pip-audit sạch, CI (`.github/workflows/ci.yml`: ruff + pytest + lint/build frontend), runtime không vào Git, engine offline `vietnam.ts` khi `VITE_OFFLINE=1`.

## 4. Giai đoạn sau 27/09/2026 (không có trong plan cũ)

### Phase 6 — Android và mở rộng sang HVAC/Nước/PCCC (28/09–05/11/2026) — HOÀN THÀNH
- Việt hóa giao diện: `lang="vi"`, `nameVi` cho mọi công cụ, nhãn phân ngành tiếng Việt. Đặc tả `YEU-CAU-VIET-HOA.md`; tôi chỉ lấy mẫu nên chưa rà soát toàn bộ chuỗi.
- Việt Nam là khu vực mặc định cho mọi máy tính, bảng cáp, kiểm tra tuân thủ (`VIETNAM-TOOLS.md`).
- Capacitor Android 1.0.0 (build đầu, chuẩn bị Play Store), sau đó **app Kotlin/Compose native**:
  - Phase 1 native: engine TCVN, Home, tab, màn hình TCVN, test parity.
  - Phase 2a: 8 máy tính điện, 5 khu vực.
  - Port đủ 24 máy tính (cable sizing, HVAC, nước, PCCC) với fixture TS đối chiếu.
- v2.1.0 (05/11): gắn nhãn TCVN/QCVN vào HVAC, Nước, PCCC (TCVN 5687:2024, 4513:1988, 4474:1987, 7336:2021, 3890:2023, QCVN 06:2022, QCVN 02…) và build AAB.
- Hồ sơ Play Store: `PLAY-STORE.md`, `HUONG-DAN-LEN-CH-PLAY.md`, ảnh trong `docs/play-store/`, khóa ký (đã `.gitignore`).

**Giới hạn quan trọng:** nhãn TCVN/QCVN ở HVAC, Nước, PCCC và Điện tổng quát là **hồ sơ sơ bộ**: nhiều ngưỡng (PF 0,90, dự phòng máy phát 1,20, UPS 10 phút, nước 150 L/người/ngày…) là giả thiết của công cụ, công thức/bảng vẫn kế thừa BS/IEC/ASHRAE. Chưa đối chiếu điều khoản từng tiêu chuẩn như đã làm cho điện Việt Nam (phase 1–3). Không dùng để xác nhận tuân thủ.

### Phase 7 — Cải thiện trải nghiệm tính toán (14/11/2026) — HOÀN THÀNH
- Web + Android: tự cuộn tới kết quả, báo lỗi ngay tại ô nhập, nhớ thông số từng công cụ, sao chép/chia sẻ, đặt lại có Hoàn tác. Ô số trống nay báo lỗi thay vì hiểu là 0.
- Android: tính tự động (tắt được), lịch sử 8 lần gần nhất, ô số chỉ nhận chữ số/dấu.
- Web: Enter để tính, nút Tính toán cố định đáy màn hình điện thoại, đánh dấu kết quả cũ.
- v2.2.0 (code 4), release notes `RELEASE-NOTES-v2.2.0.md`, icon mới (M, khung tròn, lưới blueprint).
- Chưa thấy test tự động riêng cho các tính năng UX này (chỉ có parity/specs test); xem backlog.

## 5. Việc còn lại (ưu tiên giảm dần)

### A. Sửa lệch/dọn nợ kỹ thuật (nhỏ, nên làm trước)
1. `frontend/package.json` version 2.1.0 lệch Android 2.2.0 → thống nhất nguồn phiên bản.
2. `README.md` dòng 5 trỏ `MAME-STATUS.md` (đã gộp vào file này) → sửa link; `docs/PLAY-STORE.md` còn ghi "hiện là 2 / 2.0.0" trong khi code là 2.2.0 (code 4).
3. Thêm test tự động cho UX mới (validation ô trống, lưu/nạp thông số, lịch sử Android) và chạy lại `testDebugUnitTest` trong CI/local; CI hiện chỉ có Python + frontend, **chưa build/test Android**.
4. Quyết định cho code kế thừa Phase 4 (boq/reports/exports/projects/Batch Schedule): giữ có nhãn "chưa kiểm chứng", hoặc gỡ khỏi bản phát hành để khớp phạm vi.
5. Nâng cấp vite/vitest/capacitor để xử lý sạch `npm audit` (breaking changes). Bản Capacitor trong `frontend/android/` chỉ còn tham khảo: cân nhắc gỡ.
6. Khôi phục môi trường dev `.venv` trong `D:\MaMEPF` và ghi lệnh vào README.

### B. Chuyên môn, cần dữ liệu/tài liệu mới (mỗi nhóm một đợt đối chiếu riêng)
1. Điện: tính ngắn mạch mạng; chọn mã RCD/RCBO thực tế; động cơ; chọn lọc bảo vệ; nhiệt trở đất ≠ 2,5 K·m/W (IEC 60287-2-1, B.52.16); nhóm nhiều mạch E/F/G theo B.52.20/21 (hiện từ chối); các bậc hài khác.
2. Đối chiếu điều khoản thật cho HVAC, Nước, PCCC với TCVN/QCVN đã gắn nhãn (mục 4, Phase 6): thay giả thiết sơ bộ bằng số liệu có nguồn, ghi SHA-256 như điện Việt Nam; dữ liệu khí hậu theo tỉnh thành.
3. Khi có bản VSQI chính thức của TCVN 7447-4-41 và 7447-5-54: đối chiếu lại với bản lưu trữ bên thứ ba có watermark.
4. Rà soát chuyên môn toàn bộ với bài tính thực tế và quy trình quản lý thay đổi tiêu chuẩn — **cần kỹ sư phụ trách**; giữ nhắc "chưa thẩm tra độc lập".
5. Rà soát toàn bộ chuỗi tiếng Việt theo `YEU-CAU-VIET-HOA.md` (engine backend, báo cáo/xuất tệp, aria-label).

### C. Phát hành
1. Google Play: đăng ký tài khoản, closed test ≥ 12 người trong 14 ngày (tài khoản cá nhân mới), rồi production — do chủ tài khoản thực hiện. Chưa có bằng chứng trong repo là đã gửi duyệt.
2. Sao lưu `mamepf-upload.jks` và `keystore.properties` ra nơi an toàn.
3. Triển khai web public chỉ khi có yêu cầu.

## 6. Quyết định kiến trúc

Luồng Việt Nam dùng endpoint/adapter có kiểu dữ liệu riêng; không thêm `vietnam` vào enum khu vực dùng chung ở phase 0–5, vì các module khác chưa có quy tắc Việt Nam đã đối chiếu. Từ phase 6, Việt Nam là mặc định ở UI nhưng vẫn là hồ sơ sơ bộ, với nhãn tách bạch giữa "TCVN đã đối chiếu" (điện Việt Nam) và "tham khảo". API trả cấu trúc checks và missing checks, không trả "TCVN compliant = true".

## 7. Rủi ro

- Bản công khai trên internet có thể là scan/lỗi OCR: đọc hình bảng gốc, ghi tọa độ nguồn. Ô nghi ngờ (B.52.4 nhôm D2 hàng 120/150) đã zoom xác nhận: 169/189.
- Phiên bản IEC mới hơn không tự thay thế phiên bản TCVN tương đương.
- Chọn In chưa đủ chọn thiết bị thực tế: cần khả năng cắt, đặc tính tác động, phối hợp, điều kiện sử dụng.
- Người dùng có thể hiểu nhãn "TCVN" ở HVAC/Nước/PCCC là đã kiểm chứng; cần giữ rõ lưu ý trong UI và mô tả Play Store.
- Module kế thừa chưa audit không được gắn nhãn đã kiểm chứng.
- Khóa ký Play: mất khóa phải xin Google đặt lại upload key.

## 8. Cách chạy và kiểm thử

- Web/API: xem `README.md` (`.\scripts\start-mame.ps1`, `.\scripts\stop-mame.ps1`; kiểm thử ở §Kiểm thử).
- Backend: `python -m pytest -q`; frontend: `npx vitest run`, `npx tsc -b --noEmit`, `npm run lint`, `npm run build`.
- Android: xem `docs/PLAY-STORE.md` (JDK 17–21, `gradlew testDebugUnitTest bundleRelease`; sinh lại fixture bằng `android-native/tools/gen-*-fixtures.ts` khi sửa công thức TS).
