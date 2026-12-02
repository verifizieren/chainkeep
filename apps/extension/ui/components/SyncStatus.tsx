import { CheckIcon } from 'lucide-react';
import { Spinner } from '@/ui/components/parts';
import { useSync } from '@/ui/lib/sync';

export function SyncIcon() {
  const sync = useSync();
  if (sync.conflicts.length > 0)
    return <span className="m-[3px] size-2 rounded-full bg-conflict" />;
  if (sync.saving.length > 0) return <Spinner />;
  return <CheckIcon className="size-3.5" strokeWidth={2.5} />;
}
