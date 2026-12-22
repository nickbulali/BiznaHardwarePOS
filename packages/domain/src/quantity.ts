export type MilliUnits = bigint;

export function milliUnits(value: bigint): MilliUnits {
  if (value < 0n) {
    throw new RangeError('Milli-units cannot be negative');
  }
  return value;
}

export function convertMilliUnits(
  quantityMilliUnits: MilliUnits,
  factorToBaseUnits: bigint,
): MilliUnits {
  if (quantityMilliUnits < 0n || factorToBaseUnits <= 0n) {
    throw new RangeError('Quantity and unit factor must be positive');
  }
  return quantityMilliUnits * factorToBaseUnits;
}
