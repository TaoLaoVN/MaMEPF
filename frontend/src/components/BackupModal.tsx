import { AlertCircle, CheckCircle2, Download, HardDrive, Upload, X } from "lucide-react";
import { useRef, useState } from "react";
import { downloadBackupFile, uploadBackupFile } from "../lib/backup.ts";
import { Button } from "./ui.tsx";

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function BackupModal({ isOpen, onClose }: Props) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<{ type: "success" | "error"; msg: string } | null>(null);

  if (!isOpen) return null;

  async function handleFileSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setStatus(null);
    const res = await uploadBackupFile(file);
    if (res.success) {
      setStatus({ type: "success", msg: `Đã khôi phục thành công ${res.count} mục thông số tính toán!` });
      setTimeout(() => {
        window.location.reload();
      }, 1200);
    } else {
      setStatus({ type: "error", msg: res.error ?? "Lỗi khôi phục tệp sao lưu" });
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm">
      <div className="relative w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-2xl">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <HardDrive className="text-brand" size={20} />
            <h2 className="font-bold">Sao lưu & Khôi phục dữ liệu</h2>
          </div>
          <button
            onClick={onClose}
            className="rounded-lg p-1 text-muted hover:bg-surface-2 hover:text-foreground"
          >
            <X size={18} />
          </button>
        </div>

        <p className="mt-3 text-sm text-muted">
          Lưu trữ hoặc chuyển đổi toàn bộ thông số các công cụ bạn đã tính toán sang máy tính khác hoặc app điện thoại (.mame file).
        </p>

        {status && (
          <div
            className={`mt-4 flex items-center gap-2 rounded-xl p-3 text-sm font-medium ${
              status.type === "success"
                ? "border border-success/30 bg-success/10 text-success"
                : "border border-danger/30 bg-danger/10 text-danger"
            }`}
          >
            {status.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{status.msg}</span>
          </div>
        )}

        <div className="mt-5 space-y-3">
          <Button
            className="w-full justify-center gap-2"
            size="lg"
            onClick={downloadBackupFile}
          >
            <Download size={18} /> Tải tệp sao lưu (.mame)
          </Button>

          <input
            type="file"
            ref={fileInputRef}
            accept=".mame,.json"
            className="hidden"
            onChange={handleFileSelect}
          />

          <Button
            variant="outline"
            className="w-full justify-center gap-2"
            size="lg"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={18} /> Khôi phục từ tệp (.mame)
          </Button>
        </div>

        <p className="mt-4 text-center text-xs text-muted">
          Dữ liệu được lưu trữ hoàn toàn cục bộ trên thiết bị của bạn, bảo mật 100%.
        </p>
      </div>
    </div>
  );
}
