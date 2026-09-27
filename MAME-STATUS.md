# MaMEPF — Trạng thái thực hiện

Cập nhật: 27/09/2026 (đợt 2). Đối chiếu với `docs/MAME-PLAN.md`.

## Nhật ký

### 27/09/2026 — Đợt 1: hoàn tất phase 0–2

- Xem mục "Đợt 1" trước đó bên dưới; môi trường, adapter, dữ liệu bảng tra đồng, API và UI cơ bản.

### 27/09/2026 — Đợt 2: phase 3 (phần có dữ liệu đã đối chiếu) và phase 5

**Dữ liệu mới — tất cả đọc trực tiếp từ bản scan/PDF đã tải, ghi URL + SHA-256:**

- Nhôm: cột nhôm của B.52.2 (PVC 2 dây), B.52.3 (XLPE 2 dây), B.52.4 (PVC 3 dây), B.52.5 (XLPE 3 dây) và B.52.11/B.52.13 (không khí tự do E/F/G). Ô nghi ngờ (B.52.4 nhôm, cột D2, hàng 120/150) đã phóng to xác nhận: 169/189. Tiết diện nhôm tối thiểu 10 mm² theo Bảng 52.2 (524.1).
- Hài bậc ba: Bảng E.52.1 (Phụ lục E — quy định, PDF 75–76) và bài tính mẫu E.52.2 (39 A → 45 A khi 20% → 54,4 A khi 40% → 58,5 A khi 50%) dùng làm test độc lập. Quy tắc trung tính 524.2.1/524.2.2.
- Song song: 523.7 (PDF 19) — điều kiện chia dòng đều; Phụ lục H tham khảo cấu hình.
- I²t: TCVN 7447-4-43:2010, 434.5.2 + Bảng 43A; hàng Nhôm đã zoom xác nhận (76/68/66/57/94/93).
- Thời gian cắt: TCVN 7447-4-41:2010 (bản có text, SHA-256 `1214efbc…`) — Bảng 41.1 (TN: 0,8/0,4/0,2/0,1 s; TT: 0,3/0,2/0,07/0,04 s theo U0), mạch phân phối TN 5 s / TT 1 s, TN: Zs×Ia≤U0 (411.4.4), TT: RA×IΔn≤50 V (411.5.3), RCD ≤30 mA ổ cắm ≤20 A (415.1).
- PE: TCVN 7447-5-54:2015 (bản lưu trữ, SHA-256 `56c1fb23…`) — Bảng 54.2 (S≤16→S; ≤35→16; >35→S/2), công thức 543.1.2 (t≤5 s), k từ Bảng A.54.4, hạn chế TT 25 mm² đồng/35 mm² nhôm.
- Nhóm mạch E/F: B.52.17 hàng 1 áp dụng cho B.52.2–B.52.13; G giữ một mạch (B.52.1 cột 9 là “–”).

**Engine (backend + TS offline đồng bộ):**

- `VietnamSizingRequest` thêm 10 trường: `protection_trip_time_s`, `third_harmonic_pct`, `parallel_runs`, `earthing_system`, `circuit_role`, `fault_loop_zs_ohm`, `protection_ia_a`, `rcd_idn_ma`, `earth_resistance_ra_ohm`, `pe_size_mm2`.
- Kết quả thêm: `parallel_runs`, `per_run_current_a`, `harmonic_factor`, `harmonic_basis`, `neutral_current_a`, `thermal_min_size_mm2`, `pe_required_mm2`, `required_disconnection_s`, `u0_v`; checks mới `pe_size`; `thermal_fault` và `shock` giờ tính được khi đủ đầu vào, thiếu dữ liệu vẫn “chưa kiểm tra”.
- Dữ liệu ngoài 3 file mới: `tcvn_7447_4_43.json`, `tcvn_7447_4_41.json`, `tcvn_7447_5_54.json` (phiên bản, nguồn, SHA-256, trang).
- UI thêm: chọn vật liệu (4 loại), % hài bậc ba, số tuyến song song, hệ nối đất TN/TT + vai trò mạch + Zs/Ia/RA/IΔn, tiết diện PE, thời gian cắt. Offline (`VITE_OFFLINE=1`) dùng cùng logic qua `vietnam.ts`.

**Chưa làm (thiếu dữ liệu thiết bị/tài liệu):** tính ngắn mạch mạng, chọn mã RCD/RCBO thực tế, động cơ, chọn lọc, nhiệt trở đất khác 2,5 K·m/W. Hiển thị trung thực là “chưa kiểm tra”.

