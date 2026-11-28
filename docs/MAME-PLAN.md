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
| `pytest` (backend) | **348 passed** |
| `vitest` (frontend) | **236 passed**, 10 file (thêm `calcForm.test.ts`: 22 test UX; `verification-sources.test.ts`: 4 test đối chiếu nguồn công khai và hệ số k) |
| `tsc --noEmit`, `eslint --max-warnings 0`, `vite build` | 0 lỗi |
| Test Android (`gradlew testDebugUnitTest`) | chạy lại 14/11/2026: 9 test, 0 lỗi (CalculatorSpecs 3, ElectricalParity 1, OtherParity 1, VietnamEngineParity 4) |
| `app-release.aab` | Có, build 14/11/2026 |
| `npm audit` | **6 mục moderate** (từ 21): chỉ còn `minimatch` trong `@typescript-eslint` (công cụ lint, chưa có bản vá); không vào bundle |
| Phiên bản | Android **2.2.0 (code 4)**, `frontend/package.json` 2.2.0 (đã thống nhất) |
| Kích thước | 302 file trong Git; app native ~5.500 dòng Kotlin |

Ghi chú xác minh: Gradle đã chạy lại 14/11/2026 (JDK 17). Smoke test trình duyệt chỉ làm cho bản web offline (định tuyến, tính Sụt áp, kiểm tra nhập); chưa thử trên thiết bị Android thật hoặc bản có backend.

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

### Phase 8 — Hệ Solar và Công cụ ưa thích (28/11/2026) — mã xong, chưa phát hành
- Hệ **Solar** (web, Android, backend `/api/solar/*`): công suất hệ pin, ghép chuỗi pin–inverter, cáp DC (chỉ sụt áp), pin lưu trữ, hoàn vốn giản đơn. Ba bộ máy TS/Python/Kotlin đối chiếu chung `backend/tests/solar_fixtures.json` (sinh bằng `android-native/tools/gen-solar-fixtures.ts`).
- **Giới hạn:** đây là công cụ tính sơ bộ. Giá trị mặc định (PSH, PR, DC/AC, giá điện, thông số tấm pin/inverter), điều kiện cầu chì chuỗi (1,5–2,4 × Isc, từ 3 chuỗi) và ρ = 0,0225 **chưa đối chiếu với văn bản tiêu chuẩn**; chưa kiểm tra khả năng tải dòng cáp PV; chưa có công cụ chống sét/tiếp địa phía PV.
- **Công cụ ưa thích:** ngôi sao ở danh sách và đầu trang công cụ; mục ghim ở đầu trang chủ. Lưu trên thiết bị (web: khóa `mame:favorites`, nằm trong tệp sao lưu `.mame`).
- Chưa tăng `versionCode`/`versionName`; mô tả Play Store chưa nhắc Solar.

## 5. Việc còn lại (ưu tiên giảm dần)

### A. Dọn nợ kỹ thuật — đã làm 14/11/2026 (trừ mục 4)
1. ✅ Thống nhất phiên bản `frontend/package.json` và lockfile về 2.2.0.
2. ✅ Sửa link README; `docs/PLAY-STORE.md` và `docs/HUONG-DAN-LEN-CH-PLAY.md` ghi đúng 4 / 2.2.0.
3. ✅ Test UX web: tách logic kiểm tra nhập/chuẩn hóa/nạp thông số ra `frontend/src/lib/calcForm.ts` và thêm test; CI thêm bước `npm test` và job `android-test` (JDK 17, `gradlew testDebugUnitTest`; đã xác nhận lệnh chạy được cục bộ, **chưa chạy trên GitHub Actions**). **Còn thiếu:** test cho `CalcStore`/lịch sử Android (cần Robolectric hoặc instrumented test).
4. ⏳ Quyết định cho code kế thừa Phase 4 (boq/reports/exports/projects/Batch Schedule): giữ có nhãn "chưa kiểm chứng" hoặc gỡ khỏi bản phát hành — **chủ dự án quyết định**.
5. ✅ `npm audit` 21 → 6: `npm audit fix`, react-router-dom 7.18, vite 8, vitest 5, @vitejs/plugin-react 6, @typescript-eslint 8, @types/node 24; build web/offline, 228 test, lint và smoke test định tuyến offline (hash router) đều đạt. CI nên dùng Node ≥ 20.19 (yêu cầu của vite 8). CI đã đổi sang `npm ci` và Node 22. ⏳ Bản Capacitor trong `frontend/android/` còn chứa khóa ký, **chưa gỡ**; cần chủ dự án quyết định.
6. ✅ `.venv` đã dựng lại trong `D:\MaMEPF` (đã `.gitignore`); lệnh có sẵn ở README.

### B0. Kiểm chứng độc lập bằng số liệu tự tra trên web (14/11/2026)

Làm không chờ người thật. Chỉ ghi là "đã kiểm chứng" khi số lấy từ nguồn đọc được; nguồn thứ cấp hoặc tóm tắt được ghi rõ.

