import type { WriteState } from '@/ui/fixtures';
import { cn } from '@/ui/lib/utils';

const linkStyle: Record<WriteState, string> = {
  confirmed: 'border-ink bg-ink',
  pending: 'border-pending animate-link-pulse',
  conflict: 'border-conflict bg-conflict',
};

/** The vault log at a glance: one link per recent write, newest on the right. */
export function ChainStrip({
  writes,
  head,
  brief = false,
  className,
}: {
  writes: WriteState[];
  head: number;
  /** Show only the most urgent count, for narrow places. */
  brief?: boolean;
  className?: string;
}) {
  // Eight links are enough to read the state; older writes are all confirmed.
  const recent = writes.slice(-8);
  const pending = writes.filter((w) => w === 'pending').length;
  const conflicts = writes.filter((w) => w === 'conflict').length;
  const summary = [
    `Synced to write ${head}`,
    pending && `${pending} not sent yet`,
    conflicts && `${conflicts} in conflict`,
  ]
    .filter(Boolean)
    .join(', ');

  return (
    <div role="status" aria-label={summary} className={cn('flex items-center gap-3', className)}>
      <ol aria-hidden className="flex">
        {recent.map((state, i) => (
          <li
            key={i}
            className={cn(
              'h-2.5 w-[18px] rounded-full border-[2.5px]',
              i > 0 && '-ml-1.5',
              linkStyle[state],
            )}
          />
        ))}
      </ol>
      <span aria-hidden className="flex items-baseline gap-2 text-[13px] whitespace-nowrap">
        <span className="font-semibold tabular-nums">#{head}</span>
        {pending > 0 && !(brief && conflicts > 0) && (
          <span className="text-pending">{pending} pending</span>
        )}
        {conflicts > 0 && <span className="text-conflict">{conflicts} conflict</span>}
      </span>
    </div>
  );
}
