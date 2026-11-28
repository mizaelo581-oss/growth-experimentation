import { describe, expect, it } from "vitest";
import { iceScore, sampleSizePerGroup, twoProportionTest } from "@/lib/experiments";

describe("ICE Score", () => {
  it("é a média de impacto, confiança e facilidade (8, 6, 7 → 7)", () => {
    expect(iceScore(8, 6, 7)).toBe(7);
  });
});

describe("significância estatística", () => {
  it("marca como significativo quando p < 0,05", () => {
    const r = twoProportionTest(4120, 87, 4085, 125)!;
    expect(r.pValue).toBeLessThan(0.05);
    expect(r.significant).toBe(true);
  });
  it("não marca como significativo uma diferença pequena", () => {
    const r = twoProportionTest(1480, 44, 1502, 49)!;
    expect(r.significant).toBe(false);
  });
  it("retorna null sem dados", () => {
    expect(twoProportionTest(null, null, 100, 5)).toBeNull();
  });
});

describe("tamanho de amostra", () => {
  it("cresce quando o lift esperado diminui", () => {
    expect(sampleSizePerGroup(0.02, 0.1)!).toBeGreaterThan(sampleSizePerGroup(0.02, 0.3)!);
  });
});
