import { Screen, Step } from '../components/Screen';
import { WordGrid } from '../components/WordGrid';
import { Icon } from '../components/Icon';
import { testWords, vaultAddress } from '../fixtures';
import './screens.css';

export function Welcome() {
  return (
    <Screen
      footer={
        <>
          <button type="button" class="btn btn--primary">
            Create new vault
          </button>
          <button type="button" class="btn btn--quiet">
            Restore from recovery phrase
          </button>
        </>
      }
    >
      <div class="welcome">
        <p class="welcome__mark" aria-hidden="true">
          <span class="welcome__link" />
          <span class="welcome__link" />
          <span class="welcome__link welcome__link--open" />
        </p>
        <h1 class="display">ChainKeep</h1>
        <p class="lead">
          Your passwords, kept as an encrypted log on a blockchain. No company holds your vault.
        </p>
      </div>
      <fieldset class="choice">
        <legend class="field__label welcome__legend">Network</legend>
        <label class="choice__option">
          <input type="radio" name="network" checked />
          <strong>Local</strong>
          <span class="small">anvil, for development</span>
        </label>
        <label class="choice__option">
          <input type="radio" name="network" />
          <strong>Sepolia</strong>
          <span class="small">public test network</span>
        </label>
      </fieldset>
    </Screen>
  );
}

export function ShowWords() {
  return (
    <Screen
      footer={
        <>
          <label class="check">
            <input type="checkbox" />I wrote down all 24 words in order
          </label>
          <button type="button" class="btn btn--primary" disabled>
            Continue
          </button>
        </>
      }
    >
      <Step n={2} />
      <h1 class="title">Write down your recovery phrase</h1>
      <p class="lead">
        These words are the only way to get your vault back. Anyone who has them can read every
        password.
      </p>
      <WordGrid words={testWords} />
    </Screen>
  );
}

export function ConfirmWords() {
  const asks = [4, 11, 19];
  return (
    <Screen
      footer={
        <button type="button" class="btn btn--primary">
          Continue
        </button>
      }
    >
      <Step n={3} />
      <h1 class="title">Check your recovery phrase</h1>
      <p class="lead">Enter these three words from the list you wrote down.</p>
      {asks.map((n) => (
        <label key={n} class="field confirm">
          <span class="confirm__n">Word {n}</span>
          <input class="input exact" autocomplete="off" spellcheck={false} />
        </label>
      ))}
    </Screen>
  );
}

export function Restore() {
  const filled = ['abandon', 'abandon', 'abandon', 'abandon', 'aban'];
  return (
    <Screen
      footer={
        <>
          <p class="small restore__status">5 of 24 words</p>
          <button type="button" class="btn btn--primary" disabled>
            Restore vault
          </button>
        </>
      }
    >
      <h1 class="title">Restore from recovery phrase</h1>
      <p class="lead">Enter your 24 words in order. You can paste the whole phrase into word 1.</p>
      <ol class="restore">
        {Array.from({ length: 24 }, (_, i) => (
          <li key={i} class="restore__item">
            <span class="words__n">{i + 1}</span>
            <input
              class="input input--word exact"
              value={filled[i] ?? ''}
              autocomplete="off"
              spellcheck={false}
              aria-label={`Word ${i + 1}`}
            />
          </li>
        ))}
      </ol>
    </Screen>
  );
}

export function MasterPassword() {
  return (
    <Screen
      footer={
        <button type="button" class="btn btn--primary">
          Continue
        </button>
      }
    >
      <Step n={5} />
      <h1 class="title">Set a master password</h1>
      <p class="lead">
        It unlocks ChainKeep on this device only. Your recovery phrase still works if you forget it.
      </p>
      <label class="field">
        <span class="field__label">Master password, at least 10 characters</span>
        <span class="field__row">
          <input class="input exact" type="password" value="correct horse" />
          <button type="button" class="btn btn--small">
            Show
          </button>
        </span>
      </label>
      <label class="field">
        <span class="field__label">Repeat master password</span>
        <input class="input exact" type="password" />
      </label>
      <div class="strength" aria-label="Strength: fair">
        <span class="strength__bar strength__bar--on" />
        <span class="strength__bar strength__bar--on" />
        <span class="strength__bar" />
        <span class="strength__bar" />
        <span class="small">Fair. Add a few more words.</span>
      </div>
    </Screen>
  );
}

export function FundAddress() {
  return (
    <Screen
      footer={
        <button type="button" class="btn btn--primary" disabled>
          Open vault
        </button>
      }
    >
      <Step n={6} />
      <h1 class="title">Add test ETH to this vault</h1>
      <p class="lead">
        Every change is a transaction, and transactions need a little ETH. On a test network it is
        free.
      </p>
      <div class="address">
        <span class="field__label">Vault address</span>
        <span class="address__value exact">{vaultAddress}</span>
        <button type="button" class="btn btn--small address__copy">
          <Icon name="copy" />
          Copy
        </button>
      </div>
      <dl class="rows">
        <div class="row">
          <dt>Balance</dt>
          <dd>0 ETH</dd>
          <span class="row__actions">
            <button type="button" class="btn btn--secondary">
              Fund (dev)
            </button>
          </span>
        </div>
      </dl>
      <p class="small fund__hint">
        On Sepolia, get ETH from a faucet. Don't send it from your personal wallet, or the two
        accounts become linked in public.
      </p>
    </Screen>
  );
}
