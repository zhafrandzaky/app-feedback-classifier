import { describe, expect, it } from "vitest";
import { formatInteger, formatPercent, formatPercentWords } from "./format";

describe("format utilities", () => {
  it("formats probabilities with id-ID decimal comma and percent sign", () => {
    expect(formatPercent(0.9132, 1)).toBe("91,3%");
    expect(formatPercent(0.9986, 1)).toBe("99,9%");
    expect(formatPercent(0, 1)).toBe("0,0%");
    expect(formatPercent(1, 1)).toBe("100,0%");
    expect(formatPercent(0.3004, 2)).toBe("30,04%");
  });

  it("formats screen-reader percentage text in words", () => {
    expect(formatPercentWords(0.9132, 1)).toBe("91,3 persen");
    expect(formatPercentWords(0.341, 1)).toBe("34,1 persen");
  });

  it("formats integers using Indonesian thousands separator", () => {
    expect(formatInteger(27261)).toBe("27.261");
    expect(formatInteger(5)).toBe("5");
  });
});
