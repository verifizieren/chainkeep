import { pricingSources } from './config';

export class PricingError extends Error {
  override readonly name = 'PricingError';
}

export interface Pricing {
  /** Price of one ETH in Swiss francs. */
  readonly chfPerEth: number;
  /** Current Ethereum mainnet gas price in wei. */
  readonly gasPriceWei: bigint;
  /** Unix time in milliseconds when both values were read. */
  readonly fetchedAt: number;
}

export interface GasCost {
  readonly eth: number;
  readonly chf: number;
}

/** The part of `fetch` this module needs, so tests can pass a fake. */
export type FetchLike = (
  url: string,
  init?: { method?: string; headers?: Record<string, string>; body?: string },
) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

function field(value: unknown, key: string): unknown {
  return typeof value === 'object' && value !== null
    ? (value as Record<string, unknown>)[key]
    : undefined;
}

async function readJson(fetchFn: FetchLike, url: string, init?: Parameters<FetchLike>[1]) {
  let response: Awaited<ReturnType<FetchLike>>;
  try {
    response = await fetchFn(url, init);
  } catch (cause) {
    throw new PricingError(`request to ${new URL(url).host} failed`, { cause });
  }
  if (!response.ok) throw new PricingError(`${new URL(url).host} answered ${response.status}`);
  return response.json();
}

async function fetchChfPerEth(fetchFn: FetchLike): Promise<number> {
  const body = await readJson(fetchFn, pricingSources.chfPerEth);
  const amount = Number(field(field(body, 'data'), 'amount'));
  if (!Number.isFinite(amount) || amount <= 0) throw new PricingError('no ETH price in response');
  return amount;
}

async function fetchGasPriceWei(fetchFn: FetchLike): Promise<bigint> {
  const body = await readJson(fetchFn, pricingSources.mainnetRpc, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_gasPrice', params: [] }),
  });
  const result = field(body, 'result');
  if (typeof result !== 'string' || !/^0x[0-9a-fA-F]+$/.test(result)) {
    throw new PricingError('no gas price in response');
  }
  return BigInt(result);
}

/** Reads the ETH price in CHF and the mainnet gas price. Throws `PricingError`. */
export async function fetchPricing(fetchFn: FetchLike = fetch): Promise<Pricing> {
  const [chfPerEth, gasPriceWei] = await Promise.all([
    fetchChfPerEth(fetchFn),
    fetchGasPriceWei(fetchFn),
  ]);
  return { chfPerEth, gasPriceWei, fetchedAt: Date.now() };
}

export function ethToChf(eth: number, pricing: Pricing): number {
  return eth * pricing.chfPerEth;
}

/** What `gas` units would cost on Ethereum mainnet at the given prices. */
export function gasCost(gas: bigint, pricing: Pricing): GasCost {
  const eth = Number(gas * pricing.gasPriceWei) / 1e18;
  return { eth, chf: ethToChf(eth, pricing) };
}

// Measured on anvil (docs/data/gas-anvil.csv): snapshot gas by number of entries.
const snapshotGas: readonly (readonly [entries: number, gas: number])[] = [
  [10, 186_610],
  [30, 513_690],
  [100, 1_166_860],
];
const baseTxGas = 21_000;

/**
 * Rough gas for a snapshot of `entries` passwords, interpolated between the
 * measured points. Good enough to show a price before the vault is unlocked;
 * `compact()` uses `estimateContractGas` on the real transaction (SPEC 7.4).
 */
export function estimateSnapshotGas(entries: number): bigint {
  if (!Number.isInteger(entries) || entries < 0) throw new RangeError('entries must be >= 0');
  const upper = snapshotGas.findIndex(([n]) => entries <= n);
  // Outside the measured range, continue the nearest segment.
  const hi = upper === -1 ? snapshotGas.length - 1 : Math.max(upper, 1);
  const [x0, y0] = snapshotGas[hi - 1] as readonly [number, number];
  const [x1, y1] = snapshotGas[hi] as readonly [number, number];
  const gas = y0 + ((entries - x0) * (y1 - y0)) / (x1 - x0);
  return BigInt(Math.max(baseTxGas, Math.round(gas)));
}