**Đã kiểm chứng**
- Ngắn mạch máy biến áp: công thức `Isc = S / (√3·U·uk)` và ví dụ công bố của Schneider Electric *Electrical Installation Guide* ("Worked example of cable calculation": 630 kVA, 4 %, Ik3 = 21,5 kA). Engine với U = 420 V cho 21,65 kA (lệch 0,7 %); với U = 400 V cho 22,7 kA (cao hơn ~5 %, thiên về an toàn). Test: `frontend/src/engines/verification-sources.test.ts`, `backend/tests/test_verification_sources.py`.
- QCVN 06:2022/BXD sửa đổi 1:2023 (bản dịch tiếng Anh trên dulieuphapluat.vn, đọc một phần): chữa cháy ngoài nhà 15 L/s (F1–F4) và 20 L/s (F5) với thời gian 1 giờ (5.1.3.3); thời gian khôi phục nước chữa cháy 24/36/72 giờ (5.1.3.4). **Chưa đưa vào engine**, cần đối chiếu bản tiếng Việt gốc.

**Sai lệch đã sửa (14/11/2026, theo nguyên tắc: thiếu số liệu TCVN thì dùng số liệu quốc tế nhưng nhãn phải đúng cơ sở)**
1. Sprinkler: bảng BS EN 12845 Table 3 sửa thành LH 84 m²; OH1/OH2/OH3/OH4 = 72/144/216/360 m² (mật độ 5,0 mm/phút, 60 phút); thêm OH3, OH4 vào đầu vào (web, Android, backend). EH1/EH2 giữ nguyên là giả thiết của công cụ, chưa đối chiếu nguồn (bảng `reports.py` ghi EH2 = 12,5 mm/phút còn engine dùng 10,0: chưa thống nhất).
2. Nhãn tiêu chuẩn: mọi chuỗi "Việt Nam — TCVN/QCVN …" của HVAC, nước, PCCC, chiếu sáng, máy phát, UPS (backend, web, Android) nay chỉ ghi cơ sở số liệu thật (ví dụ "bảng mật độ phun tham khảo BS EN 12845:2015 (Bảng 3)", ASHRAE, EN 12831, BS EN 806/12056, EN 12464-1, ISO 8528, IEC 62040), không nêu số điều/bảng/chương chưa kiểm chứng và không ghi kèm câu "chưa đối chiếu TCVN …". Nhãn trong danh mục và màn hình công cụ làm tương tự; huy hiệu "TCVN" chỉ còn ở công cụ Điện Việt Nam. Ghi chú cơ sở thiết kế khu vực Việt Nam và mô tả Play Store viết lại cho khớp.
3. Ngắn mạch: hệ số k dùng cho kiểm tra nhiệt nay phụ thuộc cách điện (PVC 115, XLPE 143 — TCVN 7447-4-43 Bảng 43A, đồng), không còn bỏ qua `cable_type`; ghi chú điện trở suất 0,0193 Ω·mm²/m sửa thành giá trị trung gian (~50 °C).
**Còn tồn tại (đã biết, chưa sửa):** hệ số 0,87 cho ngắn mạch một pha, thiếu hệ số điện áp c và tách R/X của IEC 60909; cột nước tĩnh và hiệu suất bơm 0,65 của sprinkler là giả thiết; ngắn mạch chưa có cáp nhôm.

**Không tra được trên web công khai (không đoán số)**
- TCVN 7336:2021 (Bảng 1–3, Phụ lục A), TCVN 4513:1988 (tiêu chuẩn dùng nước, hệ số α, đương lượng thiết bị), TCVN 4474:1987, TCVN 5687:2024, TCVN 3890:2023: các trang tra cứu trả về tóm tắt hoặc bị chặn (HTTP 403 ở thuvienphapluat.vn); bản chép có số liệu cần PDF chính thức.
- Vì vậy các giá trị TCVN/QCVN của HVAC, Nước, PCCC (mục B.2) vẫn là **hồ sơ sơ bộ chưa kiểm chứng**; không nâng nhãn.

### B. Chuyên môn, cần dữ liệu/tài liệu mới (mỗi nhóm một đợt đối chiếu riêng)
1. Điện: tính ngắn mạch mạng; chọn mã RCD/RCBO thực tế; động cơ; chọn lọc bảo vệ; nhiệt trở đất ≠ 2,5 K·m/W (IEC 60287-2-1, B.52.16); nhóm nhiều mạch E/F/G theo B.52.20/21 (hiện từ chối); các bậc hài khác.
2. Đối chiếu điều khoản thật cho HVAC, Nước, PCCC với TCVN/QCVN đã gắn nhãn (mục 4, Phase 6): thay giả thiết sơ bộ bằng số liệu có nguồn, ghi SHA-256 như điện Việt Nam; dữ liệu khí hậu theo tỉnh thành.
3. Khi có bản VSQI chính thức của TCVN 7447-4-41 và 7447-5-54: đối chiếu lại với bản lưu trữ bên thứ ba có watermark.
4. Rà soát chuyên môn toàn bộ với bài tính thực tế và quy trình quản lý thay đổi tiêu chuẩn — **cần kỹ sư phụ trách**; giữ nhắc "chưa thẩm tra độc lập".
5. Rà soát toàn bộ chuỗi tiếng Việt theo `YEU-CAU-VIET-HOA.md` (engine backend, báo cáo/xuất tệp, aria-label).

### C. Phát hành
1. Google Play: **đang ở giai đoạn thử nghiệm khép kín (closed test)** (theo chủ dự án, 14/11/2026). Còn lại: đủ ≥ 12 người thử trong 14 ngày liên tục (tài khoản cá nhân mới), thu phản hồi và sửa lỗi trong lúc thử, rồi xin quyền truy cập production — do chủ tài khoản thực hiện. Mỗi bản mới tải lên phải tăng `versionCode`. Ngày bắt đầu closed test và số người thử hiện tại chưa ghi trong repo: cần bổ sung để theo dõi mốc 14 ngày.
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
