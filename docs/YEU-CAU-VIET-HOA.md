# Đặc tả Việt hóa toàn diện MaMEPF

> **Trạng thái tài liệu:** Đặc tả triển khai và nghiệm thu. Chưa thực hiện chỉnh sửa mã nguồn trong phạm vi tài liệu này.
> **Nguyên tắc cốt lõi:** Mọi nội dung do ứng dụng cung cấp cho người dùng đều bằng tiếng Việt có dấu, trừ các ngoại lệ liệt kê tại [§4](#4-bảng-thuật-ngữ-được-giữ-nguyên).

---

## 1. Mục tiêu

- Toàn bộ giao diện người dùng (web và Android ngoại tuyến), báo cáo, tệp xuất (Excel/CSV), thông báo từ bộ máy tính toán và máy chủ được thể hiện bằng **tiếng Việt tự nhiên, có dấu, thống nhất**.
- Các thuật ngữ kỹ thuật chuyên ngành chỉ giữ nguyên khi thuộc danh mục ngoại lệ tại [§4](#4-bảng-thuật-ngữ-được-giữ-nguyên); ngoài danh mục đó phải dịch theo cách gọi thông dụng (ví dụ: "Cable Sizing" → "Tính chọn tiết diện cáp", "Voltage Drop" → "Sụt áp").
- Kết quả tính toán, dữ liệu đã lưu, định danh nội bộ, khóa dữ liệu và giao thức API **không thay đổi** — chỉ thay đổi phần hiển thị.
- Nội dung do người dùng nhập (tên dự án, tên mạch, ghi chú cá nhân...) và dữ liệu dự án đã lưu **không được dịch hay ghi đè**.

---

## 2. Phạm vi

Việt hóa bằng tiếng Việt cho toàn bộ các nhóm nội dung sau:

| STT | Nhóm nội dung | Bao gồm |
|-----|---------------|---------|
| 1 | Điều hướng & khung trang | Navbar, Footer, menu di động, điều hướng lỗi 404 |
| 2 | Trang chủ & trang danh mục | Hero, thẻ đặc trưng, bộ đếm, trang Modules với bộ lọc phân ngành |
| 3 | Danh mục 26 công cụ tính toán | Tên công cụ, mô tả, mã tiêu chuẩn hiển thị, nhãn phân ngành |
| 4 | Trang tính toán | Tiêu đề, mô tả, nhãn trường nhập, tùy chọn (loại cáp, phương pháp lắp đặt, khu vực), nút, trạng thái chờ, bảng kết quả, chỉ số, cảnh báo, giải thích, đánh giá tuân thủ |
| 5 | Công cụ trực tuyến | BOQ, Compliance Checker, Report Builder, Batch Schedule, Projects |
| 6 | Báo cáo & tệp xuất | Tiêu đề báo cáo, tên cột, tên trang tính (sheet), ghi chú, câu trách nhiệm, thông báo tải xuống |
| 7 | Máy tính toán (engine) | Thông điệp cảnh báo, lỗi xác thực, dòng tổng kết tính toán, tên kiểm tra tuân thủ, ghi chú |
| 8 | Trạng thái hệ thống | Đang tải, trống dữ liệu, lỗi mạng, lỗi máy chủ, mất kết nối, trang 404 |
| 9 | Hỗ trợ tiếp cận | `aria-label`, `title`, nhãn cho trình đọc màn hình |
| 10 | Khai báo ngôn ngữ | `lang="vi"` ở tài liệu HTML gốc |

### 2.1. Danh mục 26 công cụ (nguồn: `frontend/src/data/modules.ts`)

Tên công cụ dưới đây phải dịch khi hiển thị (định danh `id`/`slug` giữ nguyên):

| Nhóm | Công cụ (tiếng Anh hiện tại) | Gợi ý dịch |
|------|------------------------------|------------|
| Điện (9) | Cable Sizing, Voltage Drop, Maximum Demand, Short Circuit, Lighting Design, Power Factor Correction, Generator Sizing, UPS Sizing, Panel Schedule | Tính chọn tiết diện cáp; Sụt áp; Nhu cầu điện tối đa; Ngắn mạch; Thiết kế chiếu sáng; Bù công suất phản kháng; Chọn máy phát; Chọn UPS; Bảng tủ phân phối |
| Cơ khí (4) | Cooling Load, Duct Sizing, Heating Load, Ventilation | Tải lạnh; Chọn tiết diện ống gió; Tải sưởi; Thông gió |
| Nước (6) | Pipe Sizing, Drainage Sizing, Pump Sizing, Hot Water System, Rainwater Harvesting, Tank Sizing | Chọn tiết diện ống nước; Thoát nước; Chọn bơm; Hệ thống nước nóng; Thu nước mưa; Chọn bể chứa |
| PCCC (4) | Sprinkler Design, Fire Pump Sizing, Fire Storage Tank, Standpipe System | Thiết kế đầu phun; Chọn máy bơm PCCC; Bể chứa nước PCCC; Hệ thống ống đứng |
| Báo cáo (3) | BOQ Generator, Compliance Checker, PDF Reports | Tạo bảng dự toán; Kiểm tra tuân thủ; Trích xuất báo cáo |

Đối chiếu: frontend hiện có 21 cấu hình máy tính đầy đủ trong `frontend/src/data/calculators.tsx` (3 công cụ có trang riêng: Cable Sizing, Cooling Load, Vietnam Electrical — riêng Vietnam Electrical đã đạt sẵn).

### 2.2. Luồng điện Việt Nam (đã Việt hóa — chỉ cần rà soát hạn chế)

- Trang `frontend/src/pages/calculators/VietnamElectrical.tsx`, máy tính toán `frontend/src/engines/vietnam.ts`, adapter `backend/adapters/vietnam/electrical_adapter.py`, dữ liệu `backend/standards_data/vietnam/*.json` **đã bằng tiếng Việt** → chỉ rà soát lại không sót chuỗi tiếng Anh thừa, không làm mất dấu.
- Nhãn đầu vào, lựa chọn, bảng kết quả, cảnh báo, giải thích, đánh giá tuân thủ của các công cụ **khu vực khác** (GCC, Europe, India, Australia) theo lưới công cụ chung — phải Việt hóa theo §3.3.

---

## 3. Bảng rà soát theo nhóm chức năng

Mỗi dòng là một vị trí mã nguồn cần rà soát. Tiêu chí hoàn thành: **không còn chuỗi tiếng Anh do ứng dụng tạo ra ngoài danh mục ngoại lệ**.

### 3.1. Khung ứng dụng & điều hướng

| Vị trí mã nguồn | Loại nội dung cần dịch | Tiêu chí hoàn thành |
|-----------------|------------------------|---------------------|
| `frontend/index.html` | `lang="en"` | Đổi thành `lang="vi"`; thẻ `title` và meta description giữ/bổ sung tiếng Việt có dấu |
| `frontend/src/components/Navbar.tsx` | "Home", "Modules", "Batch", "Projects", aria-label "Toggle menu" | "Trang chủ", "Công cụ", "Tính theo lô", "Dự án"; aria-label "Mở/đóng menu" |
| `frontend/src/components/Footer.tsx` | Link "BOQ", "Reports", "Cable Sizing"; câu miễn trừ trách nhiệm | Dịch theo bảng thuật ngữ; câu miễn trừ nghề nghiệp bằng tiếng Việt có dấu |
| `frontend/src/components/ThemeToggle.tsx` | "Switch to {light\|dark} mode" (aria + title) | "Chuyển sang chế độ sáng/tối" |
| `frontend/src/components/RowEditor.tsx` | aria-label "Remove row" | "Xóa dòng" |
| `frontend/src/components/Layout.tsx` | Không có chuỗi trực tiếp | Rà soát không phát sinh chuỗi mới |
| `frontend/src/App.tsx`, `main.tsx` | Không có chuỗi trực tiếp | Định tuyến, định danh, flag OFFLINE không đổi |
| `frontend/src/pages/NotFound.tsx` | "404", "This page could not be found.", "Back to home" | "Không tìm thấy trang", "Về trang chủ" |

### 3.2. Trang chủ & danh mục

| Vị trí mã nguồn | Loại nội dung cần dịch | Tiêu chí hoàn thành |
|-----------------|------------------------|---------------------|
| `frontend/src/pages/Home.tsx` | Hero, thẻ đặc trưng, huy hiệu "4 regions"/"23 calculators"/"26 modules", CTA "Try Cable Sizing"/"Explore modules" | ~40 chuỗi; số đếm giữ nguyên, chữ xung quanh dịch; CTA theo tên công cụ đã dịch |
| `frontend/src/pages/Modules.tsx` | "Calculation modules", bộ lọc "All"/"Live"/"API", tên phân ngành | "Tất cả", "Trực tuyến", "API"; phân ngành: "Điện", "Cơ khí (HVAC)", "Nước", "PCCC", "Báo cáo" |
| `frontend/src/data/modules.ts` | Tên 26 công cụ + tên 5 phân ngành | Ánh xạ hiển thị tiếng Việt (giữ `id`/`slug`/khóa dữ liệu) |
| `frontend/src/data/calculators.tsx` | ~450+ chuỗi: blurb, nhãn trường, tùy chọn, nhãn thống kê, badge, headline, addLabel | Dịch đầy đủ; giữ khóa dữ liệu, định danh trường, giá trị gửi API |

### 3.3. Trang tính toán & dữ liệu khu vực

| Vị trí mã nguồn | Loại nội dung cần dịch | Tiêu chí hoàn thành |
|-----------------|------------------------|---------------------|
| `frontend/src/components/CalculatorPage.tsx` | "Something went wrong", "Calculating…", "Calculate", "Remove row", "Enter parameters and press Calculate.", "Notes" | "Đã có lỗi xảy ra", "Đang tính toán…", "Tính toán", "Xóa dòng", "Nhập thông số rồi nhấn Tính toán.", "Ghi chú" |
| `frontend/src/pages/calculators/CableSizing.tsx` | ~25 chuỗi: tiêu đề, 11 nhãn trường, "Compliant"/"Non-compliant", "Recommended cable", 6 nhãn thống kê, "Warnings", trạng thái rỗng | Dịch theo bảng thuật ngữ; "Trong giới hạn"/"Vượt giới hạn" cho badge |
| `frontend/src/pages/calculators/CoolingLoad.tsx` | ~22 chuỗi: "Zone name", "Load breakdown", 6 nhãn thống kê | Dịch đầy đủ |
| `frontend/src/lib/regions.ts` | Tên khu vực "GCC (UAE · KSA · Qatar · Kuwait)", "Europe / United Kingdom", India, Australia/NZ; nhãn loại cáp ("XLPE Copper (90 °C)"...), phương pháp lắp đặt ("C — Clipped direct to surface"...) | Dịch phần diễn giải, giữ mã/ký hiệu (XLPE, PVC, BS 7671...); giữ giá trị gốc gửi API |
| `frontend/src/lib/api.ts` | "Cannot reach the calculation engine...", "Request failed (N)", "Export failed (N)" | "Không kết nối được bộ máy tính toán...", "Yêu cầu thất bại (Mã N)", "Xuất tệp thất bại (Mã N)" |
| `frontend/src/lib/theme.tsx`, `license.ts`, `offline.ts` | Lỗi dev, không phải chuỗi người dùng | Rà soát; ưu tiên thấp |

### 3.4. Công cụ trực tuyến (Tools)

| Vị trí mã nguồn | Loại nội dung cần dịch | Tiêu chí hoàn thành |
|-----------------|------------------------|---------------------|
| `frontend/src/pages/tools/BOQ.tsx` | "BOQ Generator", "Project name", "Cable take-off", "Add cable", "Generate BOQ", cột "Description"/"Qty"/"Amount (USD)", thống kê "Cables"/"Contingency"/"Cost index"/"Line items" | Dịch toàn bộ; đơn vị "kW"/"USD" giữ nguyên |
| `frontend/src/pages/tools/Compliance.tsx` | "Compliance Checker", "Cable circuits", "Add circuit", "Run compliance check", "Overall", "X / Y passed", "Compliant"/"Non-compliant", "Total checks"/"Passed"/"Failed", "Pass"/"Fail", "Circuit N" | "Kiểm tra tuân thủ", "Mạch cáp", "Thêm mạch", "Chạy kiểm tra tuân thủ", "X / Y đạt", "Tổng kiểm tra"/"Đạt"/"Không đạt" |
| `frontend/src/pages/tools/Report.tsx` | "Report Builder", "Report title", "Prepared by", "Calculation entries", "Add entry", "Generate report", cột "Section"/"Ref"/"Description"/"Standard"/"Compliant", "Yes"/"No" | "Trình tạo báo cáo", "Tiêu đề báo cáo", "Người lập", "Mục tính toán", "Thêm mục"...; giá trị mặc định người dùng có thể sửa → dịch giá trị mặc định mới (không đụng dữ liệu đã lưu) |
| `frontend/src/pages/tools/BatchSchedule.tsx` | "Cable Schedule — Batch Sizing", "Design basis", "Circuits", "Size all circuits", "Sizing…", "All compliant"/"Review flagged circuits", nút "Excel"/"CSV", "Export failed"; tiêu đề xuất "Cable_Schedule" | Dịch nhãn; tiêu đề trang tính Excel → "Lịch cáp" hoặc giữ "Cable_Schedule" nếu là tên tệp an toàn ASCII (xem §5.4) |
| `frontend/src/pages/tools/Projects.tsx` | "Projects", "New project", "Name"/"Client"/"Project number"/"Region", "Create project", "Creating…", lỗi "Cannot load projects"/"Project name is required"/"Create failed"/"Delete failed", trạng thái rỗng | Dịch toàn bộ; không dịch dữ liệu dự án người dùng đã lưu |

### 3.5. Máy tính toán offline (frontend engines — TS)

> Lưu ý: `frontend/src/engines/*.ts` **nhân bản** engine Python backend — cùng một chuỗi tiếng Anh. Phải Việt hóa **cả hai phía một cách nhất quán**.

| Vị trí mã nguồn | Loại nội dung cần dịch | Tiêu chí hoàn thành |
|-----------------|------------------------|---------------------|
| `frontend/src/engines/errors.ts` | Không có chuỗi — chỉ định nghĩa lớp lỗi | Không đổi |
| `frontend/src/engines/electrical.ts` | Lỗi Pydantic-style ("Input should be greater than 0", "Field required", "Unknown region..."), cảnh báo "⚠️ Design current ...", "⚠️ Cable upsized ...", dòng kiểm tra tuân thủ trong `calculation_summary` | Dịch sang "Trường '...' bắt buộc", "Giá trị phải lớn hơn 0", "Khu vực không hợp lệ..."; không đổi công thức, không đổi giá trị PASS/FAIL |
| `frontend/src/engines/mechanical.ts`, `plumbing.ts`, `fire.ts` | Lỗi xác thực; tên kiểm tra `compliance_checks` (plumbing: "Catchment area adequate", "Storage days"...); trạng thái PASS/FAIL/INFO/REVIEW; dòng summary | Dịch tên kiểm tra; trạng thái PASS/FAIL chỉ áp dụng ánh xạ hiển thị "Đạt"/"Không đạt" khi render, giữ nguyên giá trị khóa |
| `frontend/src/engines/dispatch.ts` | "No offline calculator for {path}", "Invalid request" | "Không có công cụ ngoại tuyến cho {path}", "Yêu cầu không hợp lệ" |

### 3.6. Backend (API, engine, adapter, báo cáo, xuất tệp)

| Vị trí mã nguồn | Loại nội dung cần dịch | Tiêu chí hoàn thành |
|-----------------|------------------------|---------------------|
| `backend/api/auth.py` | "Invalid or missing API key..." | "Khóa API không hợp lệ hoặc thiếu. Cần tiêu đề X-API-Key." |
| `backend/api/routes/*.py` (electrical, vietnam, mechanical, plumbing, fire, boq, compliance, reports, projects, exports) | HTTPException detail; lỗi bọc "Batch sizing error:", "Cable sizing calculation error:"; tên kiểm tra compliance ("Current Carrying Capacity", "Voltage Drop", "Earth Conductor Size"...), ghi chú thất bại, mục BOQ, danh mục/discipline BOQ, ghi chú đơn giá | Dịch phần diễn giải; giữ nguyên khóa JSON (`overall_compliant`, `checks.passed`, `checks.status`...) — chỉ dịch giá trị hiển thị |
| `backend/main.py` | "An internal error occurred. Please try again." | "Đã có lỗi nội bộ. Vui lòng thử lại." |
| `backend/engines/adapters_factory.py` | "Unknown region '{region}'..." | "Khu vực không hợp lệ '{region}'. Hỗ trợ: ..." (giữ danh sách mã khu vực tiếng Anh) |
| `backend/engines/electrical/*.py`, mechanical, plumbing, fire | Cảnh báo "⚠️...", trang tính ASCII (`calculation_summary`: tiêu đề "CABLE SIZING CALCULATION SHEET", "OVERALL: ✅ COMPLIANT", "3-Phase"/"1-Phase", "WARNINGS:") | Dịch tiêu đề và dòng diễn giải trong trang tính; giữ ký hiệu ✅/❌/⚠️, đơn vị, số liệu |
| `backend/engines/` các engine + adapter GCC/Europe/India/Australia | `format_compliance_statement()` ("✅ COMPLIANT"/"❌ NON-COMPLIANT", "Standard:", "Authority:", "Details:"), nhãn loại cáp/phương pháp lắp đặt, `tariff_note`, `note` (generator/UPS) | "✅ Tuân thủ"/"❌ Không tuân thủ"; nhãn khu vực theo §3.3; giữ mã tiêu chuẩn TCVN/IEC/BS/NFPA |
| `backend/services/cable_schedule.py` | Cột xuất ["Ref", "Description", "Load (kW)", "PF", "Phases", "Length (m)", "Ib (A)", "Cable (mm²)", "Cable Type", "Method", "VD (%)", "Compliant", "Warnings"], Yes/No | Dịch tên cột ("Mã", "Mô tả", "Tải (kW)", "Hệ số PF", "Số pha", "Chiều dài (m)"...); mã cột/khóa dữ liệu không đổi |
| `backend/api/routes/exports.py` | `_cell()` — "Yes"/"No"; tên trang tính mặc định "MaMEPF Export" | "Có"/"Không"; tên trang tính (sheet) mặc định chuyển sang tiếng Việt |
| `backend/api/routes/reports.py` | Tiêu đề mặc định "Engineering Calculation Report", DISCLAIMER, methodology texts, REGIONAL_STANDARDS_HEADER, tên mục báo cáo | Dịch toàn bộ; trách nhiệm pháp lý bằng tiếng Việt có dấu |
| `backend/config.py` | Tên khu vực hiển thị "UAE - Dubai"... | Dịch phần diễn giải, giữ mã ISO/mã khu vực |
| `backend/adapters/vietnam/**`, `backend/standards_data/vietnam/*.json` | Đã tiếng Việt | Rà soát không sót; không thay đổi dữ liệu số, không mất dấu |
| `backend/models/**` | Khóa Pydantic, tên trường | KHÔNG đổi tên trường/khóa — chỉ dùng cho giao tiếp API |

### 3.7. Chế độ ngoại tuyến & Android (Capacitor)

| Vị trí mã nguồn | Loại nội dung cần dịch | Tiêu chí hoàn thành |
|-----------------|------------------------|---------------------|
| `frontend/src/main.tsx` — HashRouter khi OFFLINE | Không có chuỗi | Định danh route không đổi |
| `frontend/src/engines/dispatch.ts` | 24 POST + 1 GET offline endpoint → chuỗi lỗi offline | Dịch như §3.5 |
| Flutter/Android string resources | Thông báo hệ thống (nếu có) | Rà soát `frontend/android/**` nếu tồn tại; ưu tiên thấp |
| Lỗi engine offline | Tin nhắn lỗi khi không có máy chủ | Bằng cách dùng engine TS (§3.5), đã Việt hóa theo cùng chuẩn |

Yêu cầu ngôn ngữ **giống hệt** cho bản trực tuyến và ngoại tuyến: mọi thông điệp từ bộ máy tính toán và từ máy chủ phải bằng tiếng Việt.

---

## 4. Bảng thuật ngữ được giữ nguyên

### 4.1. Danh mục ngoại lệ (không dịch)

| Loại | Giữ nguyên |
|------|------------|
| Tên sản phẩm | MaMEPF, MaME |
| Ký hiệu/chữ viết tắt kỹ thuật | MEP, HVAC, UPS, ATS, PF, LPD, IB, IZ, BOQ, TMV, RPZ, ACH, LPD, CFC, WRAS, SWA |
| Mã tiêu chuẩn | TCVN, IEC, BS 7671, BS 5467, BS EN 1717, NFPA, AS/NZS 3008, IS 3961, NBC 2016, QCVN |
| Đơn vị & ký hiệu | kW, kVA, kVAR, A, V, m, m², mm², °C, lux, W/m², %, ms, s, Hz, l/s, L/s, m³ |
| Định danh kỹ thuật | XLPE, PVC, SWA, FRLS, COPPER, CU/AL, B1/B2/C (phương pháp lắp đặt), IP, RPZ, TMV |
| Không dịch | Đường dẫn URL, route, slug, khóa JSON, tên trường API, mã lỗi HTTP, giá trị enum gửi API ("gcc", "pass", "fail"...) |

### 4.2. Cách dịch các thuật ngữ thông dụng (chuẩn hóa)

| Tiếng Anh | Tiếng Việt |
|-----------|------------|
| Cable Sizing | Tính chọn tiết diện cáp |
| Voltage Drop | Sụt áp |
| Maximum Demand | Nhu cầu điện tối đa |
| Short Circuit | Ngắn mạch |
| Lighting Design | Thiết kế chiếu sáng |
| Power Factor Correction | Bù công suất phản kháng |
| Generator Sizing | Chọn công suất máy phát |
| UPS Sizing | Chọn công suất UPS |
| Panel Schedule | Bảng tủ phân phối |
| Cooling Load | Tải lạnh |
| Heating Load | Tải sưởi |
| Ventilation | Thông gió |
| Duct Sizing | Chọn tiết diện ống gió |
| Pipe Sizing | Chọn tiết diện ống nước |
| Drainage Sizing | Chọn tiết diện ống thoát nước |
| Pump Sizing | Chọn công suất bơm |
| Hot Water System | Hệ thống nước nóng |
| Rainwater Harvesting | Thu gom nước mưa |
| Tank Sizing | Chọn dung tích bể |
| Sprinkler Design | Thiết kế hệ thống Sprinkler |
| Fire Pump Sizing | Chọn công suất máy bơm PCCC |
| Fire Storage Tank | Bể chứa nước PCCC |
| Standpipe System | Hệ thống ống đứng PCCC |
| BOQ Generator | Trình tạo bảng dự toán (BOQ) |
| Compliance Checker | Kiểm tra tuân thủ |
| PDF Reports | Báo cáo PDF |
| Compliant / Non-compliant | Tuân thủ / Không tuân thủ |
| Pass / Fail | Đạt / Không đạt |
| Warnings | Cảnh báo |
| Calculate / Calculating… | Tính toán / Đang tính toán… |
| Export failed | Xuất tệp thất bại |
| Something went wrong | Đã có lỗi xảy ra |

Quy tắc: **không coi cả câu tiếng Anh là thuật ngữ chuyên ngành** — chỉ ký hiệu/viết tắt/mã tiêu chuẩn trong câu được giữ, phần diễn giải bao quanh phải dịch.

---

## 5. Quy tắc kỹ thuật

### 5.1. Khai báo ngôn ngữ trang

- `frontend/index.html`: `<html lang="en">` → `<html lang="vi">`. Bỏ cơ chế đổi `lang="vi"` cục bộ container trong `VietnamElectrical.tsx` nếu trùng lặp, hoặc giữ nguyên — chấp nhận khi không gây xung đột.
- Toàn bộ chuỗi tiếng Việt trong JSX, engine TS, engine Python phải giữ nguyên dấu (đảm bảo tệp nguồn mã hóa UTF-8, không dùng escape ASCII cho ký tự có dấu trong chuỗi hiển thị).

### 5.2. Bảo toàn dữ liệu & tính toán

- **KHÔNG đổi:** công thức tính, giá trị an toàn/limit, điều kiện PASS/FAIL, thứ tự kiểm tra, cách parse số (dấu thập phân), khóa JSON, tên trường Pydantic, route API, slug, `id` module.
- Dữ liệu người dùng đã lưu (SQLite `backend/db.py`, localStorage) **không dịch, không ghi đè**.
- Giá trị gửi API giữ nguyên; chỉ ánh xạ sang tiếng Việt **lúc hiển thị** (map value→label khi render, không map lúc gửi).

### 5.3. Không coi cả câu tiếng Anh là thuật ngữ

- Ví dụ sai: `"Something went wrong"`, `"Enter parameters and press Calculate."`, `"Cannot reach the calculation engine..."`, `"Unit rates are indicative only..."` là câu diễn giải — phải dịch.
- Ví dụ đúng: trong câu "XLPE Copper (90 °C)" → "Cáp đồng XLPE (90 °C)"; trong "C — Clipped direct to surface" → "C — Kẹp trực tiếp lên bề mặt" (giữ mã "C").

### 5.4. Tệp xuất & encoding

- **CSV:** đã dùng `utf-8-sig` (BOM) → Excel mở dấu tiếng Việt đúng. Yêu cầu giữ nguyên cơ chế này sau khi dịch tiêu đề cột.
- **XLSX:** openpyxl UTF-8 sẵn → không cần xử lý thêm; tên sheet và tiêu đề tiếng Việt được chấp nhận.
- **Tên tệp tải xuống:** `_safe_filename()` hiện chỉ giữ ASCII (`[^A-Za-z0-9_-]` → `_`). Yêu cầu: giữ tên tệp mặc định ASCII an toàn (giá trị tiếng Việt cho tên hiển thị); nếu dịch tên tệp thì phải mở rộng hàm cho phép ký tự Unicode, hoặc không đổi.
- **Yêu cầu tối thiểu về phông chữ trong XLSX:** giữ font mặc định của openpyxl (Calibri) — Excel tự hiển thị dấu tiếng Việt; không yêu cầu bổ sung định dạng xuất mới.
- **PDF:** backend KHÔNG tạo PDF (chỉ trả JSON để frontend render). Nếu render PDF ở frontend, chọn font hỗ trợ dấu tiếng Việt (Roboto/Noto Sans/Inter — Inter đã dùng trên web: cần kiểm chứng glyph tiếng Việt trước khi dùng cho PDF; ưu tiên Roboto/Noto Sans khi nghi ngờ).

### 5.5. Khai báo ngôn ngữ rõ ràng

- Đặt `lang="vi"` một lần ở `frontend/index.html`.
- Không thay đổi cách phân tích số (JS `Number()`, `parseFloat`, Python `Decimal/float`) — đầu vào số vẫn dùng dấu chấm thập phân ở mức dữ liệu; hiển thị có thể dùng `Intl.NumberFormat("vi-VN")` tại lớp render nếu cần, nhưng không bắt buộc.

---

## 6. Nghiệm thu

### 6.1. Tiêu chí nghiệm thu

1. **Không còn tiếng Anh do ứng dụng tạo ra** ngoài danh mục ngoại lệ §4.1. Rà soát bằng cách scan chuỗi hiển thị từ các vị trí §3 (frontend + backend).
2. **Đầy đủ trạng thái màn hình:** ban đầu (chưa nhập), có kết quả, dữ liệu rỗng, nhập sai (lỗi xác thực), mất kết nối (offline/off API), lỗi máy chủ (500/429).
3. **Đầy đủ chế độ:** trực tuyến (web), ngoại tuyến (engine TS), Android Capacitor; máy tính và màn hình điện thoại; không mất dấu, không cắt chữ, không vỡ bố cục (flex/grid không phá vỡ với nhãn dài hơn).
4. **Tệp xuất:** mở file `.xlsx` và `.csv` xuất từ Batch Schedule — kiểm tra tiêu đề/tên cột/ghi chú tiếng Việt có dấu; CSV mở trong Excel không lỗi mã hóa (utf-8-sig).
5. **Kết quả tính toán, dữ liệu lưu, giao tiếp API không đổi:** test backend (pytest) và test frontend (vitest) pass; so sánh response API trước/sau localization cho cùng bộ input (ít nhất 1 request mỗi nhóm route).
6. **Khóa dữ liệu/định danh không đổi:** `id`, `slug`, `key`, tên trường Pydantic, route giữ nguyên.

### 6.2. Danh sách kiểm tra nghiệm thu theo nhóm

| Nhóm | Kiểm tra |
|------|----------|
| Khung & điều hướng | Mọi nhãn Navbar/Footer/404/ThemeToggle/RowEditor bằng tiếng Việt, aria-label tiếng Việt |
| Trang chủ & danh mục | Hero, thẻ, counter, bộ lọc, tên 26 công cụ tiếng Việt |
| Trang tính toán (21 config + 3 trang riêng) | Mỗi công cụ: nhãn trường, tùy chọn, nút, trạng thái chờ, chỉ số, bảng, cảnh báo, badge, trạng thái rỗng — tiếng Việt |
| Tools (5 trang) | BOQ/Compliance/Report/BatchSchedule/Projects: nhãn, nút, lỗi, trạng thái rỗng tiếng Việt; không dịch dữ liệu người dùng |
| Engine TS (offline) | Lỗi xác thực, cảnh báo, summary tiếng Việt; PASS/FAIL khóa không đổi |
| Engine Python + adapter | Cảnh báo, trang tính ASCII, compliance statement, nhãn adapter tiếng Việt |
| Báo cáo & xuất | Tiêu đề, tên cột, tên sheet, ghi chú, disclaimer tiếng Việt; CSV utf-8-sig; tên tệp hiển thị có dấu hoặc giữ ASCII |
| Lang & encoding | `lang="vi"`; chuỗi trong mã không escape dấu; số không đổi cách parse |

### 6.3. Kịch bản nghiệm thu chi tiết

| # | Kịch bản | Bước thực hiện | Kết quả mong đợi |
|---|----------|---------------|------------------|
| 1 | Trạng thái ban đầu | Mở `/`, `/modules`, mỗi công cụ | 100% nhãn tiếng Việt có dấu |
| 2 | Kết quả tính toán | Nhập hợp lệ → Tính toán | Bảng/chỉ số/badge tiếng Việt, số liệu không đổi so với trước Việt hóa |
| 3 | Dữ liệu rỗng | Mở công cụ chưa nhập, trang Projects chưa có dự án | Thông điệp trạng thái rỗng tiếng Việt |
| 4 | Nhập sai | Nhập giá trị âm/NaN/chuỗi vào trường số | Thông điệp lỗi xác thực tiếng Việt |
| 5 | Mất kết nối | Tắt backend, chế độ máy bay | Thông điệp "Không kết nối được..." tiếng Việt |
| 6 | Lỗi máy chủ | HTTP 500/429 | Thông điệp tiếng Việt, không hiển thị stack trace |
| 7 | Ngoại tuyến Android | Build Capacitor, chạy không mạng | Toàn bộ như trực tuyến (engine TS) |
| 8 | Xuất Excel/CSV | Batch Schedule → xuất | Tiêu đề cột tiếng Việt; CSV có BOM; mở Excel không lỗi ký tự |
| 9 | Di động & desktop | Test 375px và 1440px | Nhãn dài không vỡ bố cục, không cắt chữ |
| 10 | So sánh API | Gửi cùng input trước/sau Việt hóa | JSON response (khóa + giá trị số) không đổi |

---

## 7. Hướng dẫn triển khai & thứ tự thực hiện

1. **Bước 1 — Khung & điều hướng:** `index.html` (`lang="vi"`), Navbar, Footer, NotFound, ThemeToggle, RowEditor.
2. **Bước 2 — Trang chủ & danh mục:** Home, Modules, `data/modules.ts`, `data/calculators.tsx` (khối lượng lớn nhất, ~450+ chuỗi — tách làm nhiều commit nhỏ theo phân ngành).
3. **Bước 3 — Trang công cụ riêng:** CalculatorPage, CableSizing, CoolingLoad (VietnamElectrical chỉ rà soát).
4. **Bước 4 — Tools:** BOQ, Compliance, Report, BatchSchedule, Projects.
5. **Bước 5 — Engine TS:** electrical, mechanical, plumbing, fire, dispatch (không đổi công thức, giống chuỗi backend).
6. **Bước 6 — Backend:** auth, main, adapters_factory, engines Python, adapters khu vực, compliance, boq, reports, exports, services/cable_schedule, config.
7. **Bước 7 — Nghiệm thu:** chạy vitest + pytest, scan chuỗi tiếng Anh còn lại, kiểm tra tệp xuất, kiểm tra trực tuyến/ngoại tuyến/di động theo §6.3.

Cả hai phía (TS & Python) phải dùng **bộ chuỗi đã dịch giống nhau** (bảng đối chiếu ở §4.2) để bản trực tuyến và ngoại tuyến hiển thị nhất quán.

---

*Hết tài liệu.*
