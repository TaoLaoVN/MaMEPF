# Phương pháp lắp đặt dây/cáp — bản dữ liệu 2026.09.27.2

Trang Điện Việt Nam hỗ trợ A1, A2, B1, B2, C, D1, D2, E và các biến thể F tam giác, F phẳng, G ngang, G đứng. Tổng cộng 12 lựa chọn. Hình SVG tự vẽ là sơ đồ mặt cắt minh họa, không sao chép hình tiêu chuẩn và không theo tỷ lệ.

## Nguồn đối chiếu

[TCVN 7447-5-52:2010, bản scan](https://cdn.ahit.vn/tanbinhres/wp-content/uploads/2020/08/27225049/TCVN-7447-5-52-2010.pdf):

- B.52.2–5, PDF trang 45–48: thêm cột A1/A2/D1/D2 cho PVC/XLPE, 2/3 ruột mang tải.
- B.52.10, PDF trang 53: cáp đồng PVC trong không khí tự do.
- B.52.12, PDF trang 55: cáp đồng XLPE trong không khí tự do.
- B.52.15–16, PDF trang 58: nhiệt độ đất và điều kiện nhiệt trở đất.
- B.52.18–19, PDF trang 60–61: nhóm cáp/ống chôn đất đặt sát nhau.
- B.52.1 và B.52.6.1(e), PDF trang 42–44: bố trí phương pháp, điều kiện thoát nhiệt và khe hở đến vách.

Số trang trên là số trang PDF bắt đầu từ 1; số trang in trong tài liệu lớn hơn 1. Các ô bổ sung được đọc trực tiếp từ bản scan. Chưa thẩm tra độc lập toàn bộ thiết kế.

## Miền áp dụng

- Đồng PVC/XLPE, 1,5–240 mm². Dữ liệu B1/B2/C cũ được giữ nguyên.
- F/G bắt đầu từ 25 mm² vì bảng để trống các tiết diện nhỏ hơn. Không nội suy hoặc lấy bảng E thay thế.
- F tam giác và G chỉ ba pha; F phẳng có hai hoặc ba ruột mang tải.
- E/F/G hiện giới hạn một mạch độc lập; yêu cầu nhóm nhiều mạch được từ chối rõ ràng. Chưa triển khai B.52.20/21 cho từng loại máng/thang và cách xếp nhiều mạch.
- D1: mỗi mạch cáp nhiều lõi trong một ống riêng, các ống đặt sát nhau. D2: các mạch đặt sát nhau, hệ số nhóm tại độ sâu 0,7 m. Đất 2,5 K·m/W; chưa hiệu chỉnh nhiệt trở đất khác, đất khô hoặc độ sâu khác.
- Nhiệt độ không khí dùng B.52.14; nhiệt độ đất dùng B.52.15, làm tròn lên mốc nhiệt độ cao hơn. Phạm vi PVC không khí vẫn 10–45 °C; PVC đất 10–60 °C; XLPE 10–80 °C.
- Hình và chú thích không thay thế việc kiểm tra điều kiện thực tế, số ruột mang tải và dữ liệu cáp.

Các trang tính cáp tổng quát và bảng cáp dùng danh sách phương pháp lấy từ adapter theo khu vực/loại cáp, kèm cùng thành phần minh họa; không dùng danh sách 5 mục chung trước đây. Đây vẫn là bộ máy tham khảo riêng, không tự chuyển sang bảng TCVN.

## Kiểm chứng

Kiểm thử 42 tổ hợp phương pháp/vật liệu/số pha giữa Python và TypeScript, ô mẫu từ bản scan, hệ số nhiệt độ và nhóm chôn đất, ô trống F/G, trường hợp một pha không phù hợp và nhóm chưa hỗ trợ. Kiểm tra trình duyệt cả 12 phương pháp, màn hình 390 px và chế độ sáng/tối.
