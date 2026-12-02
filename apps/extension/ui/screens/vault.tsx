import { useState, type FormEvent } from 'react';
import {
  ArchiveIcon,
  ArchiveRestoreIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  PlusIcon,
  RefreshCwIcon,
  SearchIcon,
  SettingsIcon,
  XIcon,
} from 'lucide-react';
import { toast } from 'sonner';
import { SyncIcon, SyncStatus } from '@/ui/components/SyncStatus';
import { Button } from '@/ui/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/ui/components/ui/dialog';
import { Slider } from '@/ui/components/ui/slider';
import { Switch } from '@/ui/components/ui/switch';
import { Textarea } from '@/ui/components/ui/textarea';
import {
  Caption,
  CopyButton,
  Field,
  Group,
  IconButton,
  Mark,
  Monogram,
  Row,
  Screen,
  SecretInput,
  Segmented,
  Spinner,
  TopBar,
} from '@/ui/components/parts';
import { contractAddress, entries, vaultAddress, type SampleEntry } from '@/ui/fixtures';
import { formatChf, formatEth, mask, shortAddress } from '@/ui/lib/format';
import { usePricing } from '@/ui/lib/pricing';
import { CostEstimate } from '@/ui/components/CostEstimate';
import { estimateSnapshotGas, ethToChf } from '@chainkeep/core';
import { useNav } from '@/ui/lib/nav';
import { statusOf, syncMessage, useSync } from '@/ui/lib/sync';
import { cn } from '@/ui/lib/utils';

export function Unlock() {
  const nav = useNav();
  const [password, setPassword] = useState('');
  const [wrong, setWrong] = useState(false);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (password.length === 0) {
      setWrong(true);
      return;
    }
    nav.go('vault');
  };
  return (
    <form onSubmit={submit} className="contents">
      <Screen
        className="pt-10"
        footer={
          <>
            <Button size="lg" type="submit">
              Unlock
            </Button>
            <Button size="lg" variant="ghost" onClick={() => nav.go('restore')}>
              Forgot it? Use your recovery phrase
            </Button>
          </>
        }
      >
        <div className="px-1 pb-4">
          <Mark />
          <h1 className="mt-5 text-[30px] leading-9 font-semibold tracking-tight">
            Unlock ChainKeep
          </h1>
          <p className="mt-1 text-subtle">It locks after 15 minutes without use.</p>
        </div>
        <div className={cn(wrong && 'animate-shake')} onAnimationEnd={() => setWrong(false)}>
          <SecretInput
            autoFocus
            aria-label="Master password"
            placeholder="Master password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </div>
      </Screen>
    </form>
  );
}

const statusLine = {
  saving: 'Saving',
  conflict: 'Two versions. Choose one',
};

function EntryRow({ entry }: { entry: SampleEntry }) {
  const nav = useNav();
  const status = statusOf(useSync(), entry.id);
  return (
    <div className="group flex h-[60px] items-center pr-2 transition-colors duration-150 hover:bg-ink/[0.03]">
      <button
        type="button"
        onClick={() => nav.go(status === 'conflict' ? 'conflict' : 'entry')}
        className="flex h-full min-w-0 flex-1 items-center gap-3 pl-3 text-left outline-none focus-visible:bg-ink/[0.05]"
      >
        <Monogram name={entry.title} status={status} />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[15px] font-medium">{entry.title}</span>
          <span
            key={status}
            className={cn(
              'block truncate text-[13px] animate-in fade-in duration-300',
              status === 'conflict' ? 'text-conflict' : 'text-subtle',
            )}
          >
            {status ? statusLine[status] : entry.username}
          </span>
        </span>
      </button>
      <span className="opacity-0 transition-opacity duration-150 group-focus-within:opacity-100 group-hover:opacity-100">
        <CopyButton value={entry.password} what="Password" />
      </span>
    </div>
  );
}

