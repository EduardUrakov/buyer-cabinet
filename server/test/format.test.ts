import { describe, expect, it } from "vitest";
import { formatRub } from "../src/domain.js";

describe("formatRub", () => {
  it("форматирует копейки в рубли с разделителями тысяч", () => {
    expect(formatRub(13178600)).toBe("131 786,00 ₽");
    expect(formatRub(13692600)).toBe("136 926,00 ₽");
    expect(formatRub(128500)).toBe("1 285,00 ₽");
    expect(formatRub(514000)).toBe("5 140,00 ₽");
  });

  it("корректно обрабатывает копейки и ноль", () => {
    expect(formatRub(0)).toBe("0,00 ₽");
    expect(formatRub(5)).toBe("0,05 ₽");
    expect(formatRub(50)).toBe("0,50 ₽");
  });
});
