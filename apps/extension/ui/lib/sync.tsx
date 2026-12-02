// Prototype stand-in for the sync state the background worker will report.
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';

export type EntryStatus = 'saving' | 'conflict';

export interface Sync {
  /** Entry ids with a change that is not on the chain yet. */
  saving: string[];
  /** Entry ids that two devices changed at the same time. */
  conflicts: string[];
  /** Number of changes the chain has confirmed. */
  saved: number;
  /** Vault balance in ETH. */
  balance: number;
  fund: (eth: number) => void;
  /** Entry ids removed from the vault state but kept in this device's archive. */
  hidden: string[];
  hide: (id: string) => void;
  unhide: (id: string) => void;
  save: (id: string) => void;
  resolve: (id: string) => void;
}

// The frames page renders screens without a provider and shows this fixed state.
const SyncContext = createContext<Sync>({
  saving: ['2'],
  conflicts: ['3'],
  saved: 41,
  balance: 0.0106,
  fund: () => {},
  hidden: ['7'],
  hide: () => {},
  unhide: () => {},
  save: () => {},
  resolve: () => {},
});

export const useSync = (): Sync => useContext(SyncContext);

export function statusOf(sync: Sync, id: string): EntryStatus | undefined {
  if (sync.conflicts.includes(id)) return 'conflict';
  if (sync.saving.includes(id)) return 'saving';
  return undefined;
}

export function syncMessage(sync: Sync): string {
  const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
  if (sync.conflicts.length > 0) return `${plural(sync.conflicts.length, 'conflict')} to resolve`;
  if (sync.saving.length > 0) return `Saving ${plural(sync.saving.length, 'change')}`;
  return 'Everything saved';
}

/** Pretends the chain confirms one waiting change every few seconds while `active`. */
export function SyncProvider({ active, children }: { active: boolean; children: ReactNode }) {
  const [saving, setSaving] = useState<string[]>(['2']);
  const [conflicts, setConflicts] = useState<string[]>(['3']);
  const [saved, setSaved] = useState(41);
  const [balance, setBalance] = useState(0);
  const [hidden, setHidden] = useState<string[]>(['7']);

  useEffect(() => {
    if (!active || saving.length === 0) return;
    const timer = window.setTimeout(() => {
      setSaving((s) => s.slice(1));
      setSaved((n) => n + 1);
    }, 3500);
    return () => window.clearTimeout(timer);
  }, [active, saving]);

  const value = useMemo<Sync>(() => {
    const save = (id: string) => setSaving((s) => (s.includes(id) ? s : [...s, id]));
    return {
      saving,
      conflicts,
      saved,
      balance,
      fund: (eth) => setBalance((b) => b + eth),
      hidden,
      // Hiding and unhiding are both changes that go to the chain.
      hide: (id) => {
        setHidden((h) => (h.includes(id) ? h : [...h, id]));
        setSaved((n) => n + 1);
      },
      unhide: (id) => {
        setHidden((h) => h.filter((x) => x !== id));
        save(id);
      },
      save,
      resolve: (id) => {
        setConflicts((c) => c.filter((x) => x !== id));
        save(id);
      },
    };
  }, [saving, conflicts, saved, balance, hidden]);

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}
