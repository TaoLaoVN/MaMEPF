export default function VietnamBasisNote({ region }: { region: unknown }) {
  if (region !== "vietnam") return null;
  return <p className="my-3 rounded-lg border border-border bg-surface p-3 text-sm text-muted">
    Việt Nam: Áp dụng cơ sở thiết kế và các ngưỡng kiểm tra theo hệ thống TCVN / QCVN tương ứng (Điện: TCVN 7447, TCVN 7114; HVAC: TCVN 5687:2024, QCVN 02:2022/BXD, QCVN 09:2017/BXD; Cấp thoát nước: TCVN 4513:1988, TCVN 4474:1987; PCCC: TCVN 7336:2021, TCVN 3890:2023, QCVN 06:2022/BXD) kết hợp các phương pháp kỹ thuật tiêu chuẩn.
  </p>;
}
