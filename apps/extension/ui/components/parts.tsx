import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { CheckIcon, ChevronLeftIcon, CopyIcon, EyeIcon, EyeOffIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/ui/components/ui/button';
import { Input } from '@/ui/components/ui/input';
import { Tooltip } from '@/ui/components/ui/tooltip';
import { cn } from '@/ui/lib/utils';
import { useNav } from '@/ui/lib/nav';
import type { EntryStatus } from '@/ui/lib/sync';

/** One popup screen: optional top bar, scrolling body, pinned footer. */
export function Screen({
  top,
  footer,
  children,
  className,
}: {
  top?: ReactNode;
  footer?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className="flex h-[580px] w-[360px] flex-col overflow-hidden bg-canvas text-ink">
      {top}
      <div
        className={cn(
          'flex flex-1 flex-col gap-3 overflow-y-auto px-5 pt-2 pb-4 [&>*]:shrink-0',
          className,
        )}
      >
        {children}
      </div>
      {footer && <div className="flex flex-col gap-1.5 px-5 pt-2 pb-5">{footer}</div>}
    </div>
  );
}

export function TopBar({
  title,
  back,
  actions,
  children,
}: {
  title?: string;
  back?: boolean;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  const nav = useNav();
  return (
    <header className="flex h-14 shrink-0 items-center gap-1 px-3">
      {back && (
        <IconButton label="Back" onClick={nav.back}>
          <ChevronLeftIcon className="size-5" />
        </IconButton>
      )}
      {children}
      {title && <h1 className="flex-1 truncate px-2 text-[15px] font-semibold">{title}</h1>}
      {actions}
    </header>
  );
}

export function IconButton({
  label,
  children,
  ...props
}: { label: string } & ComponentProps<typeof Button>) {
  return (
    <Tooltip label={label}>
      <Button variant="ghost" size="icon" aria-label={label} {...props}>
        {children}
      </Button>
    </Tooltip>
  );
}

/** A white block that holds rows or free content. */
export function Group({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'overflow-hidden rounded-3xl bg-surface [&>*+*]:relative [&>*+*]:before:absolute [&>*+*]:before:inset-x-4 [&>*+*]:before:top-0 [&>*+*]:before:h-px [&>*+*]:before:bg-line',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function Row({
  label,
  children,
  action,
}: {
  label: string;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-14 items-center gap-3 px-4 py-2">
      <div className="min-w-0 flex-1">
        <div className="text-xs text-subtle">{label}</div>
        <div className="truncate text-[15px]">{children}</div>
      </div>
      {action}
    </div>
  );
}

export function Caption({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cn('px-1 text-[13px] text-subtle', className)}>{children}</p>;
}

/** The logo, drawn as paths so it needs no font. Same shapes as assets/logo.svg. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 48 48" role="img" aria-label="ChainKeep" className={cn('size-12', className)}>
      <rect width="48" height="48" rx="14" className="fill-ink" />
      <g fill="none" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
        <path d="M23.2 22.32a7 7 0 1 0 0 9.36" />
        <path d="M30 14v20M36.5 20l-6.5 7.5 7 6.5" />
      </g>
    </svg>
  );
}

/**
 * Onboarding progress as a chain seen from the side: one oval link per step,
 * joined by short edge-on links. Reached steps are ink, the rest are faint.
 * The steps are a real sequence, so they are counted.
 */
export function Steps({ current, total = 4 }: { current: number; total?: number }) {
  const link = 30;
  const pitch = 38;
  const width = (total - 1) * pitch + link;
  const steps = Array.from({ length: total }, (_, i) => i);
  const reached = (i: number) => i < current;
  const oval = (i: number) => (
    <rect key={`o${i}`} x={i * pitch + 1.5} y={1.5} width={link - 3} height={13} rx={6.5} />
  );
  const joint = (i: number) => (
    <rect
      key={`j${i}`}
      x={i * pitch + link - 7}
      y={6}
      width={pitch - link + 14}
      height={4}
      rx={2}
    />
  );
  const joints = steps.slice(0, -1);
  return (
    <div
      role="progressbar"
      aria-label={`Step ${current} of ${total}`}
      aria-valuemin={1}
      aria-valuemax={total}
      aria-valuenow={current}
      className="flex flex-1 justify-center"
    >
      <svg width={width} height={16} viewBox={`0 0 ${width} 16`} aria-hidden>
        {/* Faint links first, so ink links draw over them where they meet. */}
        <g className="text-[#d3d6db]">
          <g fill="none" stroke="currentColor" strokeWidth={3}>
            {steps.filter((i) => !reached(i)).map(oval)}
          </g>
          <g fill="currentColor">{joints.filter((i) => !reached(i + 1)).map(joint)}</g>
        </g>
        <g className="text-ink">
          <g fill="none" stroke="currentColor" strokeWidth={3}>
            {steps.filter(reached).map(oval)}
          </g>
          <g fill="currentColor">{joints.filter((i) => reached(i + 1)).map(joint)}</g>
        </g>
      </svg>
    </div>
  );
}

/** Letter tile for an entry. No favicons: fetching them would leak the site list. */
export function Monogram({
  name,
  status,
  className,
}: {
  name: string;
  /** Saving: a border segment travels around the tile. Conflict: a red dot. */
  status?: EntryStatus;
  className?: string;
}) {
  return (
    <span aria-hidden className="relative shrink-0">
      <span
        className={cn(
          'grid size-10 place-content-center rounded-[14px] bg-canvas text-[15px] font-semibold',
          className,
        )}
      >
        {name.charAt(0).toUpperCase()}
      </span>
      {status === 'saving' && (
        <svg
          viewBox="0 0 46 46"
          fill="none"
          strokeWidth="2.5"
          className="absolute -inset-[3px] size-[46px] animate-in fade-in duration-300"
        >
          <rect x="1.25" y="1.25" width="43.5" height="43.5" rx="16.5" className="stroke-ink/10" />
          <rect
            x="1.25"
            y="1.25"
            width="43.5"
            height="43.5"
            rx="16.5"
            pathLength={100}
            strokeDasharray="26 74"
            strokeLinecap="round"
            className="animate-border-run stroke-ink"
          />
        </svg>
      )}
      {status === 'conflict' && (
        <span className="absolute -top-1 -right-1 size-3.5 rounded-full bg-conflict ring-[3px] ring-surface animate-in zoom-in-50 duration-200" />
      )}
    </span>
  );
}

export function Spinner({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      strokeWidth="2"
      className={cn('size-3.5 animate-spin', className)}
    >
      <circle cx="8" cy="8" r="6" className="stroke-ink/15" />
      <path d="M8 2a6 6 0 0 1 6 6" strokeLinecap="round" className="stroke-ink" />
    </svg>
  );
}

/** Copies, then confirms twice: the icon turns into a check and a toast names what was copied. */
export function CopyButton({
  value,
  what,
  className,
}: {
  value: string;
  what: string;
  className?: string;
}) {
  const [done, setDone] = useState(false);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = () => {
    void navigator.clipboard?.writeText(value).catch(() => {});
    toast.success(`${what} copied`);
    setDone(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setDone(false), 1400);
  };

  return (
    <IconButton label={`Copy ${what.toLowerCase()}`} onClick={copy} className={className}>
      {done ? (
        <CheckIcon key="done" className="text-accent animate-in zoom-in-50 duration-200" />
      ) : (
        <CopyIcon key="copy" className="animate-in zoom-in-75 duration-150" />
      )}
    </IconButton>
  );
}

/** Text field for a secret, with a show and hide toggle inside it. */
export function SecretInput({ className, ...props }: ComponentProps<typeof Input>) {
  const [shown, setShown] = useState(false);
  return (
    <div className="relative">
      <Input
        type={shown ? 'text' : 'password'}
        autoComplete="off"
        spellCheck={false}
        className={cn('pr-12 font-mono placeholder:font-sans', className)}
        {...props}
      />
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={shown ? 'Hide' : 'Show'}
        aria-pressed={shown}
        onClick={() => setShown((s) => !s)}
        className="absolute top-2 right-2 text-subtle"
      >
        {shown ? <EyeOffIcon /> : <EyeIcon />}
      </Button>
    </div>
  );
}

export function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="px-1 text-[13px] text-subtle">{label}</span>
      {children}
    </label>
  );
}

/** A pill control with a thumb that slides to the chosen option. */
export function Segmented<T extends string>({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: { value: T; label: string }[];
}) {
  const index = Math.max(
    0,
    options.findIndex((o) => o.value === value),
  );
  return (
    <div
      role="radiogroup"
      aria-label={label}
      className="relative grid h-10 rounded-full bg-field p-1"
      style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}
    >
      <span
        aria-hidden
        className="absolute inset-y-1 left-1 rounded-full bg-surface shadow-[0_1px_3px_rgb(20_22_26/0.14)] transition-transform duration-200 ease-out"
        style={{
          width: `calc((100% - 8px) / ${options.length})`,
          transform: `translateX(${index * 100}%)`,
        }}
      />
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={o.value === value}
          onClick={() => onChange(o.value)}
          className={cn(
            'relative z-10 rounded-full text-[13px] font-medium outline-none transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-accent',
            o.value === value ? 'text-ink' : 'text-subtle hover:text-ink',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
