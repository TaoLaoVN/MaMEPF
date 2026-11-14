# MaMEPF

Ứng dụng tính MEP (điện, HVAC, nước, PCCC), có luồng điện Việt Nam tại `/calc/vietnam-electrical`.

- Kế hoạch: [docs/MAME-PLAN.md](docs/MAME-PLAN.md). Trạng thái và việc còn lại nằm cùng trong kế hoạch này.

## Kiến trúc

- Frontend: React 18 + TypeScript + Vite + Tailwind; trang chính `frontend/src/pages/calculators/VietnamElectrical.tsx` gọi API, không lặp bảng tra ở client. Máy tính tổng quát có bộ máy ngoại tuyến `frontend/src/engines/` để dùng khi offline.
- Backend: FastAPI; route `backend/api/routes/vietnam.py` ↔ adapter `backend/adapters/vietnam/electrical_adapter.py` đọc dữ liệu định phiên bản trong `backend/standards_data/vietnam/`; engine `backend/engines/electrical/vietnam_sizing.py` tính chọn và trả checks/warnings/assumptions/sources.
- Luồng một hướng: nhập thông số → Pydantic chặn giá trị ngoài phạm vi → trả kết quả kèm nguồn, không có trường "TCVN compliant".

## Chạy trên Windows

Môi trường nằm trong thư mục dự án. Mở PowerShell tại `D:\OneDrive\Project-AI\React - MaME`:

```powershell
.\scripts\start-mame.ps1
```

Mở http://127.0.0.1:5173/calc/vietnam-electrical. API docs: http://127.0.0.1:8000/docs.
Chỉ lắng nghe localhost. Log và PID nằm trong `work/runtime/`, không đưa vào Git.
Nếu cổng bận: `.\scripts\start-mame.ps1 -ApiPort 8010 -WebPort 5174`.
Dừng đúng các tiến trình đã khởi động: `.\scripts\stop-mame.ps1`.

## Cài lại môi trường

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-mame.lock.txt
npm.cmd --prefix frontend ci
.\scripts\start-mame.ps1
```

## Kiểm thử

```powershell
.\.venv\Scripts\python.exe -m pytest -q
npm.cmd --prefix frontend run build
npm.cmd --prefix frontend run lint
.\.venv\Scripts\python.exe -m ruff check backend/adapters/vietnam backend/models/vietnam.py backend/engines/electrical/vietnam_sizing.py backend/api/routes/vietnam.py backend/tests/test_vietnam.py backend/main.py
```

## API Việt Nam

- `GET /api/vietnam/standards`: phạm vi, dãy tiết diện, cách lắp, registry TCVN, bảng hài E.52.1 và trạng thái kiểm chứng.
- `POST /api/vietnam/cable-sizing`: yêu cầu có `load_kw`; xem Swagger cho tất cả đầu vào (gồm hài bậc ba, tuyến song song, hệ nối đất TN/TT, PE, thời gian cắt). UI luôn gửi rõ điện áp (220/380 chỉ là mặc định có thể sửa).
- `status=preliminary`: các phép kiểm tra có dữ liệu chưa thấy lỗi; vẫn còn mục chưa kiểm tra.
- `status=failed`: không tìm được dây hoặc có kiểm tra không đạt; không được dùng như phương án đã chốt.
- `selected_cable=null`: không có dây trong dải hỗ trợ. `largest_candidate` chỉ để chẩn đoán, không phải đề xuất đạt.
- `checks[].status`: `pass`, `fail`, `not_checked`. Không có trường “TCVN compliant”.

## Phạm vi phase 0–3

Dây đồng hoặc nhôm PVC/XLPE 1,5–240 mm² (nhôm tối thiểu 10 mm² theo Bảng 52.2); A1–G trong đó D1/D2 chôn đất, E/F trong không khí tự do có nhóm mạch B.52.17 hàng 1, G một mạch độc lập; 1 pha hai dây mang tải hoặc 3 pha cân bằng ba dây mang tải; một tuyến hoặc tới 6 tuyến song song giống hệt nhau; 1–9 mạch đồng nhất bó sát nhau. PVC 10–45 °C; XLPE 10–80 °C.

Tính dòng tải, hiệu chỉnh nhiệt độ/nhóm, hài bậc ba theo Bảng E.52.1 (cáp bốn/năm lõi), chọn dây đồng thời với In và I2 nếu có, sụt áp có cosφ và điện kháng, cộng sụt áp phía trước. So sánh khả năng cắt với dòng ngắn mạch do người dùng cung cấp; kiểm tra đoạn nhiệt I²t theo Bảng 43A của TCVN 7447-4-43:2010; thời gian cắt theo hệ nối đất TN/TT theo Bảng 41.1 của TCVN 7447-4-41:2010 (TN: Zs×Ia≤U0; TT: RA×IΔn≤50 V); tiết diện PE theo TCVN 7447-5-54:2015. Không tự tính dòng ngắn mạch, không chọn mã CB/RCD thực tế; chưa kiểm tra động cơ, chọn lọc, hài bậc khác, chịu nhiệt I²t của thiết bị, thời gian cắt khi thiếu dữ liệu hệ nối đất.

TCVN có nhiều phần. Registry hiện có 6 tiêu chuẩn liên quan, trong đó 4 phần đã đọc tài liệu và triển khai một phần; không có nghĩa đã áp dụng toàn bộ. Bảng dữ liệu và công thức chỉ bao phủ phạm vi công bố. Giữ file LICENSE.

## Quyết định kỹ thuật chính

- Không thêm `vietnam` vào enum khu vực dùng chung: các module HVAC/plumbing/fire chưa có quy tắc TCVN, thêm global sẽ ngụ ý sai. Các máy tính tổng quát giữ hồ sơ tham khảo quốc tế và ghi rõ điều đó (xem [docs/VIETNAM-TOOLS.md](docs/VIETNAM-TOOLS.md)).
- Sử dụng nhánh bảng đi dây TCVN 7447-5-52:2010 (tương đương IEC 60364-5-52:2009) trực tiếp; không đổi nhãn bảng BS. F/G bắt đầu từ 25 mm², không nội suy (xem [docs/VIETNAM-INSTALLATION-METHODS.md](docs/VIETNAM-INSTALLATION-METHODS.md)).
- I2 là dữ liệu thiết bị người dùng khai báo; không mặc định mọi CB có I2/In = 1,45.
- OneDrive có thể chậm khi đồng bộ `node_modules`/`.venv`; môi trường cục bộ, không commit runtime (`work/runtime/` chỉ chứa log và PID).