export function VaultList() {
  const nav = useNav();
  const sync = useSync();
  const [query, setQuery] = useState('');
  const q = query.trim().toLowerCase();
  const visible = entries.filter((e) => !sync.hidden.includes(e.id));
  const matches = (e: SampleEntry) =>
    `${e.title} ${e.origin} ${e.username}`.toLowerCase().includes(q);
  const hiddenMatches = q ? entries.filter((e) => sync.hidden.includes(e.id) && matches(e)) : [];
  const found = visible.filter((e) =>
    `${e.title} ${e.origin} ${e.username}`.toLowerCase().includes(q),
  );
  const match = q ? undefined : visible.find((e) => e.matchesTab);
  // Conflicts need a decision, so they come first.
  const urgent = (e: SampleEntry) => (sync.conflicts.includes(e.id) ? 0 : 1);
  const rest = found.filter((e) => e !== match).sort((x, y) => urgent(x) - urgent(y));
  return (
    <Screen
      className="pt-1"
      top={
        <>
          <TopBar
            actions={
              <>
                <IconButton label="Lock" onClick={() => nav.go('unlock')}>
                  <LockIcon />
                </IconButton>
                <IconButton label="Settings" onClick={() => nav.go('settings')}>
                  <SettingsIcon />
                </IconButton>
              </>
            }
          >
            <SyncStatus />
            <span className="flex-1" />
          </TopBar>
          <div className="flex gap-2 px-5 pb-3">
            <label className="flex h-11 flex-1 items-center gap-2.5 rounded-full bg-surface px-4 transition-shadow duration-150 focus-within:ring-2 focus-within:ring-accent">
              <SearchIcon className="size-[18px] text-faint" />
              <input
                aria-label="Search entries"
                placeholder="Search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="min-w-0 flex-1 bg-transparent text-[15px] outline-none placeholder:text-faint"
              />
              {query && (
                <button
                  type="button"
                  aria-label="Clear search"
                  onClick={() => setQuery('')}
                  className="-mr-1.5 grid size-6 place-content-center rounded-full bg-field text-subtle"
                >
                  <XIcon className="size-3.5" />
                </button>
              )}
            </label>
            <IconButton
              label="Add entry"
              variant="default"
              className="size-11"
              onClick={() => nav.go('entry')}
            >
              <PlusIcon className="size-5" />
            </IconButton>
          </div>
        </>
      }
    >
      {match && (
        <>
          <Caption>For {match.origin}</Caption>
          <Group>
            <div className="flex h-[68px] items-center pr-3 transition-colors duration-150 hover:bg-ink/[0.03]">
              <button
                type="button"
                onClick={() => nav.go('entry')}
                className="flex h-full min-w-0 flex-1 items-center gap-3 pl-3 text-left outline-none focus-visible:bg-ink/[0.05]"
              >
                <Monogram name={match.title} status={statusOf(sync, match.id)} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-medium">{match.title}</span>
                  <span className="block truncate text-[13px] text-subtle">{match.username}</span>
                </span>
              </button>
              <Button onClick={() => toast.success('Filled on github.com')}>Fill</Button>
            </div>
          </Group>
          <Caption className="pt-1">All entries</Caption>
        </>
      )}
      {rest.length > 0 && (
        <Group>
          {rest.map((e) => (
            <EntryRow key={e.id} entry={e} />
          ))}
        </Group>
      )}
      {rest.length === 0 && q && (
        <div className="px-1 pt-6">
          <p className="font-medium">Nothing matches "{query}"</p>
          <Caption className="px-0 pt-1">Check the spelling, or add it as a new entry.</Caption>
          <Button variant="secondary" className="mt-4" onClick={() => nav.go('entry')}>
            <PlusIcon />
            Add entry
          </Button>
        </div>
      )}
      {(q ? hiddenMatches.length > 0 : sync.hidden.length > 0) && (
        <Button
          variant="link"
          size="sm"
          className="self-start px-1"
          onClick={() => nav.go('hidden')}
        >
          <ArchiveIcon className="size-3.5" />
          {q
            ? `${hiddenMatches.length} hidden ${hiddenMatches.length === 1 ? 'entry matches' : 'entries match'}`
            : `Hidden entries (${sync.hidden.length})`}
        </Button>
      )}
    </Screen>
  );
}

const alphabets = {
  letters: 'abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ',
  digits: '23456789',
  symbols: '!#$%&*+-=?@',
};

// Prototype only. The real generator belongs in packages/core.
function generate(length: number, digits: boolean, symbols: boolean): string {
  const chars =
    alphabets.letters + (digits ? alphabets.digits : '') + (symbols ? alphabets.symbols : '');
  const random = crypto.getRandomValues(new Uint32Array(length));
  return Array.from(random, (n) => chars.charAt(n % chars.length)).join('');
}

