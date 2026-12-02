import { useCallback, useEffect, useState } from 'react';
import { fetchPricing, type Pricing } from '@chainkeep/core';

export type PricingState =
  { status: 'loading' } | { status: 'ready'; pricing: Pricing } | { status: 'error' };

const maxAgeMs = 60_000;
let cached: Pricing | undefined;
let inFlight: Promise<Pricing> | undefined;

function load(force: boolean): Promise<Pricing> {
  if (!force && cached && Date.now() - cached.fetchedAt < maxAgeMs) return Promise.resolve(cached);
  inFlight ??= fetchPricing()
    .then((pricing) => (cached = pricing))
    .finally(() => (inFlight = undefined));
  return inFlight;
}

/** Current ETH price in CHF and mainnet gas price, shared by all screens for a minute. */
export function usePricing(): PricingState & { refresh: () => void } {
  const [state, setState] = useState<PricingState>(
    cached ? { status: 'ready', pricing: cached } : { status: 'loading' },
  );

  const run = useCallback((force: boolean) => {
    let current = true;
    if (force) setState({ status: 'loading' });
    load(force).then(
      (pricing) => current && setState({ status: 'ready', pricing }),
      () => current && setState({ status: 'error' }),
    );
    return () => {
      current = false;
    };
  }, []);

  useEffect(() => run(false), [run]);
  return { ...state, refresh: () => void run(true) };
}
