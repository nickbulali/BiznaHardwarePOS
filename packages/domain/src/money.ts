export type Cents = bigint;

export function cents(value: bigint): Cents {
  if (value < 0n) {
    throw new RangeError('Cents cannot be negative');
  }
  return value;
}

export function addMoney(left: Cents, right: Cents): Cents {
  return left + right;
}

export function subtractMoney(left: Cents, right: Cents): Cents {
  if (right > left) {
    throw new RangeError('Cannot subtract more cents than are available');
  }
  return left - right;
}

export function multiplyMoneyByMilliUnits(
  unitPriceCents: Cents,
  quantityMilliUnits: bigint,
): Cents {
  if (quantityMilliUnits < 0n) {
    throw new RangeError('Quantity cannot be negative');
  }

  const numerator = unitPriceCents * quantityMilliUnits;
  const quotient = numerator / 1000n;
  const remainder = numerator % 1000n;
  return quotient + (remainder >= 500n ? 1n : 0n);
}
