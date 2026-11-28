import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { FAVORITES_KEY, getFavorites, toggleFavorite } from "./favorites.ts";

describe("công cụ ưa thích", () => {
  let data: Map<string, string>;
  beforeEach(() => {
    data = new Map();
    (globalThis as { localStorage?: unknown }).localStorage = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    };
  });
  afterEach(() => {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  });

  it("ghim theo thứ tự và bỏ ghim", () => {
    toggleFavorite("/calc/sprinkler");
    toggleFavorite("/calc/solar-string");
    expect(getFavorites()).toEqual(["/calc/sprinkler", "/calc/solar-string"]);
    toggleFavorite("/calc/sprinkler");
    expect(getFavorites()).toEqual(["/calc/solar-string"]);
  });

  it("dữ liệu hỏng thì coi như chưa ghim gì", () => {
    data.set(FAVORITES_KEY, "{hỏng");
    expect(getFavorites()).toEqual([]);
    data.set(FAVORITES_KEY, JSON.stringify([1, "/calc/lighting", null]));
    expect(getFavorites()).toEqual(["/calc/lighting"]);
  });

  it("không có localStorage vẫn không lỗi", () => {
    delete (globalThis as { localStorage?: unknown }).localStorage;
    expect(getFavorites()).toEqual([]);
    expect(() => toggleFavorite("/calc/lighting")).not.toThrow();
  });
});
