import { describe, expect, it } from 'vitest';
import { AppSchema } from './index.js';

describe('AppSchema', () => {
  it('is a valid PowerSync schema', () => {
    expect(() => AppSchema.validate()).not.toThrow();
  });
});
