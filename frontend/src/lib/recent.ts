const KEY = "mamepf.recent";
const MAX = 3;

export function getRecent(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((p): p is string => typeof p === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

export function pushRecent(path: string): void {
  try {
    const next = [path, ...getRecent().filter((p) => p !== path)].slice(0, MAX);
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable: recent list is a convenience only */
  }
}
