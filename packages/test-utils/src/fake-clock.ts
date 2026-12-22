/** A controllable clock for tests. Times are UTC instants (AGENTS.md rule 9). */
export interface FakeClock {
  now(): Date;
  advanceBy(milliseconds: number): void;
  set(instant: Date | string): void;
}

export function createFakeClock(start: Date | string = '2026-01-01T00:00:00.000Z'): FakeClock {
  let current = new Date(start).getTime();
  return {
    now: () => new Date(current),
    advanceBy: (milliseconds) => {
      current += milliseconds;
    },
    set: (instant) => {
      current = new Date(instant).getTime();
    },
  };
}
