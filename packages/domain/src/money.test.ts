import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { addMoney, cents, multiplyMoneyByMilliUnits, subtractMoney } from './money.js';

const amount = fc.bigInt({ min: 0n, max: 10_000_000_000n });

describe('money', () => {
  it('accepts non-negative cents and rejects negative ones', () => {
    expect(cents(0n)).toBe(0n);
    expect(cents(12_345n)).toBe(12_345n);
    expect(() => cents(-1n)).toThrow(RangeError);
  });

  it('adds integer cents exactly', () => {
    expect(addMoney(125n, 75n)).toBe(200n);
  });

  it('subtracts cents and refuses to go below zero', () => {
    expect(subtractMoney(500n, 125n)).toBe(375n);
    expect(subtractMoney(500n, 500n)).toBe(0n);
    expect(() => subtractMoney(100n, 101n)).toThrow(RangeError);
  });

  it('rounds product of cents and milli-units half-up', () => {
    expect(multiplyMoneyByMilliUnits(1n, 500n)).toBe(1n);
    expect(multiplyMoneyByMilliUnits(1n, 499n)).toBe(0n);
    expect(multiplyMoneyByMilliUnits(12_999n, 2_500n)).toBe(32_498n); // 324.975 -> 324.98
  });

  it('rejects a negative quantity', () => {
    expect(() => multiplyMoneyByMilliUnits(100n, -1n)).toThrow(RangeError);
  });

  it('addition is commutative and has zero as identity', () => {
    fc.assert(
      fc.property(amount, amount, (a, b) => {
        expect(addMoney(a, b)).toBe(addMoney(b, a));
        expect(addMoney(a, 0n)).toBe(a);
      }),
    );
  });

  it('subtraction undoes addition', () => {
    fc.assert(
      fc.property(amount, amount, (a, b) => {
        expect(subtractMoney(addMoney(a, b), b)).toBe(a);
      }),
    );
  });

  it('whole-unit quantities never round', () => {
    fc.assert(
      fc.property(amount, fc.bigInt({ min: 0n, max: 10_000n }), (price, units) => {
        expect(multiplyMoneyByMilliUnits(price, units * 1000n)).toBe(price * units);
      }),
    );
  });

  it('half-up rounding stays within half a cent of the exact value', () => {
    fc.assert(
      fc.property(amount, fc.bigInt({ min: 0n, max: 10_000_000n }), (price, qty) => {
        const rounded = multiplyMoneyByMilliUnits(price, qty);
        const exactTimes1000 = price * qty;
        const diff = rounded * 1000n - exactTimes1000;
        expect(diff >= -500n && diff < 500n).toBe(true);
      }),
    );
  });
});
