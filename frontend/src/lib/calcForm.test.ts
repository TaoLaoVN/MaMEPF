import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { CalculatorConfig } from "../data/calculators.tsx";
import { CALCULATORS } from "../data/calculators.tsx";
import { coerce, initialValues, loadValues, normalize, parseNumber, storageKey, validate } from "./calcForm.ts";

const cfg = {
  slug: "test-calc",
  fields: [
    { name: "power", label: "Công suất", type: "number", default: 10 },
    { name: "mode", label: "Chế độ", type: "select", default: "a", options: [{ value: "a", label: "A" }, { value: 2, label: "Hai" }] },
    { name: "note", label: "Ghi chú", type: "text", default: "" },
  ],
  rows: {
    name: "loads",
    label: "Tải",
    addLabel: "Thêm",
    itemFields: [{ name: "kw", label: "kW", type: "number", default: 1 }],
    default: [{ kw: 1 }],
  },
} as unknown as CalculatorConfig;

function stubStorage() {
  const data = new Map<string, string>();
  (globalThis as { localStorage?: unknown }).localStorage = {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => void data.set(k, v),
  };
  return data;
}

describe("parseNumber", () => {
  it("chấp nhận dấu phẩy thập phân", () => expect(parseNumber("12,5")).toBe(12.5));
  it("ô trống là NaN, không phải 0", () => {
    expect(parseNumber("")).toBeNaN();
    expect(parseNumber("   ")).toBeNaN();
    expect(parseNumber(undefined)).toBeNaN();
  });
  it("chữ không phải số", () => expect(parseNumber("abc")).toBeNaN());
  it("giữ nguyên số", () => expect(parseNumber(0)).toBe(0));
});

describe("validate", () => {
  it("giá trị mặc định hợp lệ", () => expect(validate(cfg, initialValues(cfg))).toEqual({}));

  it("ô số trống báo lỗi thay vì hiểu là 0", () => {
    const v = { ...initialValues(cfg), power: "" };
    expect(validate(cfg, v)).toEqual({ power: "Vui lòng nhập giá trị" });
  });

  it("ô số sai định dạng báo lỗi khác", () => {
    const v = { ...initialValues(cfg), power: "1x" };
    expect(validate(cfg, v).power).toBe("Giá trị phải là một số hợp lệ");
  });

  it("ô text và select không bị kiểm tra số", () => {
    const v = { ...initialValues(cfg), note: "", mode: "a" };
    expect(validate(cfg, v)).toEqual({});
  });

  it("lỗi ở hàng dùng khóa rows.<chỉ số>.<tên>", () => {
    const v = { ...initialValues(cfg), loads: [{ kw: 2 }, { kw: "" }] };
    expect(validate(cfg, v)).toEqual({ "rows.1.kw": "Vui lòng nhập giá trị" });
  });
});

describe("normalize", () => {
  it("đổi chuỗi số sang số, kể cả trong hàng", () => {
    const v = { ...initialValues(cfg), power: "7,5", loads: [{ kw: "3" }] };
    const out = normalize(cfg, v);
    expect(out.power).toBe(7.5);
    expect(out.loads).toEqual([{ kw: 3 }]);
  });

  it("không sửa đối tượng đầu vào", () => {
    const v = { ...initialValues(cfg), power: "4" };
    normalize(cfg, v);
    expect(v.power).toBe("4");
  });
});

describe("coerce", () => {
  const sel = cfg.fields[1];
  it("trả về giá trị gốc (số) của lựa chọn", () => expect(coerce(sel, "2")).toBe(2));
  it("lựa chọn không có trong danh sách giữ nguyên chuỗi", () => expect(coerce(sel, "zzz")).toBe("zzz"));
  it("ô khác giữ chuỗi", () => expect(coerce(cfg.fields[0], "")).toBe(""));
});

describe("loadValues (nhớ thông số đã nhập)", () => {
  let data: Map<string, string>;
  beforeEach(() => {
    data = stubStorage();
  });
  afterEach(() => {
    delete (globalThis as { localStorage?: unknown }).localStorage;
  });

  it("chưa lưu gì thì dùng mặc định", () => expect(loadValues(cfg)).toEqual(initialValues(cfg)));

  it("nạp lại giá trị đã lưu, kể cả hàng", () => {
    data.set(storageKey(cfg.slug), JSON.stringify({ power: "42", mode: 2, note: "x", loads: [{ kw: "5" }, { kw: "6" }] }));
    const v = loadValues(cfg);
    expect(v.power).toBe("42");
    expect(v.mode).toBe(2);
    expect(v.note).toBe("x");
    expect(v.loads).toEqual([{ kw: "5" }, { kw: "6" }]);
  });

  it("bỏ lựa chọn không còn trong cấu hình", () => {
    data.set(storageKey(cfg.slug), JSON.stringify({ mode: "đã-xóa", power: 3 }));
    const v = loadValues(cfg);
    expect(v.mode).toBe("a");
    expect(v.power).toBe(3);
  });

  it("bỏ giá trị sai kiểu", () => {
    data.set(storageKey(cfg.slug), JSON.stringify({ power: { x: 1 }, loads: [{ kw: [] }] }));
    const v = loadValues(cfg);
    expect(v.power).toBe(10);
    expect(v.loads).toEqual([{ kw: 1 }]);
  });

  it("JSON hỏng không làm hỏng form", () => {
    data.set(storageKey(cfg.slug), "{không phải json");
    expect(loadValues(cfg)).toEqual(initialValues(cfg));
  });

  it("không có localStorage vẫn trả mặc định", () => {
    delete (globalThis as { localStorage?: unknown }).localStorage;
    expect(loadValues(cfg)).toEqual(initialValues(cfg));
  });
});

describe("cấu hình máy tính thật", () => {
  it("mọi giá trị mặc định đều qua kiểm tra nhập", () => {
    for (const c of CALCULATORS) expect(validate(c, initialValues(c)), c.slug).toEqual({});
  });

  it("mọi giá trị mặc định đều đổi được sang số hữu hạn", () => {
    for (const c of CALCULATORS) {
      const out = normalize(c, initialValues(c));
      for (const f of c.fields) if (f.type === "number") expect(Number.isFinite(out[f.name]), `${c.slug}.${f.name}`).toBe(true);
    }
  });
});
