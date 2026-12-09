// Salary + income-tax engine for India, Tax Year 2026-27 (Income-tax Act, 2025).
// Slabs unchanged from Budget 2025. HRA 50% list expanded to 8 cities (Income-tax Rules, 2026).
// Labour Codes: wages (basic + DA) must be at least 50% of total remuneration.

export type PfMode = 'capped' | 'full' | 'none';

export interface SalaryInput {
  ctc: number;              // annual CTC (₹)
  variablePay: number;      // annual variable/bonus included in CTC (₹)
  basicPct: number;         // basic as % of CTC (Labour Code minimum 50)
  hraPctOfBasic: number;    // HRA component as % of basic
  pfMode: PfMode;           // capped = 12% of ₹15,000 wage ceiling
  gratuityInCtc: boolean;   // 4.81% of basic shown in CTC
  employerNpsPct: number;   // employer NPS as % of basic (0 if none)
  professionalTax: number;  // annual PT (₹)
  metroCity: boolean;       // one of the 8 cities eligible for 50% HRA
  rentMonthly: number;      // rent paid per month (₹), old regime only
  sec80C: number;           // other 80C investments, excluding employee PF
  sec80D: number;           // health insurance premium
  homeLoanInterest: number; // self-occupied, sec 24(b)
  nps80CCD1B: number;       // own NPS contribution
}

export interface RegimeResult {
  taxableIncome: number;
  tax: number;              // incl. surcharge + 4% cess
  exemptions: { label: string; amount: number }[];
}

export interface SalaryResult {
  basic: number;
  hra: number;
  special: number;
  fixedGross: number;       // cash salary excluding variable
  variable: number;         // variable/bonus actually paid (annual)
  employerPf: number;
  employeePf: number;
  gratuity: number;
  employerNps: number;
  professionalTax: number;
  newRegime: RegimeResult;
  oldRegime: RegimeResult;
  best: 'new' | 'old';
  monthlyInHand: { new: number; old: number };
  annualTakeHome: { new: number; old: number };
}

export const PF_WAGE_CEILING = 15000 * 12;
export const GRATUITY_RATE = 0.0481;
export const METRO_CITIES = ['Mumbai', 'Delhi', 'Kolkata', 'Chennai', 'Bengaluru', 'Hyderabad', 'Pune', 'Ahmedabad'];
// Default professional tax per city (annual, ₹). Users can override.
export const CITY_PT: Record<string, number> = {
  Mumbai: 2500, Pune: 2500, Bengaluru: 2500, Chennai: 2500,
  Hyderabad: 2400, Ahmedabad: 2400, Kolkata: 2400, Delhi: 0, Other: 2400,
};

type Slab = [upTo: number, rate: number];

const NEW_SLABS: Slab[] = [
  [400000, 0], [800000, 0.05], [1200000, 0.10], [1600000, 0.15],
  [2000000, 0.20], [2400000, 0.25], [Infinity, 0.30],
];
const OLD_SLABS: Slab[] = [
  [250000, 0], [500000, 0.05], [1000000, 0.20], [Infinity, 0.30],
];
const NEW_SURCHARGE: Slab[] = [[5000000, 0], [10000000, 0.10], [20000000, 0.15], [Infinity, 0.25]];
const OLD_SURCHARGE: Slab[] = [[5000000, 0], [10000000, 0.10], [20000000, 0.15], [50000000, 0.25], [Infinity, 0.37]];

function slabTax(income: number, slabs: Slab[]): number {
  let tax = 0, prev = 0;
  for (const [upTo, rate] of slabs) {
    if (income <= prev) break;
    tax += (Math.min(income, upTo) - prev) * rate;
    prev = upTo;
  }
  return tax;
}

function withSurcharge(income: number, slabs: Slab[], surcharge: Slab[]): number {
  const base = slabTax(income, slabs);
  let prev = 0;
  for (const [upTo, rate] of surcharge) {
    if (income <= upTo) {
      if (rate === 0) return base;
      // marginal relief: tax+surcharge may not exceed tax at threshold + income above threshold
      const atThreshold = withSurcharge(prev, slabs, surcharge);
      return Math.min(base * (1 + rate), atThreshold + (income - prev));
    }
    prev = upTo;
  }
  return base;
}

export function newRegimeTax(taxable: number): number {
  if (taxable <= 1200000) return 0; // sec 87A rebate (up to ₹60,000)
  let tax = withSurcharge(taxable, NEW_SLABS, NEW_SURCHARGE);
  tax = Math.min(tax, taxable - 1200000); // marginal relief just above ₹12 lakh
  return Math.round(tax * 1.04);
}

