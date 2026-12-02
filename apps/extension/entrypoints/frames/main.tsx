// Design review page: a clickable prototype, then every screen at popup size.
import { createRoot } from 'react-dom/client';
import '@/ui/app.css';
import { App, screens } from '@/ui/App';
import type { ScreenName } from '@/ui/lib/nav';

const groups: { name: string; frames: [string, ScreenName][] }[] = [
  {
    name: 'Onboarding',
    frames: [
      ['Welcome', 'welcome'],
      ['Show words', 'showWords'],
      ['Confirm words', 'confirmWords'],
      ['Restore', 'restore'],
      ['Master password', 'masterPassword'],
      ['Fund address', 'fund'],
    ],
  },
  {
    name: 'Daily use',
    frames: [
      ['Unlock', 'unlock'],
      ['Vault list', 'vault'],
      ['Entry', 'entry'],
      ['Conflict', 'conflict'],
      ['Settings', 'settings'],
      ['Add funds', 'addFunds'],
      ['Hidden entries', 'hidden'],
    ],
  },
];

const frame = 'overflow-hidden rounded-[28px] shadow-[0_12px_40px_rgb(20_22_26/0.12)]';

function Frames() {
  const only = new URLSearchParams(location.search).get('only');
  return (
    <main className="flex min-h-screen flex-col gap-10 bg-[#dcdee2] p-10">
      {!only && (
        <section>
          <h2 className="mb-4 text-[22px] font-semibold tracking-tight">
            Prototype, click through
          </h2>
          <div className={`w-fit ${frame}`}>
            <App />
          </div>
        </section>
      )}
      {groups.map((g) => (
        <section key={g.name}>
          <h2 className="mb-4 text-[22px] font-semibold tracking-tight">{g.name}</h2>
          <div className="flex flex-wrap gap-8">
            {g.frames.map(([label, name]) => {
              const Frame = screens[name];
              return (
                <figure key={name}>
                  <figcaption className="mb-2 text-[13px] text-subtle">{label}</figcaption>
                  <div className={frame}>
                    <Frame />
                  </div>
                </figure>
              );
            })}
          </div>
        </section>
      ))}
    </main>
  );
}

const root = document.getElementById('app');
if (root) createRoot(root).render(<Frames />);
