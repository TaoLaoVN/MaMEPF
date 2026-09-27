export default function VietnamBasisNote({ region }: { region: unknown }) {
  if (region !== "vietnam") return null;
  return <p className="my-3 rounded-lg border border-border bg-surface p-3 text-sm text-muted">
    Việt Nam: công cụ này tính sơ bộ theo phương pháp quốc tế được ghi trong kết quả; các ngưỡng mặc định là giả thiết thiết kế, chưa phải xác nhận tuân thủ đầy đủ TCVN/QCVN. Phần Điện Việt Nam sử dụng riêng dữ liệu TCVN đã đối chiếu.
  </p>;
}
