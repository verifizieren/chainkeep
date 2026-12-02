/** 0x7E3a...6f01 */
export function shortAddress(address: string): string {
  return `${address.slice(0, 6)}\u2026${address.slice(-4)}`;
}

export function mask(length = 14): string {
  return '\u2022'.repeat(length);
}

const chfWhole = new Intl.NumberFormat('de-CH', {
  style: 'currency',
  currency: 'CHF',
  maximumFractionDigits: 0,
});
const chfCents = new Intl.NumberFormat('de-CH', { style: 'currency', currency: 'CHF' });

/** CHF 14'223 for large amounts, CHF 0.42 for small ones. */
export function formatChf(amount: number): string {
  if (amount > 0 && amount < 0.01) return 'under CHF 0.01';
  return (amount >= 100 ? chfWhole : chfCents).format(amount);
}

export function formatEth(amount: number): string {
  return `${Number(amount.toFixed(4))} ETH`;
}

export function formatGwei(wei: bigint): string {
  const gwei = Number(wei) / 1e9;
  return `${gwei < 1 ? gwei.toFixed(2) : gwei.toFixed(1)} gwei`;
}

/** 137895 becomes 138,000. */
export function formatGas(gas: bigint): string {
  return (Math.round(Number(gas) / 1000) * 1000).toLocaleString('en-US');
}
