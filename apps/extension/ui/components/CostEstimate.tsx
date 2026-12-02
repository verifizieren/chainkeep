import { gasCost } from '@chainkeep/core';
import { RefreshCwIcon } from 'lucide-react';
import { Spinner } from '@/ui/components/parts';
import { formatChf, formatGas, formatGwei } from '@/ui/lib/format';
import { usePricing } from '@/ui/lib/pricing';

/** What `gas` would cost on Ethereum right now, in CHF, from live prices. */
export function CostEstimate({ gas }: { gas: bigint }) {
  const price = usePricing();
  return (
    <div
      role="status"
      className="flex min-h-[58px] items-center gap-2.5 rounded-2xl bg-canvas px-3.5 py-2.5 text-[13px]"
    >
      {price.status === 'loading' && (
        <>
          <Spinner />
          <span className="animate-pulse text-subtle">Getting current gas and ETH prices</span>
        </>
      )}
      {price.status === 'error' && (
        <>
          <span className="flex-1 text-subtle">Gas and ETH prices did not load.</span>
          <button
            type="button"
            onClick={price.refresh}
            className="font-medium underline underline-offset-2"
          >
            Try again
          </button>
        </>
      )}
      {price.status === 'ready' && (
        <>
          <div className="min-w-0 flex-1 animate-in fade-in slide-in-from-bottom-1 duration-300">
            <div className="font-medium tabular-nums">
              About {formatChf(gasCost(gas, price.pricing).chf)} on Ethereum
            </div>
            <div className="text-xs text-subtle tabular-nums">
              {formatGas(gas)} gas at {formatGwei(price.pricing.gasPriceWei)}, ETH at{' '}
              {formatChf(price.pricing.chfPerEth)}. Free on this test network.
            </div>
          </div>
          <button
            type="button"
            aria-label="Update prices"
            onClick={price.refresh}
            className="grid size-7 shrink-0 place-content-center rounded-full text-subtle outline-none hover:bg-ink/[0.07] focus-visible:ring-2 focus-visible:ring-accent"
          >
            <RefreshCwIcon className="size-3.5" />
          </button>
        </>
      )}
    </div>
  );
}
