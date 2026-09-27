# MaMEPF — Kế hoạch triển khai

Ngày lập: 27/09/2026. Dự án: `D:\OneDrive\Project-AI\React - MaME`.
Baseline: `f53605a68bf01cec2fb68cf235ae8874f81112ce`, MIT; giữ nguyên LICENSE và lịch sử.
Nhánh làm việc: `mame/tcvn-phase-0-2`. Chưa tạo repository từ xa hoặc triển khai công khai.

## Mục tiêu và nguyên tắc

Ứng dụng tính điện bằng tiếng Việt: tính dòng tải, chọn tiết diện dây, kiểm tra sụt áp và phối hợp CB. Tiếp tục dùng React/TypeScript/Tailwind và FastAPI. Mỗi kết quả có giả thiết, nguồn dữ liệu, phiên bản tiêu chuẩn, kiểm tra đạt/không đạt/chưa kiểm tra. Không đồng nhất kết quả các phép kiểm tra với chứng nhận tuân thủ toàn bộ TCVN.

TCVN được tra trên internet theo yêu cầu người dùng. Danh mục VSQI dùng xác minh số hiệu/phiên bản/tình trạng; bản tiêu chuẩn dùng đối chiếu điều khoản và số liệu. Lưu URL, ngày truy cập, trang/bảng, SHA-256 bản đã đọc. Không đưa toàn bộ PDF tiêu chuẩn vào Git. Không lấy bảng BS rồi đổi nhãn TCVN.

## Phase 0 — Nền dự án và kiểm tra upstream — HOÀN THÀNH

- [x] Kiểm tra thư mục đích; giữ lịch sử và bản quyền.
- [x] Chốt phạm vi phase 0–2 trong tài liệu này.
- [x] Cài môi trường Python riêng và dependency frontend từ lockfile.
- [x] Chạy baseline test/build, lưu lỗi có sẵn và phiên bản môi trường.
- [x] Ghi kiến trúc, cách chạy local, phạm vi dữ liệu và các quyết định kỹ thuật.

## Phase 1 — Hồ sơ tiêu chuẩn và dữ liệu Việt Nam — HOÀN THÀNH

- [x] Registry TCVN có số hiệu/năm, tương đương IEC, nguồn, ngày tra và mức độ kiểm chứng.
- [x] Ưu tiên TCVN 7447-5-52:2010 (đi dây), 7447-4-43:2010 (quá dòng); catalog tham chiếu 7447-4-41:2010, 7447-5-54:2015, 6434-1:2008, 6592-2:2009.
- [x] Adapter Việt Nam riêng, dữ liệu định phiên bản, phân biệt 2/3 dây mang tải; tra dòng theo tiết diện và phương pháp lắp đặt.
- [x] Bản đầu giới hạn dây đồng PVC/XLPE, cách lắp B1/B2/C trong không khí, mạch đơn; công bố chính xác miền dữ liệu hỗ trợ.
- [x] Hệ số nhiệt độ và nhóm mạch có nguồn. Dữ liệu ngoài miền phải báo lỗi, không tự đổi phương pháp hay kẹp giá trị vào biên.
- [x] API đọc danh mục/phạm vi/nguồn để giao diện dùng chung, không lặp bảng tra ở frontend.

## Phase 2 — Luồng tính điện có thể sử dụng và kiểm thử — HOÀN THÀNH

- [x] API tính dòng tải một/ba pha, dây–CB–sụt áp; chọn đồng thời dây đủ tải, đủ bảo vệ quá tải, đủ giới hạn sụt áp.
- [x] Kiểm tra Ib ≤ In ≤ Iz và I2 ≤ 1,45 Iz. I2 là dữ liệu thiết bị do người dùng khai báo; không mặc định mọi MCCB giống MCB.
- [x] Tính sụt áp có cosφ, chiều dài một chiều, điện trở suất và điện kháng, có nguồn/giả thiết hiển thị.
- [x] CB tự chọn cấp dòng hoặc nhập dòng cố định; nhập khả năng cắt và dòng ngắn mạch dự kiến để so sánh. Thiếu dữ liệu được ghi “chưa kiểm tra”.
- [x] UI tiếng Việt: form có đơn vị, kiểm tra nhập, kết quả/nguồn và lỗi rõ ràng; thay đổi đầu vào không giữ kết quả cũ như còn hiệu lực.
- [x] Không tìm được tiết diện: trả kết quả không đạt, không gọi cáp lớn nhất là phương án đạt.
- [x] Kiểm thử tính tay độc lập, biên chọn CB/dây, giới hạn dữ liệu, lỗi API, hồi quy upstream; build/lint frontend; smoke test trình duyệt desktop/mobile.
- [x] Ghi hướng dẫn chạy, kết quả kiểm thử, hạn chế và backlog.

## Phase 3 — Mở rộng tính toán và bảo vệ — HOÀN THÀNH (phần có dữ liệu đã đối chiếu)