function Generator({ onUse }: { onUse: (password: string) => void }) {
  const [length, setLength] = useState(20);
  const [digits, setDigits] = useState(true);
  const [symbols, setSymbols] = useState(true);
  const [value, setValue] = useState(() => generate(20, true, true));
  const [spin, setSpin] = useState(0);
  const remake = (l = length, d = digits, s = symbols) => {
    setValue(generate(l, d, s));
    setSpin((n) => n + 1);
  };
  return (
    <DialogContent>
      <DialogTitle>New password</DialogTitle>
      <DialogDescription className="sr-only">Choose length and character types.</DialogDescription>
      <div className="flex min-h-[72px] items-center gap-2 rounded-3xl bg-surface py-3 pr-2 pl-4">
        <span
          key={spin}
          className="flex-1 font-mono text-[15px] break-all animate-in fade-in duration-200"
        >
          {value}
        </span>
        <IconButton label="Make another" onClick={() => remake()}>
          <RefreshCwIcon
            className="transition-transform duration-300"
            style={{ transform: `rotate(${spin * 180}deg)` }}
          />
        </IconButton>
      </div>
      <Group>
        <div className="flex h-14 items-center gap-4 px-4">
          <span className="w-24 text-sm">
            Length <span className="font-semibold tabular-nums">{length}</span>
          </span>
          <Slider
            aria-label="Length"
            min={8}
            max={40}
            value={[length]}
            onValueChange={([l = 20]) => {
              setLength(l);
              remake(l);
            }}
          />
        </div>
        <label className="flex h-14 items-center justify-between px-4 text-sm">
          Digits
          <Switch
            checked={digits}
            onCheckedChange={(d) => {
              setDigits(d);
              remake(length, d);
            }}
          />
        </label>
        <label className="flex h-14 items-center justify-between px-4 text-sm">
          Symbols
          <Switch
            checked={symbols}
            onCheckedChange={(s) => {
              setSymbols(s);
              remake(length, digits, s);
            }}
          />
        </label>
      </Group>
      <DialogClose asChild>
        <Button size="lg" onClick={() => onUse(value)}>
          Use this password
        </Button>
      </DialogClose>
    </DialogContent>
  );
}

export function EntryView() {
  const nav = useNav();
  const sync = useSync();
  const entry = entries[0];
  const [password, setPassword] = useState(entry?.password ?? '');
  const [shown, setShown] = useState(false);
  const [dirty, setDirty] = useState(false);
  if (!entry) return null;

  const save = () => {
    sync.save(entry.id);
    nav.back();
  };
  const hide = () => {
    sync.hide(entry.id);
    toast.success(`${entry.title} hidden`, {
      action: { label: 'Undo', onClick: () => sync.unhide(entry.id) },
    });
    nav.back();
  };

  return (
    <Screen
      top={
        <TopBar
          back
          actions={
            <Dialog>
              <DialogTrigger asChild>
                <IconButton label="Hide entry">
                  <ArchiveIcon />
                </IconButton>
              </DialogTrigger>
              <DialogContent>
                <DialogTitle>Hide {entry.title}?</DialogTitle>
                <DialogDescription>
                  It leaves your list and is no longer filled. Nothing on a blockchain can be
                  deleted, so it stays in the log, encrypted, and you can unhide it later.
                </DialogDescription>
                <DialogClose asChild>
                  <Button size="lg" onClick={hide}>
                    Hide entry
                  </Button>
                </DialogClose>
                <DialogClose asChild>
                  <Button size="lg" variant="ghost" className="-mt-2.5">
                    Cancel
                  </Button>
                </DialogClose>
              </DialogContent>
            </Dialog>
          }
        />
      }
      footer={
        <Button size="lg" disabled={!dirty} onClick={save}>
          Save entry
        </Button>
      }
    >
      <div className="flex items-center gap-3 px-1 pb-2">
        <Monogram name={entry.title} className="size-12 rounded-2xl bg-ink text-lg text-white" />
        <div className="min-w-0">
          <h1 className="truncate text-[22px] leading-7 font-semibold tracking-tight">
            {entry.title}
          </h1>
          <p className="truncate text-[13px] text-subtle">{entry.origin}</p>
        </div>
      </div>
      <Group>
        <Row label="Username" action={<CopyButton value={entry.username} what="Username" />}>
          {entry.username}
        </Row>
        <Row
          label="Password"
          action={
            <>
              <IconButton
                label={shown ? 'Hide password' : 'Show password'}
                onClick={() => setShown((s) => !s)}
                className="-mr-3"
              >
                {shown ? <EyeOffIcon /> : <EyeIcon />}
              </IconButton>
              <CopyButton value={password} what="Password" />
            </>
          }
        >
          <span
            key={`${shown}${password}`}
            className="font-mono text-sm animate-in fade-in duration-200"
          >
            {shown ? password : mask()}
          </span>
        </Row>
      </Group>
      <Dialog>
        <DialogTrigger asChild>
          <Button variant="secondary" className="self-start">
            <RefreshCwIcon />
            Generate new password
          </Button>
        </DialogTrigger>
        <Generator
          onUse={(p) => {
            setPassword(p);
            setShown(true);
            setDirty(true);
          }}
        />
      </Dialog>
      <Field label="Notes">
        <Textarea
          rows={2}
          defaultValue="Recovery codes are in the safe."
          onChange={() => setDirty(true)}
        />
      </Field>
      <Caption>Last changed today at 14:02</Caption>
    </Screen>
  );
}

