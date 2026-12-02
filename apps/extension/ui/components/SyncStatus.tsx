import { CheckIcon } from 'lucide-react';
import { Spinner } from '@/ui/components/parts';
import { useNav } from '@/ui/lib/nav';
import { syncMessage, useSync } from '@/ui/lib/sync';

export function SyncIcon() {
  const sync = useSync();
  if (sync.conflicts.length > 0)
    return <span className="m-[3px] size-2 rounded-full bg-conflict" />;
  if (sync.saving.length > 0) return <Spinner />;
  return <CheckIcon className="size-3.5" strokeWidth={2.5} />;
}

/** One sentence about the vault's sync state. Shows the most urgent thing only. */
export function SyncStatus() {
  const nav = useNav();
  const sync = useSync();
  const message = syncMessage(sync);
  return (
    <button
      type="button"
      role="status"
      onClick={() => nav.go(sync.conflicts.length > 0 ? 'conflict' : 'settings')}
      className="ml-2 flex h-9 items-center gap-2 rounded-full bg-surface pr-3.5 pl-3 text-[13px] font-medium outline-none transition-transform duration-150 focus-visible:ring-2 focus-visible:ring-accent active:scale-[0.97]"
    >
      <span
        key={message}
        className="flex items-center gap-2 animate-in fade-in slide-in-from-bottom-1 duration-200"
      >
        <SyncIcon />
        {message}
      </span>
    </button>
  );
}
