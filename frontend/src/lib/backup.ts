/**
 * Offline Project / Workspace Backup & Restore system for MaMEPF (.mame file)
 * Allows engineers to backup and restore their calculation parameters across Web & Android.
 */

export interface MameBackupData {
  app: "MaMEPF";
  version: string;
  exportedAt: string;
  data: Record<string, string>;
}

export function createBackup(): MameBackupData {
  const data: Record<string, string> = {};
  if (typeof localStorage !== "undefined") {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && (key.startsWith("mame:") || key === "recent_calculators" || key === "mame_theme")) {
        const val = localStorage.getItem(key);
        if (val !== null) {
          data[key] = val;
        }
      }
    }
  }

  return {
    app: "MaMEPF",
    version: "2.2.0",
    exportedAt: new Date().toISOString(),
    data,
  };
}

export function restoreBackup(jsonStr: string): { success: boolean; count: number; error?: string } {
  try {
    const parsed = JSON.parse(jsonStr) as MameBackupData;
    if (parsed.app !== "MaMEPF" || !parsed.data) {
      return { success: false, count: 0, error: "Tệp tin không đúng định dạng sao lưu của MaMEPF (.mame)" };
    }

    let count = 0;
    Object.entries(parsed.data).forEach(([k, v]) => {
      localStorage.setItem(k, v);
      count++;
    });

    return { success: true, count };
  } catch (e) {
    return { success: false, count: 0, error: e instanceof Error ? e.message : "Lỗi đọc tệp tin sao lưu" };
  }
}

export function downloadBackupFile(): void {
  const backup = createBackup();
  const jsonStr = JSON.stringify(backup, null, 2);
  const blob = new Blob([jsonStr], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const dateStr = new Date().toISOString().slice(0, 10);
  const a = document.createElement("a");
  a.href = url;
  a.download = `mamepf-backup-${dateStr}.mame`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export async function uploadBackupFile(file: File): Promise<{ success: boolean; count: number; error?: string }> {
  try {
    const text = await file.text();
    return restoreBackup(text);
  } catch {
    return { success: false, count: 0, error: "Không thể đọc tệp sao lưu" };
  }
}
