import { Header, Screen } from '../components/Screen';
import { ChainStrip } from '../components/ChainStrip';
import { Icon } from '../components/Icon';
import { contractAddress, entries, vaultAddress, writes } from '../fixtures';
import './screens.css';

export function Unlock() {
  return (
    <Screen
      footer={
        <>
          <button type="button" class="btn btn--primary">
            Unlock
          </button>
          <button type="button" class="btn btn--quiet">
            Forgot it? Restore from recovery phrase
          </button>
        </>
      }
    >
      <div class="unlock">
        <p class="welcome__mark" aria-hidden="true">
          <span class="welcome__link" />
          <span class="welcome__link" />
          <span class="welcome__link welcome__link--open" />
        </p>
        <h1 class="display">ChainKeep</h1>
        <p class="lead">Locked after 15 minutes without use.</p>
        <label class="field">
          <span class="field__label">Master password</span>
          <input class="input exact" type="password" autofocus />
        </label>
      </div>
    </Screen>
  );
}

export function VaultList() {
  return (
    <Screen
      header={
        <>
          <Header
            title="ChainKeep"
            actions={
              <button type="button" class="btn btn--icon" aria-label="Settings">
                <Icon name="settings" />
              </button>
            }
          />
          <div class="vault__strip">
            <ChainStrip writes={writes} head={41} />
          </div>
          <div class="vault__tools">
            <label class="search">
              <Icon name="search" />
              <input class="search__input" placeholder="Search" aria-label="Search entries" />
            </label>
            <button type="button" class="btn btn--icon btn--add" aria-label="Add entry">
              <Icon name="plus" />
            </button>
          </div>
        </>
      }
    >
      <ul class="entries">
        {entries.map((e) => (
          <li key={e.id} class={`entry${e.matchesTab ? ' entry--match' : ''}`}>
            <button type="button" class="entry__open">
              <span class="entry__title">
                {e.title}
                {e.state === 'pending' && <span class="tag tag--pending">Not sent yet</span>}
                {e.state === 'conflict' && <span class="tag tag--conflict">2 versions</span>}
              </span>
              <span class="entry__meta">
                {e.username}, {e.origin}
              </span>
            </button>
            {e.matchesTab && (
              <button type="button" class="btn btn--secondary entry__fill">
                Fill
              </button>
            )}
          </li>
        ))}
      </ul>
    </Screen>
  );
}

export function EntryView() {
  return (
    <Screen
      header={<Header title="GitHub" back />}
      footer={
        <div class="entry-actions">
          <button type="button" class="btn btn--primary">
            Save entry
          </button>
          <button type="button" class="btn btn--danger">
            Delete
          </button>
        </div>
      }
    >
      <dl class="rows">
        <div class="row">
          <dt>Website</dt>
          <dd>https://github.com</dd>
        </div>
        <div class="row">
          <dt>Username</dt>
          <dd>alex-dev</dd>
          <span class="row__actions">
            <button type="button" class="btn btn--small">
              Copy
            </button>
          </span>
        </div>
        <div class="row row--password">
          <dt>Password</dt>
          <dd class="exact">{'\u2022'.repeat(12)}</dd>
          <span class="row__actions">
            <button type="button" class="btn btn--small">
              Show
            </button>
            <button type="button" class="btn btn--small">
              Copy
            </button>
          </span>
        </div>
      </dl>
      <button type="button" class="btn btn--quiet generate">
        Generate a new password
      </button>
      <label class="field notes">
        <span class="field__label">Notes</span>
        <textarea class="input" rows={3}>
          Recovery codes are in the safe.
        </textarea>
      </label>
      <p class="small">Last changed in write #38</p>
    </Screen>
  );
}

export function Conflict() {
  const versions = [
    { who: 'This device', seq: 40, user: 'alex.muster', pass: 'ends in 7Kq' },
    { who: 'Other device', seq: 41, user: 'alex.muster', pass: 'ends in w2P' },
  ];
  return (
    <Screen
      header={<Header title="Uni Basel" back />}
      footer={
        <button type="button" class="btn btn--secondary">
          Keep both
        </button>
      }
    >
      <p class="notice notice--conflict">
        Both devices changed the password at the same time. Pick the one that works, or keep both as
        separate entries.
      </p>
      <div class="versions">
        {versions.map((v) => (
          <section key={v.seq} class="version">
            <h2 class="version__who">{v.who}</h2>
            <p class="small">Write #{v.seq}</p>
            <dl class="version__fields">
              <dt>Username</dt>
              <dd>{v.user}</dd>
              <dt>Password</dt>
              <dd class="exact">{v.pass}</dd>
            </dl>
            <button type="button" class="btn btn--secondary version__keep">
              Keep this one
            </button>
          </section>
        ))}
      </div>
    </Screen>
  );
}

export function Settings() {
  return (
    <Screen header={<Header title="Settings" back />}>
      <dl class="rows">
        <div class="row">
          <dt>Auto-lock</dt>
          <dd>
            <label class="autolock">
              <input class="input autolock__input" type="number" value={15} min={1} />
              minutes
            </label>
          </dd>
        </div>
        <div class="row">
          <dt>Network</dt>
          <dd>Local (anvil)</dd>
        </div>
        <div class="row">
          <dt>Contract</dt>
          <dd class="exact">{contractAddress}</dd>
        </div>
        <div class="row">
          <dt>Vault address</dt>
          <dd class="exact">{vaultAddress}</dd>
          <span class="row__actions">
            <button type="button" class="btn btn--small">
              Copy
            </button>
          </span>
        </div>
        <div class="row">
          <dt>Balance</dt>
          <dd>9.98 ETH</dd>
        </div>
      </dl>

      <section class="compact">
        <h2 class="compact__title">Log</h2>
        <ChainStrip writes={writes} head={41} />
        <p class="small compact__text">
          Compacting saves the whole vault as one snapshot, so new devices load faster. Costs about
          513,000 gas.
        </p>
        <button type="button" class="btn btn--secondary">
          Compact vault
        </button>
      </section>

      <div class="settings__end">
        <button type="button" class="btn btn--secondary">
          Lock now
        </button>
        <button type="button" class="btn btn--quiet">
          Export vault
        </button>
        <button type="button" class="btn btn--quiet btn--danger">
          Remove vault from this device
        </button>
      </div>
    </Screen>
  );
}