**Phase 5:** pip-audit trên lockfile: không có lỗ hổng đã biết. npm audit: 13 → 10 sau `npm audit fix`; số còn lại thuộc chuỗi công cụ dev (vite 5/vitest/esbuild/eslint/capacitor-cli), không vào bundle production; xử lý triệt để cần nâng cấp lớn — ghi backlog. CI hiện có đã phù hợp. `/work/` (PDF, log) không vào Git.

## Kết quả kiểm thử (27/09/2026, đợt 2)

| Lệnh | Kết quả |
|---|---|
| `.\.venv\Scripts\python.exe -m pytest -q` | 339 passed (tăng từ 293; có 46 test phase 3 mới) |
| `npx vitest run` (frontend) | 206 passed, 8 file (tăng từ 198) |
| `npx tsc -b --noEmit`, `npm run lint`, `npm run build` | 0 lỗi |
| `ruff check` khối Vietnam | All checks passed |
| `pip_audit -r requirements-mame.lock.txt` | No known vulnerabilities |
| `npm audit` | 10 mục dev-toolchain (đã ghi nhận) |

Bài tính mẫu độc lập đã mã hóa thành test:

- E.52.2 (TCVN 7447-5-52:2010): 39 A → 6 mm²; 20% hài → 10 mm² (0,86); 40% → 10 mm² theo trung tính; 50% → 16 mm².
- Bảng 43A: 6 kA/0,2 s PVC đồng k=115 → S ≥ 23,3 mm²; XLPE đồng k=143 → 9,4 mm².
- Bảng 41.1: 220 V TN mạch cuối 0,4 s; 400 V (U0 = 230,9 V) rơi dải 230–400 → 0,2 s; TN phân phối 5 s; TT: 8 Ω × 30 mA = 0,24 ≤ 50 V.
- Bảng 54.2: 16 mm² → PE 16; 185 mm² → PE 92,5; công thức 543.1.2: 6 kA/0,2 s, k=143 → 18,8 mm².
- Nhôm: spot check 13 ô trên 6 bảng đã scan; chọn bắt đầu từ 10 mm².

## Hạn chế đã công bố

Xem README §Phạm vi phase 0–2 (đã cập nhật) và `/api/vietnam/standards` (limitations). Nhấn mạnh:

- Hài bậc ba chỉ xử lý theo Bảng E.52.1 cho cáp bốn/năm lõi; cáp một lõi bị từ chối tính hài, cần chọn riêng theo dòng trung tính.
- Tuyến song song giả thiết chia dòng đều theo 523.7; cáp một lõi > 50 mm² đồng/70 mm² nhôm chỉ cảnh báo cần cấu hình Phụ lục H.
- Bản 4-41/5-54 là bản lưu trữ bên thứ ba (có watermark); khi có bản VSQI chính thức cần đối chiếu lại — URL và SHA-256 đã ghi trong registry.
- Động cơ, chọn lọc, ngắn mạch mạng, mã thiết bị thực tế: chưa kiểm tra.

## Backlog

1. Nâng cấp vite/vitest/capacitor để xử lý sạch 10 cảnh báo npm audit còn lại (breaking changes).
2. Tính ngắn mạch mạng, động cơ, chọn lọc, RCD/RCBO theo catalogue — cần tài liệu tiêu chuẩn/thiết bị tương ứng, mỗi nhóm một đợt đối chiếu riêng.
3. Nhiệt trở đất khác 2,5 K·m/W theo IEC 60287-2-1 (B.52.16 gửi chi tiết).
4. Rà soát chuyên môn với bài tính thực tế (phase 5 mục cuối).
5. Triển khai public chỉ khi có yêu cầu.

## Cách chạy và kiểm thử

Xem [README.md](README.md): `.\scripts\start-mame.ps1`, dừng bằng `.\scripts\stop-mame.ps1`. Bộ lệnh kiểm thử trong README §Kiểm thử.

---

## Lưu trữ đợt 1 (27/09/2026 — phase 0–2)

- Phase 0: môi trường `.venv` (Python 3.14) và `frontend/node_modules` từ lockfile; baseline build/test chạy được.
- Phase 1: adapter `backend/adapters/vietnam/`, dữ liệu bảng tra `backend/standards_data/vietnam/`, registry 6 TCVN với URL VSQI, ngày tra, SHA-256, mức triển khai.
- Phase 2: engine chọn dây + CB, sụt áp, 6 phép kiểm tra; UI tiếng Việt `/calc/vietnam-electrical`; kiểm thử 293 backend + 198 frontend.
