import assert from "node:assert/strict";
import { describe, it } from "node:test";

import { computeFormRates } from "../lib/form-metrics.ts";

describe("computeFormRates", () => {
  it("returns zeros when visits are zero or invalid", () => {
    assert.deepEqual(computeFormRates(0, 5), {
      completionRate: 0,
      bounceRate: 0,
      completionPercent: 0,
      bouncePercent: 0,
    });
    assert.deepEqual(computeFormRates(-3, 1), {
      completionRate: 0,
      bounceRate: 0,
      completionPercent: 0,
      bouncePercent: 0,
    });
  });

  it("computes exact and rounded completion/bounce percentages", () => {
    const rates = computeFormRates(89, 7);
    assert.equal(Number(rates.completionRate.toFixed(2)), 7.87);
    assert.equal(Number(rates.bounceRate.toFixed(2)), 92.13);
    assert.equal(rates.completionPercent, 8);
    assert.equal(rates.bouncePercent, 92);
  });

  it("clamps completion rate at 100% when submissions exceed visits", () => {
    assert.deepEqual(computeFormRates(5, 8), {
      completionRate: 100,
      bounceRate: 0,
      completionPercent: 100,
      bouncePercent: 0,
    });
  });
});
