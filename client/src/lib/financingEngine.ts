export type ProductCategory = "ebike" | "laptop" | "iphone" | "galaxy" | "playstation";
export type Cadence = "daily" | "weekly" | "biweekly" | "monthly";

export const FINANCING_CADENCES: Array<{ value: Cadence; label: string }> = [
  { value: "daily", label: "Daily" },
  { value: "weekly", label: "Weekly" },
  { value: "biweekly", label: "Every 2 weeks" },
  { value: "monthly", label: "Monthly" },
];

export const GRACE_PERIOD_HOURS = 48;
export const FLAT_LATE_FEE_KES = 250;

export type DurationRule = {
  minimumDepositPercent: number;
  maximumDepositPercent: number;
  months: number;
  label: string;
};

export const DEPOSIT_DURATION_RULES: DurationRule[] = [
  { minimumDepositPercent: 10, maximumDepositPercent: 19, months: 18, label: "10–19% deposit · longer 18-month plan" },
  { minimumDepositPercent: 20, maximumDepositPercent: 29, months: 12, label: "20–29% deposit · standard 12-month plan" },
  { minimumDepositPercent: 30, maximumDepositPercent: 100, months: 6, label: "30%+ deposit · shorter 6-month plan" },
];

export function durationForDepositPercent(depositPercent: number) {
  const rule = DEPOSIT_DURATION_RULES.find((item) => depositPercent >= item.minimumDepositPercent && depositPercent <= item.maximumDepositPercent);
  return rule?.months ?? 18;
}

export function durationRuleForDepositPercent(depositPercent: number) {
  return DEPOSIT_DURATION_RULES.find((item) => depositPercent >= item.minimumDepositPercent && depositPercent <= item.maximumDepositPercent) ?? DEPOSIT_DURATION_RULES[0];
}

export const CATEGORY_MIN_DEPOSIT_KES: Record<ProductCategory, number> = {
  ebike: 6500,
  laptop: 4500,
  iphone: 0,
  galaxy: 0,
  playstation: 0,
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
  if (cadence === "daily") return 365 / 12;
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