export function oldRegimeTax(taxable: number): number {
  if (taxable <= 500000) return 0; // sec 87A rebate (up to ₹12,500)
  const tax = withSurcharge(taxable, OLD_SLABS, OLD_SURCHARGE);
  return Math.round(tax * 1.04);
}

const clamp0 = (n: number) => Math.max(0, n);

export function calculate(i: SalaryInput): SalaryResult {
  const ctc = clamp0(i.ctc);
  const basic = ctc * (i.basicPct / 100);

  const employerPf =
    i.pfMode === 'none' ? 0 :
    i.pfMode === 'capped' ? 0.12 * Math.min(basic, PF_WAGE_CEILING) :
    0.12 * basic;
  const gratuity = i.gratuityInCtc ? basic * GRATUITY_RATE : 0;
  const employerNps = basic * (i.employerNpsPct / 100);

  const grossCash = clamp0(ctc - employerPf - gratuity - employerNps);
  const variable = Math.min(clamp0(i.variablePay), grossCash);
  const fixedGross = grossCash - variable;
  const hra = Math.min(basic * (i.hraPctOfBasic / 100), clamp0(fixedGross - basic));
  const special = clamp0(fixedGross - basic - hra);

  const employeePf = employerPf;
  const pt = clamp0(i.professionalTax);

  // Employer NPS: deductible up to 14% (new) / 10% (old) of basic; excess is taxable.
  const npsTaxableNew = clamp0(employerNps - 0.14 * basic);
  const npsTaxableOld = clamp0(employerNps - 0.10 * basic);

  // ---- New regime ----
  const stdNew = 75000;
  const newTaxable = clamp0(grossCash + npsTaxableNew - stdNew);
  const newRegime: RegimeResult = {
    taxableIncome: newTaxable,
    tax: newRegimeTax(newTaxable),
    exemptions: [{ label: 'standardDeduction', amount: stdNew }],
  };

  // ---- Old regime ----
  const stdOld = 50000;
  const rentAnnual = clamp0(i.rentMonthly) * 12;
  const hraExempt = rentAnnual > 0
    ? clamp0(Math.min(hra, rentAnnual - 0.1 * basic, basic * (i.metroCity ? 0.5 : 0.4)))
    : 0;
  const d80C = Math.min(150000, employeePf + clamp0(i.sec80C));
  const d80D = Math.min(100000, clamp0(i.sec80D));
  const d24b = Math.min(200000, clamp0(i.homeLoanInterest));
  const d1B = Math.min(50000, clamp0(i.nps80CCD1B));
  const oldExemptions = [
    { label: 'standardDeduction', amount: stdOld },
    { label: 'professionalTax', amount: pt },
    { label: 'hraExemption', amount: hraExempt },
    { label: 'sec80C', amount: d80C },
    { label: 'sec80D', amount: d80D },
    { label: 'homeLoan', amount: d24b },
    { label: 'nps1B', amount: d1B },
  ].filter(e => e.amount > 0);
  const oldTaxable = clamp0(grossCash + npsTaxableOld - oldExemptions.reduce((s, e) => s + e.amount, 0));
  const oldRegime: RegimeResult = {
    taxableIncome: oldTaxable,
    tax: oldRegimeTax(oldTaxable),
    exemptions: oldExemptions,
  };

  const takeHome = (tax: number) => grossCash - employeePf - pt - tax;
  const monthly = (tax: number) => (fixedGross - employeePf - pt - tax * (fixedGross / (grossCash || 1))) / 12;

  return {
    basic, hra, special, fixedGross, variable,
    employerPf, employeePf, gratuity, employerNps,
    professionalTax: pt,
    newRegime, oldRegime,
    best: newRegime.tax <= oldRegime.tax ? 'new' : 'old',
    monthlyInHand: { new: monthly(newRegime.tax), old: monthly(oldRegime.tax) },
    annualTakeHome: { new: takeHome(newRegime.tax), old: takeHome(oldRegime.tax) },
  };
}

export const DEFAULT_INPUT: SalaryInput = {
  ctc: 1200000,
  variablePay: 0,
  basicPct: 50,
  hraPctOfBasic: 50,
  pfMode: 'capped',
  gratuityInCtc: true,
  employerNpsPct: 0,
  professionalTax: 2400,
  metroCity: true,
  rentMonthly: 0,
  sec80C: 0,
  sec80D: 0,
  homeLoanInterest: 0,
  nps80CCD1B: 0,
};
