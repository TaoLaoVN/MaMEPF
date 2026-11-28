import { useSyncExternalStore } from "react";

// Tiền tố "mame:" để mục ưa thích nằm trong tệp sao lưu .mame (xem lib/backup.ts).
export const FAVORITES_KEY = "mame:favorites";

const listeners = new Set<() => void>();

function readRaw(): string {
  try {
    return localStorage.getItem(FAVORITES_KEY) ?? "[]";
  } catch {
    return "[]";
  }
}

function parse(raw: string): string[] {
  try {
    const list: unknown = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((p): p is string => typeof p === "string") : [];
  } catch {
    return [];
  }
}

/** Đường dẫn các công cụ đã ghim, theo thứ tự ghim. */
export function getFavorites(): string[] {
  return parse(readRaw());
}

export function toggleFavorite(path: string): void {
  const current = getFavorites();
  const next = current.includes(path) ? current.filter((p) => p !== path) : [...current, path];
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(next));
  } catch {
    /* không lưu được thì bỏ qua: mục ưa thích chỉ là lối tắt */
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

export function useFavorites(): string[] {
  return parse(useSyncExternalStore(subscribe, readRaw, () => "[]"));
}
