import { describe, expect, it } from 'vitest';
import { createFakeClock } from './fake-clock.js';

describe('createFakeClock', () => {
  it('starts at the given instant and advances deterministically', () => {
    const clock = createFakeClock('2026-12-22T06:00:00.000Z');
    clock.advanceBy(90_000);
    expect(clock.now().toISOString()).toBe('2026-12-22T06:01:30.000Z');
  });

  it('can be set to a new instant', () => {
    const clock = createFakeClock();
    clock.set('2027-01-01T00:00:00.000Z');
    expect(clock.now().toISOString()).toBe('2027-01-01T00:00:00.000Z');
  });
});