const versions = [
  { id: 'here', device: 'This device', saved: '14:02', password: 'Nine-otter-52-cobalt' },
  { id: 'there', device: 'Other device', saved: '14:03', password: 'Nine-otter-88-garnet' },
];

export function Conflict() {
  const nav = useNav();
  const sync = useSync();
  const [pick, setPick] = useState('here');
  const resolve = (message: string) => {
    sync.resolve('3');
    toast.success(message);
    nav.back();
  };
  return (
    <Screen
      top={<TopBar back title="Uni Basel" />}
      footer={
        <>
          <Button size="lg" onClick={() => resolve('Conflict resolved')}>
            Keep selected version
          </Button>
          <Button size="lg" variant="ghost" onClick={() => resolve('Kept both as two entries')}>
            Keep both as two entries
          </Button>
        </>
      }
    >
      <h1 className="px-1 text-[22px] leading-7 font-semibold tracking-tight">
        Two devices changed this password
      </h1>
      <Caption className="pb-1">
        Both saved before they could sync. Keep the one that works.
      </Caption>
      <div role="radiogroup" aria-label="Version to keep" className="flex flex-col gap-3">
        {versions.map((v) => {
          const selected = v.id === pick;
          return (
            <button
              key={v.id}
              type="button"
              role="radio"
              aria-checked={selected}
              onClick={() => setPick(v.id)}
              className={cn(
                'flex items-center gap-3 rounded-3xl bg-surface p-4 text-left outline-none transition-shadow duration-200 focus-visible:ring-2 focus-visible:ring-accent active:scale-[0.99]',
                selected && 'ring-2 ring-accent',
              )}
            >
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between">
                  <span className="font-medium">{v.device}</span>
                  <span className="text-xs text-subtle tabular-nums">Saved at {v.saved}</span>
                </span>
                <span className="mt-1 block truncate font-mono text-sm">{v.password}</span>
              </span>
              <span
                aria-hidden
                className={cn(
                  'grid size-[22px] shrink-0 place-content-center rounded-full ring-1 ring-ink/15 transition-colors duration-200',
                  selected && 'bg-accent ring-accent',
                )}
              >
                {selected && (
                  <span className="size-2 rounded-full bg-white animate-in zoom-in-50" />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </Screen>
  );
}

export function Settings() {
  const nav = useNav();
  const sync = useSync();
  const price = usePricing();
  const [autoLock, setAutoLock] = useState<'5' | '15' | '60'>('15');
  return (
    <Screen top={<TopBar back title="Settings" />}>
      <Caption>Lock after</Caption>
      <Segmented
        label="Lock after"
        value={autoLock}
        onChange={setAutoLock}
        options={[
          { value: '5', label: '5 min' },
          { value: '15', label: '15 min' },
          { value: '60', label: '1 hour' },
        ]}
      />

      <Caption className="pt-2">Sync</Caption>
      <Group>
        <Row
          label="Status"
          action={
            <span className="pr-2">
              <SyncIcon />
            </span>
          }
        >
          {syncMessage(sync)}
        </Row>
        <Row label="Changes saved to the chain">
          <span className="tabular-nums">{sync.saved}</span>
        </Row>
        <div className="flex flex-col gap-3 px-4 pt-3 pb-4">
          <div className="flex items-center gap-3">
            <div className="min-w-0 flex-1">
              <div className="text-[15px]">Compact vault</div>
              <p className="text-[13px] text-subtle">
                Saves the vault as one snapshot, so new devices load faster.
              </p>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => toast.success('Snapshot sent to the chain')}
            >
              Compact
            </Button>
          </div>
          <CostEstimate gas={estimateSnapshotGas(entries.length - sync.hidden.length)} />
        </div>
      </Group>

      <Caption className="pt-2">Network</Caption>
      <Group>
        <Row label="Network">Local network</Row>
        <Row
          label="Balance"
          action={
            <Button variant="secondary" size="sm" onClick={() => nav.go('addFunds')}>
              Add funds
            </Button>
          }
        >
          {price.status === 'ready' ? (
            <>
              <span className="tabular-nums">
                {formatChf(ethToChf(sync.balance, price.pricing))}
              </span>
              <span className="pl-2 text-[13px] text-subtle tabular-nums">
                {formatEth(sync.balance)}
              </span>
            </>
          ) : (
            <span className="tabular-nums">{formatEth(sync.balance)}</span>
          )}
        </Row>
        <Row label="Vault address" action={<CopyButton value={vaultAddress} what="Address" />}>
          <span className="font-mono text-sm">{shortAddress(vaultAddress)}</span>
        </Row>
        <Row label="Contract" action={<CopyButton value={contractAddress} what="Contract" />}>
          <span className="font-mono text-sm">{shortAddress(contractAddress)}</span>
        </Row>
      </Group>

      <Group>
        <button
          type="button"
          onClick={() => nav.go('hidden')}
          className="flex h-14 w-full items-center gap-3 px-4 text-left text-[15px] outline-none transition-colors duration-150 hover:bg-ink/[0.03] focus-visible:bg-ink/[0.05]"
        >
          <ArchiveIcon className="size-[18px] text-subtle" />
          <span className="flex-1">Hidden entries</span>
          <span className="text-subtle tabular-nums">{sync.hidden.length}</span>
        </button>
      </Group>

      <div className="flex flex-col gap-1.5 pt-2">
        <Button size="lg" variant="secondary" onClick={() => nav.go('unlock')}>
          <LockIcon />
          Lock now
        </Button>
        <Button size="lg" variant="ghost" onClick={() => toast.success('Encrypted export saved')}>
          Export encrypted vault
        </Button>
        <Button size="lg" variant="danger">
          Remove vault from this device
        </Button>
      </div>
    </Screen>
  );
}

export function HiddenEntries() {
  const sync = useSync();
  const hidden = entries.filter((e) => sync.hidden.includes(e.id));
  const [searching, setSearching] = useState(false);
  // Prototype: the real search replays the whole log from the deploy block.
  const searchLog = () => {
    setSearching(true);
    window.setTimeout(() => {
      setSearching(false);
      toast.success('No older hidden entries found');
    }, 1800);
  };
  const unhide = (entry: SampleEntry) => {
    sync.unhide(entry.id);
    toast.success(`${entry.title} is back in your list`);
  };
  return (
    <Screen top={<TopBar back title="Hidden entries" />}>
      {hidden.length > 0 ? (
        <Group>
          {hidden.map((e) => (
            <div key={e.id} className="flex h-[60px] items-center gap-3 pr-3 pl-3">
              <Monogram name={e.title} className="text-subtle" />
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-medium">{e.title}</div>
                <div className="truncate text-[13px] text-subtle">{e.username}</div>
              </div>
              <Button variant="secondary" size="sm" onClick={() => unhide(e)}>
                <ArchiveRestoreIcon className="size-3.5" />
                Unhide
              </Button>
            </div>
          ))}
        </Group>
      ) : (
        <div className="px-1 pt-4">
          <p className="font-medium">Nothing is hidden</p>
          <Caption className="px-0 pt-1">
            Hide an entry from its page to take it out of your list.
          </Caption>
        </div>
      )}
      <Caption className="pt-2">
        Compacting leaves hidden entries out to save gas. This device can read older ones back from
        the full log.
      </Caption>
      <Button variant="secondary" className="self-start" disabled={searching} onClick={searchLog}>
        {searching ? <Spinner /> : <SearchIcon />}
        {searching ? 'Reading the log' : 'Search the full log'}
      </Button>
    </Screen>
  );
}
