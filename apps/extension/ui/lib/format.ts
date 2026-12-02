/** 0x7E3a...6f01 */
export function shortAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

export function mask(length = 14): string {
  return '•'.repeat(length);
}
