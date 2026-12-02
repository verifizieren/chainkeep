import './ChainStrip.css';

export type WriteState = 'confirmed' | 'pending' | 'conflict';

export interface ChainStripProps {
  /** Most recent writes, oldest first. */
  writes: WriteState[];
  /** Seq of the newest confirmed write. */
  head: number;
}

function summary(writes: WriteState[], head: number): string {
  const pending = writes.filter((w) => w === 'pending').length;
  const conflicts = writes.filter((w) => w === 'conflict').length;
  const parts = [`Synced to #${head}`];
  if (pending) parts.push(`${pending} pending`);
  if (conflicts) parts.push(`${conflicts} ${conflicts === 1 ? 'conflict' : 'conflicts'}`);
  return parts.join(', ');
}

/** The vault log at a glance: one link per recent write. */
export function ChainStrip({ writes, head }: ChainStripProps) {
  const text = summary(writes, head);
  return (
    <div class="chain" role="status" aria-label={text}>
      <ol class="chain__links" aria-hidden="true">
        {writes.map((state, i) => (
          <li key={i} class={`chain__link chain__link--${state}`} />
        ))}
      </ol>
      <span class="chain__text">{text}</span>
    </div>
  );
}
