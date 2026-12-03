# MaMEPF v2.3.1 (Android code 6)

Thay đổi so với bản 2.2.0 (code 4).

## Nội dung "Có gì mới" cho Google Play (dán nguyên khối, ≤ 500 ký tự mỗi ngôn ngữ)

```
<vi-VN>
• QUAN TRỌNG: sửa lỗi chọn 1 pha vẫn tính ở 380 V. Hãy tính lại mạch 1 pha nếu bạn chưa tự nhập 220 V.
• Mới: 5 công cụ điện mặt trời (tính sơ bộ).
• Ghim công cụ ưa thích lên Trang chủ.
• Sơ đồ đơn tuyến, thuyết minh tính toán, quy cách cáp và CB tham khảo.
• Thêm ký hiệu cho thông số (U, I, P, S...).
• Thuyết minh ghi đúng điện áp, kết luận theo kết quả kiểm tra.
• Giao diện mới, thêm trang Giới thiệu.
</vi-VN>
<en-US>
• IMPORTANT: fixed single-phase selection still calculating at 380 V. Recheck single-phase circuits unless you entered 220 V yourself.
• New: 5 solar PV tools (preliminary estimates).
• Pin favorite tools to Home.
• Single-line diagram, calculation report, reference cable and breaker specs.
• Symbols added to parameters (U, I, P, S...).
• Report shows the correct voltage; its conclusion follows the check results.
• Refreshed UI and About page.
</en-US>
```

Nếu trang cửa hàng chỉ có tiếng Việt thì chỉ dán khối `<vi-VN>`.

## Ghi chú chi tiết

### Sửa lỗi quan trọng
- Android: chọn 1 pha giờ tự đổi điện áp sang 220 V (3 pha: 380 V), vẫn nhập tay được giá trị khác. Bản cũ giữ 380 V khi chọn 1 pha, làm dòng tải tính ra thấp hơn thực tế, có thể dẫn đến chọn cáp và CB quá nhỏ. Hãy tính lại các mạch 1 pha nếu lúc đó chưa tự nhập 220 V.

### Tính năng mới
- Nhóm Solar: công suất hệ pin, ghép chuỗi pin – inverter, cáp DC, pin lưu trữ, hoàn vốn. Đây là tính toán sơ bộ: giá trị mặc định và quy tắc cầu chì chưa được đối chiếu với văn bản tiêu chuẩn.
- Ghim công cụ ưa thích lên Trang chủ.
- Điện Việt Nam: sơ đồ đơn tuyến, thuyết minh tính toán (sao chép, chia sẻ), quy cách cáp và CB tham khảo, hướng dẫn bổ sung cho mục chưa kiểm tra.
- Trang Giới thiệu, chính sách bảo mật; email hỗ trợ và website mới.

### Cải thiện
- Thông số có thêm ký hiệu, ví dụ Điện áp U (V), diện tích S, điện năng E.
- Thuyết minh ghi đúng điện áp đã dùng để tính. Kết luận viết theo kết quả kiểm tra và không khẳng định đạt toàn bộ TCVN.
- Giao diện được làm mới, sửa phần đầu trang bị thanh trạng thái che.

Liên hệ: support.mamepf@mahung.space · https://mamepf.mahung.space
