export type ProductCategory = "ebike" | "laptop" | "iphone" | "deep_freezer" | "battery" | "micro_part";
export type Cadence = "monthly" | "biweekly" | "weekly";

export const CATEGORY_MIN_DEPOSIT_KES: Record<ProductCategory, number> = {
  ebike: 6500,
  laptop: 4500,
  iphone: 0,
  deep_freezer: 0,
  battery: 0,
  micro_part: 0,
};

export type FinancingInput = {
  cashPrice: number;
  category: ProductCategory;
  depositPercent: number;
  months: number;
  annualApr: number;
  deliveryFee?: number;
  rollDelivery?: boolean;
  cadence?: Cadence;
};

export type FinancingQuote = {
  deposit: number;
  minDeposit: number;
  financedValue: number;
  adminFee: number;
  monthlyPayment: number;
  finalInstallmentKes: number;
  weeklyPayment: number;
  periodicPayment: number;
  totalPayable: number;
  totalCostOfCredit: number;
  allInApr: number;
  cadence: Cadence;
};

export function minimumDepositKes(cashPrice: number, category: ProductCategory) {
  const roundedTenPercent = Math.round((cashPrice * 0.1) / 100) * 100;
  return Math.max(roundedTenPercent, CATEGORY_MIN_DEPOSIT_KES[category]);
}

export function scaledAdminFee(cashPrice: number, depositPercent: number) {
  const base = cashPrice < 30000 ? 500 : cashPrice < 80000 ? 1000 : cashPrice < 120000 ? 2000 : 2500;
  if (depositPercent >= 50) return 0;
  if (depositPercent >= 30) return Math.round(base / 2);
  return base;
}

function payment(principal: number, monthlyRate: number, months: number) {
  if (monthlyRate === 0) return principal / months;
  const growth = Math.pow(1 + monthlyRate, months);
  return principal * ((monthlyRate * growth) / (growth - 1));
}

function cadenceDivisor(cadence: Cadence) {
  if (cadence === "weekly") return 52 / 12;
  if (cadence === "biweekly") return 26 / 12;
  return 1;
}

function solveMonthlyIrr(netFinanced: number, installment: number, months: number) {
  let low = -0.99;
  let high = 1;
  const npv = (rate: number) => rate === 0
    ? -netFinanced + installment * months
    : -netFinanced + installment * ((1 - Math.pow(1 + rate, -months)) / rate);
  for (let i = 0; i < 80; i += 1) {
    const mid = (low + high) / 2;
    if (npv(mid) > 0) low = mid;
    else high = mid;
  }
  return (low + high) / 2;
}

export function calculateFinancing(input: FinancingInput): FinancingQuote {
  const cadence = input.cadence ?? "monthly";
  const delivery = input.rollDelivery ? input.deliveryFee ?? 0 : 0;
  const minDeposit = minimumDepositKes(input.cashPrice, input.category);
  const percentageDeposit = Math.round(input.cashPrice * (input.depositPercent / 100));
  const deposit = Math.max(minDeposit, percentageDeposit);
  const financedValue = Math.max(0, input.cashPrice + delivery - deposit);
  const adminFee = scaledAdminFee(input.cashPrice, input.depositPercent);
  const monthlyRate = input.annualApr / 100 / 12;
  const rawMonthlyPayment = payment(financedValue + adminFee, monthlyRate, input.months);
  const monthlyPayment = Math.round(rawMonthlyPayment);
  const upfrontDelivery = input.rollDelivery ? 0 : input.deliveryFee ?? 0;
  const totalPayable = Math.round(deposit + rawMonthlyPayment * input.months + upfrontDelivery);
  const finalInstallmentKes = totalPayable - deposit - monthlyPayment * Math.max(input.months - 1, 0);
  const periodicPayment = monthlyPayment / cadenceDivisor(cadence);
  const monthlyIrr = solveMonthlyIrr(financedValue, monthlyPayment, Math.max(input.months, 1));
  const allInApr = monthlyIrr * 12 * 100;

  return {
    deposit,
    minDeposit,
    financedValue,
    adminFee,
    monthlyPayment,
    finalInstallmentKes,
    weeklyPayment: monthlyPayment * 12 / 52,
    periodicPayment,
    totalPayable,
    totalCostOfCredit: totalPayable - input.cashPrice - upfrontDelivery,
    allInApr,
    cadence,
  };
}
