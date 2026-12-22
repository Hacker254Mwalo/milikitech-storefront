import { describe, expect, it } from "vitest";
import { calculateFinancing, minimumDepositKes, scaledAdminFee } from "./financingEngine";

describe("category-aware Lipa Mdogo financing", () => {
  it("enforces the e-bike and laptop deposit floors", () => {
    expect(minimumDepositKes(65000, "ebike")).toBe(6500);
    expect(minimumDepositKes(70000, "ebike")).toBe(7000);
    expect(minimumDepositKes(38000, "laptop")).toBe(4500);
    expect(minimumDepositKes(45000, "laptop")).toBe(4500);
    expect(minimumDepositKes(68000, "iphone")).toBe(6800);
  });

  it("uses the scaled admin fee ladder and removes it at 50% deposit", () => {
    expect(scaledAdminFee(28000, 10)).toBe(500);
    expect(scaledAdminFee(65000, 10)).toBe(1000);
    expect(scaledAdminFee(95000, 30)).toBe(1000);
    expect(scaledAdminFee(180000, 50)).toBe(0);
  });

  it("matches the requested KES 65,000 e-bike illustration", () => {
    const quote = calculateFinancing({ cashPrice: 65000, category: "ebike", depositPercent: 10, months: 12, annualApr: 36 });
    expect(quote.deposit).toBe(6500);
    expect(quote.financedValue).toBe(58500);
    expect(Math.round(quote.monthlyPayment)).toBe(5977);
    expect(Math.round(quote.weeklyPayment)).toBe(1379);
    expect(Math.round(quote.totalPayable)).toBe(78230);
    expect(Math.round(quote.totalCostOfCredit)).toBe(13230);
    expect(quote.allInApr).toBeCloseTo(39.4, 1);
    expect(11 * quote.monthlyPayment + quote.finalInstallmentKes + quote.deposit).toBe(quote.totalPayable);
    expect(Math.abs(quote.finalInstallmentKes - quote.monthlyPayment)).toBeLessThanOrEqual(10);
  });

  it("matches the requested KES 45,000 laptop illustration", () => {
    const quote = calculateFinancing({ cashPrice: 45000, category: "laptop", depositPercent: 10, months: 12, annualApr: 36 });
    expect(quote.deposit).toBe(4500);
    expect(Math.round(quote.monthlyPayment)).toBe(4169);
    expect(Math.round(quote.totalPayable)).toBe(54530);
    expect(quote.allInApr).toBeCloseTo(40.9, 1);
  });
});
