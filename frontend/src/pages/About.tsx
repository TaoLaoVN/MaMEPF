import { AlertCircle, FileText, Lock, Mail, Shield } from "lucide-react";
import { Badge, Card } from "../components/ui.tsx";

export default function About() {
  return (
    <div className="container-page py-12" lang="vi">
      {/* 1. Header Hero */}
      <header className="mb-10 text-center sm:text-left">
        <Badge tone="brand" className="mb-3">
          MaMEPF Platform · Giới thiệu & Bản quyền
        </Badge>
        <h1 className="text-4xl font-extrabold tracking-tight">
          Nền tảng Kỹ thuật Cơ Điện MEP Chuẩn TCVN
        </h1>
        <p className="mt-3 max-w-3xl text-lg text-muted">
          Giải pháp số hóa toàn diện dành cho Kỹ sư Tư vấn thiết kế, Quản lý dự án, Giám sát và Nhà thầu thi công MEP tại Việt Nam.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Badge tone="success">Phiên bản 2.3.1</Badge>
          <Badge tone="brand">Build 2026.11</Badge>
          <Badge tone="warn">Offline-First 100%</Badge>
        </div>
      </header>

      <div className="grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-8">
          {/* 2. Thông tin Nền tảng & Sứ mệnh */}
          <Card className="p-8">
            <h2 className="text-xl font-bold">Về ứng dụng MaMEPF</h2>
            <p className="mt-3 text-muted leading-relaxed">
              MaMEPF được phát triển với sứ mệnh chuẩn hóa và nâng cao năng suất tính toán kỹ thuật MEP tại Việt Nam. Thay vì sử dụng các bảng tính Excel rời rạc hoặc phần mềm ngoại quốc không tương thích tiêu chuẩn Việt Nam, MaMEPF tích hợp trực tiếp các tiêu chuẩn và quy chuẩn hiện hành:
            </p>
            <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-muted">
              <li><strong>TCVN 7447 / IEC 60364</strong>: Hệ thống lắp đặt điện hạ áp, chọn tiết diện dây và bảo vệ quá dòng/ngắn mạch.</li>
              <li><strong>QCVN 02:2022/BXD</strong>: Số liệu điều kiện tự nhiên dùng trong xây dựng (nhiệt độ thiết kế 63 tỉnh thành).</li>
              <li><strong>QCVN 06:2022/BXD</strong>: Quy chuẩn an toàn cháy cho nhà và công trình.</li>
              <li><strong>Tiêu chuẩn quốc tế tham chiếu</strong>: ASHRAE Fundamentals (HVAC), AS/NZS 3500 (Cấp thoát nước), NFPA 13/14 (PCCC).</li>
            </ul>
          </Card>

          {/* 3. Chính sách bảo mật & Quyền riêng tư */}
          <Card className="p-8">
            <div className="flex items-center gap-3">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-primary/10 text-brand">
                <Shield size={22} />
              </span>
              <div>
                <h2 className="text-xl font-bold">Chính Sách Bảo Mật & Quyền Riêng Tư</h2>
                <p className="text-sm text-muted">Cam kết an toàn thông tin và bảo mật dữ liệu công trình</p>
              </div>
            </div>

            <div className="mt-6 space-y-4 text-sm text-muted leading-relaxed">
              <div className="rounded-xl border border-border p-4">
                <h3 className="font-semibold text-fg flex items-center gap-2">
                  <Lock size={16} className="text-brand" /> 1. Kiến trúc Ngoại tuyến (Offline-First)
                </h3>
                <p className="mt-1">
                  Mọi thuật toán tính toán dòng điện, công suất, sụt áp, chọn thiết bị đều diễn ra trực tiếp ngay trên trình duyệt hoặc thiết bị của bạn. Không có bất kỳ dữ liệu công trình nhạy cảm nào được tải lên máy chủ bên ngoài.
                </p>
              </div>

              <div className="rounded-xl border border-border p-4">
                <h3 className="font-semibold text-fg flex items-center gap-2">
                  <FileText size={16} className="text-brand" /> 2. Quyền sở hữu dữ liệu dự án
                </h3>
                <p className="mt-1">
                  Bạn có toàn quyền 100% đối với các file tính toán, thuyết minh và tệp sao lưu `.mame`. MaMEPF không thu thập, không phân tích và không thương mại hóa dữ liệu thiết kế của người dùng.
                </p>
              </div>
            </div>
          </Card>
        </div>

        {/* Cột phải: Thông tin liên hệ & Pháp lý */}
        <div className="space-y-6">
          <Card className="p-6">
            <h3 className="font-bold flex items-center gap-2">
              <Mail size={18} className="text-brand" /> Hỗ Trợ Kỹ Thuật
            </h3>
            <p className="mt-2 text-sm text-muted">
              Đội ngũ kỹ sư MaMEPF sẵn sàng giải đáp thắc mắc về tiêu chuẩn và tiếp nhận góp ý nâng cấp:
            </p>
            <div className="mt-4 rounded-xl bg-surface p-3 border border-border text-xs">
              <p className="text-muted">Email hỗ trợ:</p>
              <a className="mt-0.5 block break-all font-mono text-sm font-semibold text-brand underline" href="mailto:support.mamepf@mahung.space">support.mamepf@mahung.space</a>
            </div>
            <div className="mt-3 rounded-xl bg-surface p-3 border border-border text-xs">
              <p className="text-muted">Website chính thức:</p>
              <a className="mt-0.5 block break-all font-mono text-sm font-semibold text-brand underline" href="https://mamepf.mahung.space" target="_blank" rel="noreferrer">https://mamepf.mahung.space</a>
            </div>
          </Card>

          <Card className="p-6">
            <h3 className="font-bold flex items-center gap-2">
              <AlertCircle size={18} className="text-amber-600" /> Tuyên Bố Kỹ Thuật
            </h3>
            <p className="mt-2 text-xs text-muted leading-relaxed">
              Kết quả tính toán của MaMEPF nhằm mục đích hỗ trợ kiểm tra và đối chiếu nhanh theo tiêu chuẩn. Kỹ sư tư vấn thiết kế và thẩm tra có trách nhiệm pháp lý độc lập trong việc kiểm tra, đối chiếu điều kiện thực tế công trình và ký duyệt hồ sơ thiết kế theo Luật Xây dựng Việt Nam.
            </p>
          </Card>

          <div className="text-center text-xs text-muted">
            <p>© 2026 MaMEPF Platform</p>
            <p className="mt-1">Bộ công cụ Kỹ thuật Cơ Điện chuyên nghiệp</p>
          </div>
        </div>
      </div>
    </div>
  );
}
