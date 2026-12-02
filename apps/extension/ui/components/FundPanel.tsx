import { useState } from 'react';
import { ethToChf } from '@chainkeep/core';
import { toast } from 'sonner';
import { Button } from '@/ui/components/ui/button';
import { CopyButton, Group, Row, Spinner } from '@/ui/components/parts';
import { vaultAddress } from '@/ui/fixtures';
import { formatEth, shortAddress } from '@/ui/lib/format';
import { usePricing } from '@/ui/lib/pricing';
import { useSync } from '@/ui/lib/sync';
import { cn } from '@/ui/lib/utils';

const presets = ['10', '15', '30'];
const maxChf = 1000;
/** Used when the CHF price cannot be loaded. */
const fallbackEth = 0.01;

/** Balance in ETH and CHF, the vault address, and a top-up with an amount typed in CHF. */
export function FundPanel() {
  const sync = useSync();
  const price = usePricing();
  const [text, setText] = useState('15');

  const chf = Number(text);
  const valid = text !== '' && Number.isFinite(chf) && chf > 0 && chf <= maxChf;
  const eth = price.status === 'ready' ? chf / price.pricing.chfPerEth : fallbackEth;

  const type = (value: string) => {
    // Digits with at most one decimal point and two decimals.
    if (/^\d{0,4}(\.\d{0,2})?$/.test(value)) setText(value);
  };
  const add = () => {
    sync.fund(eth);
    toast.success(`${formatEth(eth)} of test ETH added`);
  };

  return (
    <>
      <Group>
        <div className="px-4 pt-4 pb-3">
          <div className="text-xs text-subtle">Balance</div>
          {/* CHF is the main figure; ETH is the detail. Without a price, ETH stands alone. */}
          <div className="flex items-baseline justify-between gap-3">
            <div className="text-[30px] leading-9 font-semibold tracking-tight tabular-nums">
              {price.status === 'ready' ? (
                <>
                  <span className="text-faint">CHF</span>{' '}
                  <span
                    key={sync.balance}
                    className="inline-block animate-in fade-in slide-in-from-bottom-2"
                  >
                    {ethToChf(sync.balance, price.pricing).toFixed(2)}
                  </span>
                </>
              ) : (
                <span className="inline-flex items-center gap-2">
                  {formatEth(sync.balance)}
                  {price.status === 'loading' && <Spinner />}
                </span>
              )}
            </div>
            {price.status === 'ready' && (
              <span key={sync.balance} className="text-[13px] text-subtle tabular-nums">
                {formatEth(sync.balance)}
              </span>
            )}
          </div>
        </div>
        <Row label="Vault address" action={<CopyButton value={vaultAddress} what="Address" />}>
          <span className="font-mono text-sm">{shortAddress(vaultAddress)}</span>
        </Row>
      </Group>

      <div className="flex flex-col gap-3 rounded-3xl bg-surface p-4">
        {price.status === 'error' ? (
          <div className="flex h-12 items-center justify-between text-[13px] text-subtle">
            CHF price did not load.
            <button
              type="button"
              onClick={price.refresh}
              className="font-medium text-ink underline underline-offset-2"
            >
              Try again
            </button>
          </div>
        ) : (
          <>
            <label className="flex h-12 items-center gap-2 rounded-2xl bg-canvas px-4 transition-shadow duration-150 focus-within:ring-2 focus-within:ring-accent">
              <span className="text-[15px] text-subtle">CHF</span>
              <input
                aria-label="Amount in CHF"
                inputMode="decimal"
                autoComplete="off"
                value={text}
                onChange={(e) => type(e.target.value)}
                className="min-w-0 flex-1 bg-transparent text-[22px] font-semibold tracking-tight tabular-nums outline-none"
              />
              <span className="flex items-center gap-1.5 text-[13px] text-subtle tabular-nums">
                {price.status === 'loading' ? (
                  <Spinner className="size-3" />
                ) : (
                  valid && formatEth(eth)
                )}
              </span>
            </label>
            <div className="flex gap-1.5">
              {presets.map((p) => (
                <button
                  key={p}
                  type="button"
                  aria-pressed={text === p}
                  onClick={() => setText(p)}
                  className={cn(
                    'h-8 flex-1 rounded-full text-[13px] font-medium tabular-nums outline-none transition-[transform,background-color,color] duration-150 focus-visible:ring-2 focus-visible:ring-accent active:scale-[0.97]',
                    text === p ? 'bg-ink text-white' : 'bg-field text-ink hover:bg-ink/15',
                  )}
                >
                  CHF {p}
                </button>
              ))}
            </div>
          </>
        )}
        <Button
          variant="secondary"
          size="lg"
          disabled={price.status === 'loading' || (price.status === 'ready' && !valid)}
          onClick={add}
        >
          {price.status === 'error' ? `Add ${formatEth(fallbackEth)} of test ETH` : 'Add test ETH'}
        </Button>
      </div>
    </>
  );
}
