import { ethToChf } from '@chainkeep/core';
import { RefreshCwIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/ui/components/ui/button';
import { Caption, CopyButton, Group, Row, Spinner } from '@/ui/components/parts';
import { vaultAddress } from '@/ui/fixtures';
import { formatChf, formatEth, shortAddress } from '@/ui/lib/format';
import { usePricing } from '@/ui/lib/pricing';
import { useSync } from '@/ui/lib/sync';

const topUp = 10;

/** Balance in ETH and CHF, the address to send to, and the test-network top-up. */
export function FundPanel() {
  const sync = useSync();
  const price = usePricing();
  const fund = () => {
    sync.fund(topUp);
    toast.success(`${topUp} test ETH added`);
  };
  return (
    <>
      <Group>
        <div className="flex items-end justify-between gap-3 px-4 pt-4 pb-3">
          <div className="min-w-0">
            <div className="text-xs text-subtle">Balance</div>
            <div className="text-[30px] leading-9 font-semibold tracking-tight tabular-nums">
              <span
                key={sync.balance}
                className="inline-block animate-in fade-in slide-in-from-bottom-2"
              >
                {Number(sync.balance.toFixed(4))}
              </span>{' '}
              <span className="text-faint">ETH</span>
            </div>
            <div className="mt-0.5 flex h-5 items-center gap-1.5 text-[13px] text-subtle">
              {price.status === 'loading' && (
                <>
                  <Spinner className="size-3" />
                  Getting the ETH price
                </>
              )}
              {price.status === 'ready' && (
                <span key={sync.balance} className="tabular-nums animate-in fade-in duration-300">
                  {formatChf(ethToChf(sync.balance, price.pricing))}
                </span>
              )}
              {price.status === 'error' && (
                <button
                  type="button"
                  onClick={price.refresh}
                  className="underline underline-offset-2"
                >
                  CHF price unavailable. Try again
                </button>
              )}
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={fund}>
            Add {topUp} test ETH
          </Button>
        </div>
        <Row label="Vault address" action={<CopyButton value={vaultAddress} what="Address" />}>
          <span className="font-mono text-sm">{shortAddress(vaultAddress)}</span>
        </Row>
      </Group>
      {price.status === 'ready' && (
        <div className="flex items-center justify-between px-1 text-[13px] text-subtle">
          <span className="tabular-nums">
            {formatEth(1)} is {formatChf(price.pricing.chfPerEth)} right now
          </span>
          <button
            type="button"
            aria-label="Update price"
            onClick={price.refresh}
            className="grid size-6 place-content-center rounded-full outline-none hover:bg-ink/[0.07] focus-visible:ring-2 focus-visible:ring-accent"
          >
            <RefreshCwIcon className="size-3.5" />
          </button>
        </div>
      )}
      <Caption>
        Test ETH costs nothing. The CHF amount is what the same balance is worth on Ethereum.
      </Caption>
      <Caption>
        On Sepolia, get test ETH from a faucet. Sending it from your own wallet publicly links that
        wallet to this vault.
      </Caption>
    </>
  );
}
