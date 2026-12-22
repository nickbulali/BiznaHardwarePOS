import { describe, expect, it } from 'vitest';
import { concatBytes, initialize, partialCut } from './escpos.js';

describe('escpos primitives', () => {
  it('emits ESC @ to initialise', () => {
    expect([...initialize()]).toEqual([0x1b, 0x40]);
  });

  it('emits GS V 66 0 for a partial cut', () => {
    expect([...partialCut()]).toEqual([0x1d, 0x56, 0x42, 0x00]);
  });

  it('concatenates chunks in order', () => {
    expect([...concatBytes([initialize(), partialCut()])]).toEqual([
      0x1b, 0x40, 0x1d, 0x56, 0x42, 0x00,
    ]);
  });
});
