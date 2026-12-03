import { beforeEach, describe, expect, it } from "vitest";
import { createBackup, restoreBackup } from "./backup.ts";

function stubStorage() {
  const data = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    get length() {
      return data.size;
    },
    key: (i: number) => Array.from(data.keys())[i] ?? null,
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
    clear: () => data.clear(),
  };
  return data;
}

describe("Offline Backup (.mame)", () => {
  beforeEach(() => {
    stubStorage();
  });

  it("creates a valid backup containing only mame items", () => {
    localStorage.setItem("mame:calc:voltage-drop", JSON.stringify({ current: 50 }));
    localStorage.setItem("other_item", "123");

    const backup = createBackup();
    expect(backup.app).toBe("MaMEPF");
    expect(backup.data["mame:calc:voltage-drop"]).toBeDefined();
    expect(backup.data["other_item"]).toBeUndefined();
  });

  it("restores valid backup data into localStorage", () => {
    const backupJson = JSON.stringify({
      app: "MaMEPF",
      version: "2.3.1",
      exportedAt: new Date().toISOString(),
      data: {
        "mame:calc:motor-starting": JSON.stringify({ motor_kw: 45 }),
      },
    });

    const res = restoreBackup(backupJson);
    expect(res.success).toBe(true);
    expect(res.count).toBe(1);
    expect(localStorage.getItem("mame:calc:motor-starting")).toContain("45");
  });

  it("rejects invalid backup files", () => {
    const res = restoreBackup(JSON.stringify({ app: "RandomApp" }));
    expect(res.success).toBe(false);
  });
});
