import { useState } from 'react';
import { CheckIcon, EyeIcon, KeyRoundIcon, LinkIcon, ShieldCheckIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/ui/components/ui/button';
import { Checkbox } from '@/ui/components/ui/checkbox';
import { Input } from '@/ui/components/ui/input';
import { Textarea } from '@/ui/components/ui/textarea';
import {
  Caption,
  CopyButton,
  Field,
  Group,
  Mark,
  Row,
  Screen,
  SecretInput,
  Segmented,
  Steps,
  TopBar,
} from '@/ui/components/parts';
import { testWords, vaultAddress } from '@/ui/fixtures';
import { shortAddress } from '@/ui/lib/format';
import { useNav } from '@/ui/lib/nav';
import { cn } from '@/ui/lib/utils';

function Title({ children }: { children: string }) {
  return <h1 className="px-1 text-[22px] leading-7 font-semibold tracking-tight">{children}</h1>;
}

const facts = [
  { icon: ShieldCheckIcon, text: 'Encrypted before it leaves this device' },
  { icon: LinkIcon, text: 'Kept as a log on a blockchain, with no server' },
  { icon: KeyRoundIcon, text: 'Restored anywhere with 24 words' },
];

export function Welcome() {
  const nav = useNav();
  const [network, setNetwork] = useState<'local' | 'sepolia'>('local');
  return (
    <Screen
      className="pt-10"
      footer={
        <>
          <Button size="lg" onClick={() => nav.go('showWords')}>
            Create new vault
          </Button>
          <Button size="lg" variant="ghost" onClick={() => nav.go('restore')}>
            Restore from recovery phrase
          </Button>
        </>
      }
    >
      <div className="px-1 pb-3">
        <Mark />
        <h1 className="mt-5 text-[30px] leading-9 font-semibold tracking-tight">ChainKeep</h1>
        <p className="mt-1 text-subtle">A password vault that no company holds for you.</p>
      </div>
      <Group>
        {facts.map(({ icon: Icon, text }) => (
          <div key={text} className="flex h-14 items-center gap-3 px-4 text-sm">
            <Icon className="size-[18px] shrink-0 text-subtle" />
            {text}
          </div>
        ))}
      </Group>
      <div className="mt-auto flex flex-col gap-1.5">
        <Segmented
          label="Network"
          value={network}
          onChange={setNetwork}
          options={[
            { value: 'local', label: 'Local network' },
            { value: 'sepolia', label: 'Sepolia testnet' },
          ]}
        />
      </div>
    </Screen>
  );
}

export function ShowWords() {
  const nav = useNav();
  const [shown, setShown] = useState(false);
  const [written, setWritten] = useState(false);
  return (
    <Screen
      top={
        <TopBar back>
          <Steps current={1} total={4} />
          <span className="w-9" />
        </TopBar>
      }
      footer={
        <>
          <label className="flex h-10 items-center gap-3 px-1 text-sm">
            <Checkbox checked={written} onCheckedChange={(v) => setWritten(v === true)} />I wrote
            down all 24 words in order
          </label>
          <Button size="lg" disabled={!written} onClick={() => nav.go('confirmWords')}>
            Continue
          </Button>
        </>
      }
    >
      <Title>Write down your recovery phrase</Title>
      <Caption>The only way back into your vault. Anyone who has it can read everything.</Caption>
      <div className="relative overflow-hidden rounded-3xl bg-surface">
        <ol
          className={cn(
            'grid grid-flow-col grid-cols-2 grid-rows-[repeat(12,auto)] gap-x-4 px-4 py-3 transition-[filter,opacity] duration-300',
            !shown && 'opacity-60 blur-[6px] select-none',
          )}
        >
          {testWords.map((word, i) => (
            <li key={i} className="flex h-[21px] items-baseline gap-2.5 text-[13px]">
              <span className="w-4 text-right text-xs text-faint tabular-nums">{i + 1}</span>
              <span className="font-mono">{word}</span>
            </li>
          ))}
        </ol>
        {!shown && (
          <div className="absolute inset-0 grid place-content-center">
            <Button variant="secondary" onClick={() => setShown(true)}>
              <EyeIcon />
              Show words
            </Button>
          </div>
        )}
      </div>
    </Screen>
  );
}

export function ConfirmWords() {
  const nav = useNav();
  const asks = [4, 11, 19];
  const [values, setValues] = useState<Record<number, string>>({});
  const ok = (n: number) => values[n]?.trim().toLowerCase() === testWords[n - 1];
  return (
    <Screen
      top={
        <TopBar back>
          <Steps current={2} total={4} />
          <span className="w-9" />
        </TopBar>
      }
      footer={
        <Button size="lg" disabled={!asks.every(ok)} onClick={() => nav.go('masterPassword')}>
          Continue
        </Button>
      }
    >
      <Title>Check your recovery phrase</Title>
      <Caption className="pb-1">Enter these three words from what you wrote down.</Caption>
      {asks.map((n) => (
        <div key={n} className="relative">
          <span className="absolute inset-y-0 left-4 flex items-center text-[13px] text-faint tabular-nums">
            {n}
          </span>
          <Input
            aria-label={`Word ${n}`}
            autoComplete="off"
            spellCheck={false}
            className="pr-11 pl-11 font-mono"
            value={values[n] ?? ''}
            onChange={(e) => setValues((v) => ({ ...v, [n]: e.target.value }))}
          />
          {ok(n) && (
            <CheckIcon
              className="absolute top-3.5 right-4 size-5 text-accent animate-in zoom-in-50 duration-200"
              strokeWidth={2.5}
            />
          )}
        </div>
      ))}
    </Screen>
  );
}

export function Restore() {
  const nav = useNav();
  const [text, setText] = useState('abandon abandon abandon abandon aban');
  const words = text.trim().split(/\s+/).filter(Boolean);
  return (
    <Screen
      top={<TopBar back title="Restore vault" />}
      footer={
        <Button size="lg" disabled={words.length !== 24} onClick={() => nav.go('masterPassword')}>
          {words.length === 24 ? 'Restore vault' : `${words.length} of 24 words`}
        </Button>
      }
    >
      <Title>Enter your recovery phrase</Title>
      <Caption>Type or paste all 24 words, separated by spaces.</Caption>
      <Textarea
        aria-label="Recovery phrase"
        rows={4}
        autoComplete="off"
        spellCheck={false}
        className="font-mono text-sm"
        value={text}
        onChange={(e) => setText(e.target.value)}
      />
      <ol className="flex flex-wrap gap-1.5">
        {words.map((word, i) => (
          <li
            key={i}
            className="flex h-7 items-center gap-1.5 rounded-full bg-surface pr-3 pl-2.5 text-xs animate-in zoom-in-90 duration-150"
          >
            <span className="text-faint tabular-nums">{i + 1}</span>
            <span className="font-mono">{word}</span>
          </li>
        ))}
      </ol>
    </Screen>
  );
}

const strengthLabels = ['Too short', 'Weak', 'Fair', 'Good', 'Strong'];

export function MasterPassword() {
  const nav = useNav();
  const [password, setPassword] = useState('correct horse');
  const [repeat, setRepeat] = useState('');
  const score = password.length < 10 ? 0 : Math.min(4, Math.floor((password.length - 6) / 4));
  const matches = repeat.length > 0 && repeat === password;
  return (
    <Screen
      top={
        <TopBar back>
          <Steps current={3} total={4} />
          <span className="w-9" />
        </TopBar>
      }
      footer={
        <Button size="lg" disabled={score === 0 || !matches} onClick={() => nav.go('fund')}>
          Continue
        </Button>
      }
    >
      <Title>Set a master password</Title>
      <Caption className="pb-1">
        It unlocks ChainKeep on this device. Your recovery phrase still works if you forget it.
      </Caption>
      <Field label="Master password">
        <SecretInput value={password} onChange={(e) => setPassword(e.target.value)} />
      </Field>
      <div className="flex items-center gap-3 px-1">
        <div aria-hidden className="flex flex-1 gap-1">
          {[1, 2, 3, 4].map((n) => (
            <span
              key={n}
              className={cn(
                'h-1.5 flex-1 rounded-full transition-colors duration-300',
                n <= score ? 'bg-ink' : 'bg-field',
              )}
            />
          ))}
        </div>
        <span className="w-16 text-right text-xs text-subtle">{strengthLabels[score]}</span>
      </div>
      <Field label="Repeat it">
        <SecretInput value={repeat} onChange={(e) => setRepeat(e.target.value)} />
      </Field>
    </Screen>
  );
}

export function FundAddress() {
  const nav = useNav();
  const [balance, setBalance] = useState(0);
  const fund = () => {
    setBalance(10);
    toast.success('10 test ETH added');
  };
  return (
    <Screen
      top={
        <TopBar back>
          <Steps current={4} total={4} />
          <span className="w-9" />
        </TopBar>
      }
      footer={
        <Button size="lg" disabled={balance === 0} onClick={() => nav.go('vault')}>
          Open vault
        </Button>
      }
    >
      <Title>Add test ETH to your vault</Title>
      <Caption className="pb-1">
        Saving a change is a transaction, and a transaction costs a little ETH. On a test network it
        is free.
      </Caption>
      <Group>
        <div className="flex items-end justify-between gap-3 px-4 pt-4 pb-3">
          <div>
            <div className="text-xs text-subtle">Balance</div>
            <div className="text-[30px] leading-9 font-semibold tracking-tight tabular-nums">
              <span
                key={balance}
                className="inline-block animate-in fade-in slide-in-from-bottom-2"
              >
                {balance}
              </span>{' '}
              <span className="text-faint">ETH</span>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={fund}>
            Add 10 test ETH
          </Button>
        </div>
        <Row label="Vault address" action={<CopyButton value={vaultAddress} what="Address" />}>
          <span className="font-mono text-sm">{shortAddress(vaultAddress)}</span>
        </Row>
      </Group>
      <Caption>
        On Sepolia, use a faucet. Sending from your own wallet links the two accounts in public.
      </Caption>
    </Screen>
  );
}
