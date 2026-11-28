import { Link } from "react-router-dom";

import { OFFLINE } from "../lib/offline.ts";

export default function Footer() {
  return (
    <footer className="border-t border-border bg-surface/50">
      <div className="container-page flex flex-col gap-6 py-10 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-brand text-brand-fg font-black">M</span>
            <span className="text-base font-extrabold">
              Ma<span className="text-brand">MEPF</span>
            </span>
          </div>
          <p className="mt-2 max-w-sm text-sm text-muted">
            Tính toán MEP có dẫn chiếu tiêu chuẩn cho điện, HVAC, nước, PCCC và điện mặt trời.
          </p>
        </div>
        <div className="flex flex-wrap gap-x-8 gap-y-2 text-sm">
          <Link to="/calc/vietnam-electrical" className="text-muted hover:text-fg">Điện Việt Nam</Link>
          <Link to="/modules" className="text-muted hover:text-fg">Công cụ</Link>
          <Link to="/calc/cable-sizing" className="text-muted hover:text-fg">Tiết diện cáp</Link>
          <Link to="/about" className="font-semibold text-brand hover:underline">Giới thiệu & Gói Pro</Link>
          {!OFFLINE && <Link to="/tools/compliance" className="text-muted hover:text-fg">Tuân thủ</Link>}
        </div>
      </div>
      <div className="border-t border-border py-4">
        <p className="container-page text-center text-xs text-muted">
          © {new Date().getFullYear()} MaMEPF · Không thay thế nhận định nghề của kỹ sư chuyên môn.
        </p>
      </div>
    </footer>
  );
}
