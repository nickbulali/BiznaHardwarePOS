import { describe, expect, it } from 'vitest';
import * as fc from 'fast-check';
import { convertMilliUnits, milliUnits } from './quantity.js';

describe('quantity', () => {
  it('stores quantities as milli-units and rejects negatives', () => {
    expect(milliUnits(2500n)).toBe(2500n);
    expect(milliUnits(0n)).toBe(0n);
    expect(() => milliUnits(-1n)).toThrow(RangeError);
  });

  it('converts 2 boxes of 100 pieces into 200 pieces (AGENTS.md 6.1)', () => {
    expect(convertMilliUnits(2000n, 100n)).toBe(200_000n);
  });

  it('rejects a negative quantity or a non-positive factor', () => {
    expect(() => convertMilliUnits(-1n, 100n)).toThrow(RangeError);
    expect(() => convertMilliUnits(1000n, 0n)).toThrow(RangeError);
    expect(() => convertMilliUnits(1000n, -5n)).toThrow(RangeError);
  });

  it('preserves quantity under generated factors', async () => {
    await fc.assert(
      fc.property(
        fc.bigInt({ min: 0n, max: 100_000_000n }),
        fc.bigInt({ min: 1n, max: 10_000n }),
        (quantity, factor) => {
          expect(convertMilliUnits(quantity, factor)).toBe(quantity * factor);
        },
      ),
    );
  });

  it('factor 1 is the identity', async () => {
    await fc.assert(
      fc.property(fc.bigInt({ min: 0n, max: 100_000_000n }), (quantity) => {
        expect(convertMilliUnits(quantity, 1n)).toBe(quantity);
      }),
    );
  });
});
