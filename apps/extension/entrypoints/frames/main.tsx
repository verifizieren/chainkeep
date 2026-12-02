// Design review page: every popup screen at popup size, in flow order.
import { render } from 'preact';
import type { FunctionComponent } from 'preact';
import '../../ui/styles/app.css';
import './frames.css';
import {
  ConfirmWords,
  FundAddress,
  MasterPassword,
  Restore,
  ShowWords,
  Welcome,
} from '../../ui/screens/onboarding';
import { Conflict, EntryView, Settings, Unlock, VaultList } from '../../ui/screens/vault';

const groups: { name: string; frames: [string, FunctionComponent][] }[] = [
  {
    name: 'Onboarding',
    frames: [
      ['1 Welcome', Welcome],
      ['2 Show words', ShowWords],
      ['3 Confirm words', ConfirmWords],
      ['4 Restore', Restore],
      ['5 Master password', MasterPassword],
      ['6 Fund address', FundAddress],
    ],
  },
  {
    name: 'Daily use',
    frames: [
      ['7 Unlock', Unlock],
      ['8 Vault list', VaultList],
      ['9 Entry', EntryView],
      ['10 Conflict', Conflict],
      ['11 Settings', Settings],
    ],
  },
];

function Frames() {
  return (
    <main class="frames">
      {groups.map((g) => (
        <section key={g.name} class="frames__group">
          <h2 class="frames__group-name">{g.name}</h2>
          <div class="frames__row">
            {g.frames.map(([label, Frame]) => (
              <figure key={label} class="frames__frame">
                <figcaption class="frames__label">{label}</figcaption>
                <Frame />
              </figure>
            ))}
          </div>
        </section>
      ))}
    </main>
  );
}

const root = document.getElementById('app');
if (root) render(<Frames />, root);
