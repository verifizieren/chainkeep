// Clickable design prototype: every screen, wired together with sample data.
import { useMemo, useState, type FunctionComponent } from 'react';
import { Toaster } from '@/ui/components/ui/sonner';
import { NavProvider, type Nav, type ScreenName } from '@/ui/lib/nav';
import { SyncProvider } from '@/ui/lib/sync';
import { cn } from '@/ui/lib/utils';
import {
  AddFunds,
  ConfirmWords,
  FundAddress,
  MasterPassword,
  Restore,
  ShowWords,
  Welcome,
} from '@/ui/screens/onboarding';
import {
  Conflict,
  EntryView,
  HiddenEntries,
  Settings,
  Unlock,
  VaultList,
} from '@/ui/screens/vault';

export const screens: Record<ScreenName, FunctionComponent> = {
  welcome: Welcome,
  showWords: ShowWords,
  confirmWords: ConfirmWords,
  restore: Restore,
  masterPassword: MasterPassword,
  fund: FundAddress,
  unlock: Unlock,
  vault: VaultList,
  entry: EntryView,
  conflict: Conflict,
  settings: Settings,
  addFunds: AddFunds,
  hidden: HiddenEntries,
};

export function App({ initial = 'welcome' }: { initial?: ScreenName }) {
  const [stack, setStack] = useState<ScreenName[]>([initial]);
  const [forward, setForward] = useState(true);
  const nav = useMemo<Nav>(
    () => ({
      go: (screen) => {
        setForward(true);
        setStack((s) => [...s, screen]);
      },
      back: () => {
        setForward(false);
        setStack((s) => (s.length > 1 ? s.slice(0, -1) : s));
      },
    }),
    [],
  );
  const current = stack[stack.length - 1] ?? initial;
  const Current = screens[current];
  return (
    <NavProvider value={nav}>
      <SyncProvider active={current === 'vault'}>
        <div className="h-[580px] w-[360px] overflow-hidden bg-canvas">
          <div
            key={`${stack.length}-${current}`}
            className={cn(
              'animate-in fade-in duration-200',
              forward ? 'slide-in-from-right-3' : 'slide-in-from-left-3',
            )}
          >
            <Current />
          </div>
        </div>
      </SyncProvider>
      <Toaster />
    </NavProvider>
  );
}
