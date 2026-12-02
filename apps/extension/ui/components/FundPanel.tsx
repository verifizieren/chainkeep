import { useState } from 'react';
import { ethToChf } from '@chainkeep/core';
import { toast } from 'sonner';
import { Button } from '@/ui/components/ui/button';
import { CopyButton, Group, Row, Spinner } from '@/ui/components/parts';
import { vaultAddress } from '@/ui/fixtures';
import { formatChf, formatEth, shortAddress } from '@/ui/lib/format';
import { usePricing } from '@/ui/lib/pricing';
import { useSync } from '@/ui/lib/sync';
import { cn } from '@/ui/lib/utils';

const presets = ['10', '15', '30'];
const maxChf = 1000;
/** Used when the CHF price cannot be loaded. */
const fallbackEth = 0.01;

/** A top-up typed in CHF as the main figure, with the balance and vault address below. */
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
    toast.success(`${Number(eth.toFixed(4))} test ETH added`);
  };

  return (
    <>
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
            {/* The amount is the main figure and is typed in place. */}
            <label className="block cursor-text">
              <span className="text-xs text-subtle">Amount</span>
              <span className="flex items-baseline gap-2">
                <span className="text-[30px] leading-10 font-semibold tracking-tight text-faint">
                  CHF
                </span>
                <input
                  aria-label="Amount in CHF"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0"
                  value={text}
                  onChange={(e) => type(e.target.value)}
                  className="min-w-0 flex-1 bg-transparent text-[30px] leading-10 font-semibold tracking-tight tabular-nums caret-ink outline-none placeholder:text-faint"
                />
                <span className="flex items-center text-[13px] text-subtle tabular-nums">
                  {price.status === 'loading' ? (
                    <Spinner className="size-3" />
                  ) : (
                    valid && formatEth(eth)
                  )}
                </span>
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
          {price.status === 'error' ? `Add ${fallbackEth} test ETH` : 'Add test ETH'}
        </Button>
      </div>

      <Group>
        <Row
          label="Balance"
          action={
            price.status === 'ready' && (
              <span className="pr-2 text-[13px] text-subtle tabular-nums">
                {formatEth(sync.balance)}
              </span>
            )
          }
        >
          <span key={sync.balance} className="inline-block tabular-nums animate-in fade-in">
            {price.status === 'ready'
              ? formatChf(ethToChf(sync.balance, price.pricing))
              : formatEth(sync.balance)}
          </span>
        </Row>
        <Row label="Vault address" action={<CopyButton value={vaultAddress} what="Address" />}>
          <span className="font-mono text-sm">{shortAddress(vaultAddress)}</span>
        </Row>
      </Group>
    </>
  );
}
