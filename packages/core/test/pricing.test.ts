import { describe, expect, it } from 'vitest';
import {
  PricingError,
  estimateSnapshotGas,
  ethToChf,
  fetchPricing,
  gasCost,
  pricingSources,
  type FetchLike,
  type Pricing,
} from '../src';

const reply = (body: unknown, status = 200) => ({
  ok: status >= 200 && status < 300,
  status,
  json: () => Promise.resolve(body),
});

/** Answers the two sources; `overrides` replaces a reply by URL. */
function fakeFetch(overrides: Record<string, ReturnType<typeof reply>> = {}): FetchLike {
  const replies: Record<string, ReturnType<typeof reply>> = {
    [pricingSources.chfPerEth]: reply({
      data: { amount: '1422.31', base: 'ETH', currency: 'CHF' },
    }),
    [pricingSources.mainnetRpc]: reply({ jsonrpc: '2.0', id: 1, result: '0x3b9aca00' }),
    ...overrides,
  };
  return (url) => {
    const found = replies[url];
    return found ? Promise.resolve(found) : Promise.reject(new Error(`unexpected ${url}`));
  };
}

const pricing: Pricing = { chfPerEth: 2000, gasPriceWei: 1_000_000_000n, fetchedAt: 0 };

describe('fetchPricing', () => {
  it('reads the CHF price and the gas price', async () => {
    const result = await fetchPricing(fakeFetch());
    expect(result.chfPerEth).toBe(1422.31);
    expect(result.gasPriceWei).toBe(1_000_000_000n);
    expect(result.fetchedAt).toBeGreaterThan(0);
  });

  it('asks the RPC for eth_gasPrice and sends nothing else', async () => {
    const bodies: string[] = [];
    const inner = fakeFetch();
    await fetchPricing((url, init) => {
      if (init?.body) bodies.push(init.body);
      return inner(url, init);
    });
    expect(bodies).toHaveLength(1);
    expect(JSON.parse(bodies[0] ?? '')).toEqual({
      jsonrpc: '2.0',
      id: 1,
      method: 'eth_gasPrice',
      params: [],
    });
  });

  it.each([
    ['an HTTP error', { [pricingSources.chfPerEth]: reply({}, 503) }],
    ['a missing amount', { [pricingSources.chfPerEth]: reply({ data: {} }) }],
    ['a zero price', { [pricingSources.chfPerEth]: reply({ data: { amount: '0' } }) }],
    ['a malformed gas price', { [pricingSources.mainnetRpc]: reply({ result: 'fast' }) }],
    ['an RPC error body', { [pricingSources.mainnetRpc]: reply({ error: { code: -32000 } }) }],
  ])('throws PricingError on %s', async (_name, overrides) => {
    await expect(fetchPricing(fakeFetch(overrides))).rejects.toBeInstanceOf(PricingError);
  });

  it('throws PricingError when the network fails', async () => {
    const offline: FetchLike = () => Promise.reject(new TypeError('Failed to fetch'));
    await expect(fetchPricing(offline)).rejects.toBeInstanceOf(PricingError);
  });
});

describe('cost', () => {
  it('converts ETH to CHF', () => {
    expect(ethToChf(10, pricing)).toBe(20_000);
  });

  it('prices gas at the gas price and the ETH price', () => {
    // 500,000 gas at 1 gwei is 0.0005 ETH, which is CHF 1 at CHF 2,000 per ETH.
    const cost = gasCost(500_000n, pricing);
    expect(cost.eth).toBeCloseTo(0.0005, 12);
    expect(cost.chf).toBeCloseTo(1, 9);
  });
});

describe('estimateSnapshotGas', () => {
  it('returns the measured values at the measured sizes', () => {
    expect(estimateSnapshotGas(10)).toBe(186_880n);
    expect(estimateSnapshotGas(30)).toBe(513_450n);
    expect(estimateSnapshotGas(100)).toBe(1_166_590n);
  });

  it('interpolates between measured sizes', () => {
    expect(estimateSnapshotGas(20)).toBe(350_165n);
  });

  it('grows with the number of entries, also outside the measured range', () => {
    const sizes = [0, 1, 7, 10, 25, 30, 60, 100, 150];
    const gas = sizes.map(estimateSnapshotGas);
    for (let i = 1; i < gas.length; i++) {
      expect(gas[i]).toBeGreaterThan(gas[i - 1] ?? 0n);
    }
  });

  it('never goes below the base transaction cost', () => {
    expect(estimateSnapshotGas(0)).toBeGreaterThanOrEqual(21_000n);
  });

  it('rejects negative and fractional counts', () => {
    expect(() => estimateSnapshotGas(-1)).toThrow(RangeError);
    expect(() => estimateSnapshotGas(1.5)).toThrow(RangeError);
  });
});
