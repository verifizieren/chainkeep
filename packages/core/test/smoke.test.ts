import { describe, expect, it } from 'vitest';

describe('test environment', () => {
  it('has WebCrypto', () => {
    expect(globalThis.crypto.subtle).toBeDefined();
  });
});
