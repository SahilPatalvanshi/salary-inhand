import { describe, it, expect } from 'vitest';
import { newRegimeTax, oldRegimeTax, calculate, DEFAULT_INPUT } from './tax';

describe('new regime (TY 2026-27)', () => {
  it('zero tax up to ₹12 lakh taxable', () => {
    expect(newRegimeTax(1200000)).toBe(0);
  });
  it('marginal relief just above ₹12 lakh', () => {
    // slab tax at 12.1L = 61,500 but capped at income above 12L = 10,000 (+cess)
    expect(newRegimeTax(1210000)).toBe(10400);
  });
  it('₹16 lakh taxable', () => {
    // 20k + 40k + 60k = 1.2L, +4% cess
    expect(newRegimeTax(1600000)).toBe(124800);
  });
  it('₹24 lakh taxable', () => {
    // 20k+40k+60k+80k+100k = 3L
    expect(newRegimeTax(2400000)).toBe(312000);
  });
  it('surcharge marginal relief just above ₹50 lakh', () => {
    const at50 = newRegimeTax(5000000);
    const at5001 = newRegimeTax(5001000);
    // extra tax should not exceed the extra income (+ cess)
    expect(at5001 - at50).toBeLessThanOrEqual(Math.ceil(1000 * 1.04) + 1);
  });
});

describe('old regime', () => {
  it('rebate up to ₹5 lakh', () => expect(oldRegimeTax(500000)).toBe(0));
  it('₹10 lakh taxable', () => expect(oldRegimeTax(1000000)).toBe(117000)); // 12.5k + 1L, +cess
});

describe('calculate()', () => {
  it('₹12 LPA CTC with 50% basic and capped PF', () => {
    const r = calculate(DEFAULT_INPUT);
    expect(r.basic).toBe(600000);
    expect(r.employerPf).toBe(21600);
    expect(r.gratuity).toBeCloseTo(28860);
    // gross cash = 12L - 21.6k - 28.86k = 11,49,540; taxable 10,74,540, so no tax in new regime
    expect(r.newRegime.tax).toBe(0);
    expect(r.best).toBe('new');
    expect(Math.round(r.monthlyInHand.new)).toBe(Math.round((1149540 - 21600 - 2400) / 12));
  });
  it('old regime HRA exemption picks min of 3 rules', () => {
    const r = calculate({ ...DEFAULT_INPUT, rentMonthly: 25000 });
    const hra = r.oldRegime.exemptions.find(e => e.label === 'hraExemption')!;
    // HRA = 3L, rent-10% basic = 3L-60k = 2.4L, 50% basic = 3L, minimum 2.4L
    expect(hra.amount).toBe(240000);
  });
});
