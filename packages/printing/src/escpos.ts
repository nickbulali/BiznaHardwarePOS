// ESC/POS command primitives. The receipt builder (ReceiptModel -> bytes) arrives in Phase 2.

const ESC = 0x1b;
const GS = 0x1d;

/** ESC @ — reset the printer to its power-on state. */
export function initialize(): Uint8Array {
  return Uint8Array.of(ESC, 0x40);
}

/** GS V 66 0 — feed to the cutter and perform a partial cut. */
export function partialCut(): Uint8Array {
  return Uint8Array.of(GS, 0x56, 0x42, 0x00);
}

/** Concatenate command chunks into one buffer for the printer. */
export function concatBytes(chunks: readonly Uint8Array[]): Uint8Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.length;
  }
  return out;
}
