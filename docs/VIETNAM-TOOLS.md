# Khu vực Việt Nam trong các công cụ

Việt Nam là lựa chọn đầu tiên và mặc định trên tất cả các máy tính, bảng cáp, kiểm tra tuân thủ và biểu mẫu tạo dự án. Khi chuyển giữa các máy tính, biểu mẫu khởi tạo lại theo công cụ mới. Dự án đã lưu không bị thay đổi.

Hai phạm vi dữ liệu được tách rõ:

- Công cụ Điện Việt Nam vẫn sử dụng dữ liệu TCVN đã đối chiếu, với các giới hạn hiện có.
- Các công cụ tổng quát có hồ sơ Việt Nam để tính sơ bộ. Đây không phải bộ quy tắc đã kiểm chứng đầy đủ theo TCVN/QCVN. Tên nguồn quốc tế và lưu ý được giữ trong kết quả và giao diện.

Hồ sơ điện tổng quát dùng giả thiết nguồn 380/220 V, kế thừa công thức và bảng tham khảo BS/IEC từ bộ máy hiện có. Tính tải lạnh dùng giả thiết DB/WB 35/28 °C, trong nhà 24 °C, RH 50%, bức xạ mẫu nhiệt đới từ bảng hiện có. Đây không phải dữ liệu khí hậu thiết kế cho mọi tỉnh thành Việt Nam.

Các ngưỡng chiếu sáng, cấp thoát nước và chữa cháy của hồ sơ sơ bộ dùng bộ tham khảo quốc tế hiện có. Các ngưỡng PF 0,90, dự phòng máy phát 1,20, UPS 10 phút, nước 150 L/người/ngày và trữ nước mưa 21 ngày là giả thiết của công cụ, không phải tuyên bố yêu cầu pháp quy Việt Nam. Cần phát triển dữ liệu TCVN/QCVN đã đối chiếu theo từng bộ môn trước khi sử dụng để xác nhận tuân thủ.

Kiểm tra tuân thủ nhận khu vực từ báo cáo cho từng dòng không có khu vực riêng; lựa chọn riêng ở từng dòng vẫn được giữ. Với Việt Nam, các điều khoản được ghi rõ là tham khảo quốc tế.

Kiểm thử bao gồm mọi biểu mẫu máy tính tổng quát, dữ liệu đầu vào mặc định Việt Nam, đối chiếu kết quả số giữa TypeScript ngoại tuyến và API Python, kế thừa khu vực trong kiểm tra tuân thủ và bảng cáp mặc định Việt Nam. `backend/tests/vietnam_tools_fixtures.json` chứa đầu vào biểu mẫu và kết quả ngoại tuyến để đối chiếu; không phải chứng nhận độ chính xác kỹ thuật của các giả thiết.