- [x] Nhôm: cột nhôm của B.52.2–B.52.5 và B.52.11/B.52.13 (đọc trực tiếp bản scan, đã zoom đối chiếu ô nghi ngờ); tiết diện nhôm tối thiểu 10 mm² theo Bảng 52.2 (524.1).
- [x] Nhóm mạch E/F trong không khí theo B.52.17 hàng 1; G giữ một mạch (B.52.1 không cho G hệ số nhóm). Chôn đất D1/D2 đã có từ phase 1–2.
- [x] Hài bậc ba: Bảng E.52.1 (Phụ lục E — quy định) cho cáp bốn/năm lõi; bài tính mẫu E.52.2 làm test độc lập; quy tắc trung tính 524.2.1/524.2.2.
- [x] Nhiều tuyến song song: 523.7 (điều kiện chia dòng đều), mỗi tuyến mang Ib/m, sụt áp theo dòng mỗi tuyến, cảnh báo cáp một lõi > 50 mm² đồng / 70 mm² nhôm cần cấu hình Phụ lục H.
- [x] I²t: TCVN 7447-4-43:2010, 434.5.2 + Bảng 43A (k đã đọc từ bản scan, zoom xác nhận hàng Nhôm).
- [x] Thời gian cắt theo hệ nối đất: TCVN 7447-4-41:2010, Bảng 41.1 (đã tải bản có text, SHA-256 ghi registry), 411.3.2.2–4; TN: Zs×Ia≤U0 (411.4.4); TT: RA×IΔn≤50 V (411.5.3); nhắc RCD ≤30 mA theo 415.1.
- [x] PE: TCVN 7447-5-54:2015, Bảng 54.2 (cùng vật liệu), công thức 543.1.2 với k từ Bảng A.54.4, hạn chế TT 25/35 mm² (543.1.1).
- [ ] Chưa làm — cần dữ liệu thiết bị/tài liệu chưa có: tính ngắn mạch mạng, RCD/RCBO chọn mã thực tế, động cơ, chọn lọc; nhiệt trở đất khác 2,5 K·m/W cần phương pháp IEC 60287. Các mục này hiển thị “chưa kiểm tra”, không giả vờ đạt.

Nghiệm thu phase 3: mỗi nhóm dữ liệu có bài tính mẫu độc lập (test backend + test TS offline giống hệt), nguồn và SHA-256 ghi trong registry/data files; UI chỉ mở trường khi có phép kiểm tra tương ứng.

## Phase 4 — Đã loại bỏ khỏi dự án (quyết định 27/09/2026)

Hồ sơ dự án/báo cáo PDF/Excel và nhập catalogue không còn trong phạm vi. Nếu cần lại, lập kế hoạch riêng.

## Phase 5 — Phát hành — HOÀN THÀNH (mức nội bộ)

- [x] Audit dependency: pip-audit trên lockfile (không có lỗ hổng đã biết); npm audit (còn 10 mục ở chuỗi công cụ dev: vite/vitest/esbuild/eslint/capacitor-cli — không vào bundle production, nâng cấp lớn để xử lý triệt để ghi trong backlog).
- [x] CI hiện có chạy ruff + pytest + coverage và lint/build frontend; đã xác nhận còn phù hợp sau phase 3.
- [x] Backup/quyền truy cập: dự án nằm trong OneDrive; runtime log/PID không commit (`/work/` trong .gitignore); PDF tiêu chuẩn chỉ lưu `work/references/`.
- [x] Offline: máy tính tổng quát chạy bộ máy ngoại tuyến; trang Điện Việt Nam dùng cùng engine offline `vietnam.ts` khi đóng gói `VITE_OFFLINE=1`.
- [ ] Rà soát chuyên môn với bài tính thực tế và quản lý thay đổi tiêu chuẩn — cần kỹ sư phụ trách; giữ nguyên nhắc nhở “chưa thẩm tra độc lập”.
- [ ] Triển khai public chỉ khi có yêu cầu.

## Quyết định kiến trúc

Luồng Việt Nam dùng endpoint và adapter có kiểu dữ liệu riêng. Không thêm `vietnam` vào enum khu vực dùng chung ở giai đoạn này: các module khác chưa có quy tắc Việt Nam, thêm global sẽ gây ngộ nhận hoặc dùng fallback. Giữ các trang tính sẵn để tham khảo; thêm lối vào rõ ràng “Điện Việt Nam”. API trả cấu trúc checks và missing checks, không trả “TCVN compliant=true”.

## Rủi ro cần quản lý

- Bản công khai trên internet có thể là scan/lỗi OCR: đọc hình bảng gốc và ghi tọa độ nguồn; không sao chép mù từ OCR. Các ô nghi ngờ (B.52.4 nhôm D2 hàng 120/150) đã zoom xác nhận.
- Bản 4-41/5-54 lưu trữ là bản của bên thứ ba (có watermark): đã ghi URL + SHA-256; khi có bản chính thức VSQI cần đối chiếu lại.
- Phiên bản IEC mới hơn không tự động thay thế phiên bản TCVN tương đương.
- Chọn In chưa đủ chọn thiết bị thực tế: phải có dữ liệu khả năng cắt, đặc tính tác động, phối hợp và điều kiện sử dụng.
- OneDrive có thể chậm khi đồng bộ node_modules/.venv; dùng môi trường cục bộ và không commit runtime.
- Những module kế thừa chưa được audit không được gắn nhãn đã kiểm chứng.

## Nhật ký và kết quả

Xem `MAME-STATUS.md` sau mỗi đợt thực hiện để biết hạng mục đã xong, lệnh kiểm thử và phần còn lại.
