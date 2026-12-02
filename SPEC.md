# ChainKeep — implementation spec

Version 1 · 1 December 2026 · source of truth for building the prototype.
Design background: the project plan doc (ChainKeep: a personal password wallet on chain).

## 1. Goal and scope

ChainKeep is a browser extension password wallet for **one person and a few dozen passwords**. Every change is encrypted in the extension and appended to a smart contract as an event. Any device with the 24-word recovery phrase rebuilds the vault by replaying the log. There are no servers.

In scope: create/restore vault, add/edit/delete entries, sync across devices, conflict handling, on-demand snapshot ("Compact vault"), click-to-fill on exact origin, Sepolia demo, gas and replay-time measurements, a hook for Merkle-root anchoring.

Out of scope: scale, sharing between users, mainnet, mobile, password import from other managers (nice to have), hiding write timing.

Deliverables (January): code, demo on Sepolia, report.

## 2. Stack

| Area            | Choice                                                                                         |
| --------------- | ---------------------------------------------------------------------------------------------- |
| Contract        | Solidity ^0.8.24, Foundry (forge, anvil, cast)                                                 |
| Extension       | TypeScript, Vite via **WXT** (web-ext opens the browser in dev), Manifest V3, Chrome + Firefox |
| UI              | Preact or React (pick one in M5, keep it small), plain CSS                                     |
| Chain client    | **viem** (`mnemonicToAccount` with custom path, `getLogs`, `simulateContract`)                 |
| Recovery phrase | `@scure/bip39` (English wordlist)                                                              |
| Crypto          | WebCrypto: HKDF-SHA256, AES-256-GCM, PBKDF2-SHA256                                             |
| Encoding        | CBOR via `cborg`                                                                               |
| Tests           | forge test, vitest (Node 22.18+: WebCrypto, runs scripts/*.ts directly), anvil for integration |
| Package manager | pnpm workspaces                                                                                |

## 3. Repository layout

Repo: `github.com/verifizieren/decentralized-passwortmanager` (currently only a README). The product name in code, packages and UI is **ChainKeep** (`@chainkeep/core`, `@chainkeep/extension`); the repo name stays as is.

```
decentralized-passwortmanager/
├─ README.md                 # replace stub: what ChainKeep is, quick start
├─ SPEC.md
├─ .gitignore                # node_modules, .output, contracts/out, contracts/cache, .env
├─ package.json              # pnpm workspace root, scripts: build, test, lint
├─ pnpm-workspace.yaml
├─ contracts/                # Foundry project
│  ├─ src/ChainKeep.sol
│  ├─ test/ChainKeep.t.sol
│  ├─ script/Deploy.s.sol
│  └─ foundry.toml
├─ packages/core/            # pure TS, no extension APIs; runs in Node and browser
│  ├─ src/
│  │  ├─ abi.ts              # generated from contracts/out (scripts/gen-abi.ts)
│  │  ├─ config.ts           # network configs (anvil, sepolia)
│  │  ├─ keys.ts             # mnemonic → account + vault key
│  │  ├─ unlock.ts           # master-password wrap/unwrap of the entropy
│  │  ├─ envelope.ts         # pad, AAD, AES-GCM encrypt/decrypt
│  │  ├─ codec.ts            # CBOR payload types, encode/decode, validation
│  │  ├─ vault.ts            # VaultState, applyEvent, local view
│  │  ├─ merge.ts            # rebase outbox against synced state
│  │  ├─ chain.ts            # ChainClient interface + viem implementation
│  │  ├─ sync.ts             # sync(), flush(), compact()
│  │  ├─ anchor.ts           # Merkle leaves/root + Anchorer interface
│  │  └─ index.ts
│  └─ test/                  # unit + integration (anvil) tests
├─ apps/extension/           # WXT app
│  ├─ wxt.config.ts
│  ├─ entrypoints/
│  │  ├─ background.ts       # holds keys, runs sync, answers messages
│  │  ├─ popup/              # all screens
│  │  └─ content.ts          # fill-on-click only
│  └─ lib/
│     ├─ storage.ts          # typed wrapper over browser.storage.local/session
│     ├─ messages.ts         # typed popup ⇄ background RPC
│     └─ autolock.ts
├─ scripts/
│  ├─ gen-abi.ts             # forge build → packages/core/src/abi.ts (pnpm gen:abi)
│  ├─ dev-chain.ts           # pnpm dev:chain: anvil + deploy + gen-abi, checks config.ts
│  ├─ fund.ts                # anvil: send ETH to a vault address (pnpm fund:anvil)
│  ├─ measure-gas.ts         # CSV of gas per op/batch/snapshot size (pnpm measure:gas)
│  └─ bench-replay.ts        # CSV of replay time vs. number of events
└─ docs/
   └─ report-notes.md        # measurements and findings for the report
```

Rule: everything that can be tested without a browser lives in `packages/core`. The extension is a thin shell around it.

## 4. Contract

```solidity
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ChainKeep {
    struct Head {
        uint64 nextSeq;        // next sequence number to write
        uint64 snapshotBlock;  // block of the latest snapshot, 0 = none
        uint64 snapshotSeq;    // seq of the latest snapshot
    }                          // packs into one storage slot

    mapping(address => Head) public heads;

    event VaultOps(address indexed owner, uint64 indexed seq, bytes ciphertext);
    event VaultSnapshot(address indexed owner, uint64 indexed seq, bytes ciphertext);

    error StaleSeq(uint64 given, uint64 current); // given = caller's seq, current = nextSeq on chain

    function append(uint64 expectedSeq, bytes calldata ct) external {
        Head storage h = heads[msg.sender];
        if (h.nextSeq != expectedSeq) revert StaleSeq(expectedSeq, h.nextSeq);
        h.nextSeq = expectedSeq + 1;
        emit VaultOps(msg.sender, expectedSeq, ct);
    }

    function snapshot(uint64 expectedSeq, bytes calldata ct) external {
        Head storage h = heads[msg.sender];
        if (h.nextSeq != expectedSeq) revert StaleSeq(expectedSeq, h.nextSeq);
        h.nextSeq = expectedSeq + 1;
        h.snapshotBlock = uint64(block.number);
        h.snapshotSeq = expectedSeq;
        emit VaultSnapshot(msg.sender, expectedSeq, ct);
    }
}
```

- `owner` is always `msg.sender`, so nobody can write into another vault.
- No owner/admin, no upgradeability, no payable functions.
- Seq starts at 0. Snapshots and op batches share one sequence.
- The deploy block is recorded in `config.ts` so replay without a snapshot starts there, not at block 0.

## 5. Keys

```
256-bit entropy ─► 24 BIP39 words ─► seed (64 B, PBKDF2-SHA512, passphrase "")
                                       │
          ┌────────────────────────────┴───────────────────────────┐
          ▼                                                         ▼
 BIP32 m/44'/60'/7331'/0/0                       HKDF-SHA256(ikm = seed,
 → secp256k1 account                                 salt = "chainkeep",
 → address = vault id, signs txs                     info = "chainkeep/vault-enc/v1")
                                                 → 32-byte AES-256-GCM key (non-extractable)
```

- Path `7331'` keeps the vault address separate from the user's normal wallet.
- `v1` in `info` is the key version; it is also written in every envelope (byte `keyVer`), so a later v2 key can coexist.
- **Master password (per device):** `wrapKey = PBKDF2-SHA256(password, salt16, 600_000)`; store `{v:1, salt, iter, nonce, ct = AES-GCM(wrapKey, entropy32)}` in `storage.local` under `keystore`. The words are the real secret; the master password only unlocks this device.
- **While unlocked:** the entropy is kept in `browser.storage.session` (memory only, survives service-worker restarts, cleared on browser close). Lock = clear session storage. Auto-lock after N minutes idle via `browser.alarms` (default 15).
- Secrets never go to `console`, never to `storage.local` unencrypted, never into messages to content scripts.

API (`keys.ts`, `unlock.ts`):

```ts
generateMnemonic(): string                       // 24 words
validateMnemonic(m: string): boolean
deriveKeys(m: string): Promise<{ account: HDAccount; vaultKey: CryptoKey; address: Hex }>
wrapEntropy(entropy: Uint8Array, password: string): Promise<Keystore>
unwrapEntropy(ks: Keystore, password: string): Promise<Uint8Array> // throws WrongPassword
```

Test vector: the mnemonic `abandon ×23 art` must always give the same address and the same vault-key fingerprint (SHA-256 of an encryption of a fixed plaintext with a fixed nonce). Pin the values in the test the first time they are computed.

## 6. Data formats

### 6.1 Envelope (what goes into `ct`)

```
offset  size  field
0       1     version = 0x01
1       1     keyVer  = 0x01
2       12    nonce (random per encryption)
14      n     AES-256-GCM(ciphertext ‖ 16-byte tag)
```

AAD (not stored, recomputed on both sides) binds the ciphertext to its slot in the log:

```
"chainkeep/v1" ‖ chainId (u64 BE) ‖ contract (20 B) ‖ owner (20 B) ‖ seq (u64 BE) ‖ kind (u8: 1 = ops, 2 = snapshot)
```

Because `seq` is in the AAD, a batch must be re-encrypted when it is retried at a new seq.

Padding (inside the encryption): `u32 BE length ‖ CBOR payload ‖ zero bytes` up to the next multiple of **512 B** for ops and **4096 B** for snapshots.

### 6.2 Payloads (CBOR)

```ts
type EntryId = string; // random UUID v4, never on chain in the clear
type Field = 'title' | 'url' | 'username' | 'password' | 'notes';
type EntryFields = Partial<Record<Field, string>>;

type Op =
  | { op: 'add'; id: EntryId; fields: Required<EntryFields>; conflictOf?: EntryId }
  | { op: 'modify'; id: EntryId; baseSeq: number; fields: EntryFields } // changed fields only
  | { op: 'delete'; id: EntryId; baseSeq: number }
  | { op: 'settings'; fields: { autoLockMin?: number } };

type OpsPayload = {
  v: 1;
  batchId: string; // random; lets a device recognise its own batch after a crash
  deviceId: string; // random per installation
  ts: number; // unix ms, informational only
  ops: Op[];
};

type SnapshotPayload = {
  v: 1;
  deviceId: string;
  ts: number;
  state: VaultStateWire; // full state as of seq - 1, see 6.3
};
```

`url` is stored as the full origin (`https://accounts.example.com`). Matching for fill is exact origin.

### 6.3 Vault state

```ts
type EntryState = {
  fields: Required<EntryFields>;
  fieldSeq: Record<Field, number>; // seq of the event that last set each field
  conflictOf?: EntryId;
};

type VaultState = {
  seq: number; // last applied seq, -1 = empty
  entries: Record<EntryId, EntryState>;
  tombstones: Record<EntryId, number>; // id → seq of delete (kept so late edits are detected)
  settings: { autoLockMin: number; settingsSeq: number };
};
```

Entry version = `max(fieldSeq)`. `VaultStateWire` is the same structure, CBOR-encoded.

`applyEvent(state, seq, payload)`: requires `seq === state.seq + 1`, else throws `SeqGap`.

- snapshot: replace state with `payload.state`, set `seq`.
- add: set all fields, all `fieldSeq = seq`.
- modify: for each given field set value and `fieldSeq[f] = seq`. Modify of an unknown or tombstoned id is ignored (cannot happen after rebase; log a warning).
- delete: remove entry, `tombstones[id] = seq`.
- settings: overwrite given fields, `settingsSeq = seq`.

Replay is a deterministic fold. All conflict handling happens **before** sending (section 7.3), so every device that replays the same log ends up in the same state.

## 7. Sync, replay and conflicts

### 7.1 Local cache (`storage.local`, all encrypted with the vault key under AAD `"chainkeep/cache/v1"`)

```ts
type Cache = {
  network: 'anvil' | 'sepolia';
  synced: VaultState; // state from the chain only
  syncedBlock: number; // block up to which logs were read
  outbox: OutboxItem[]; // local edits not yet on chain, in order
  inflight?: { batchId: string; seq: number; txHash: Hex; ops: OutboxItem[] };
  notices: Notice[]; // e.g. "delete skipped because entry changed elsewhere"
};
type OutboxItem = { op: Op; localBase?: EntryState }; // localBase: entry as the user saw it, never sent
```

The UI shows the **local view** = `synced` with the outbox applied on top (optimistic). Deleting the cache loses only unsent edits.

### 7.2 `sync()`

1. Read `heads(me)` → `{nextSeq, snapshotBlock, snapshotSeq}`.
2. If `nextSeq - 1 === synced.seq`: done.
3. Choose start: if no cache, or `snapshotSeq > synced.seq`, start from the snapshot (fetch `VaultSnapshot` logs at `snapshotBlock` for `owner = me`, take the one with `seq = snapshotSeq`) and fetch ops from `snapshotBlock`. Otherwise fetch from `syncedBlock - 12` (re-read a few blocks for reorg safety; skip seqs already applied).
   Without any snapshot, start at the deploy block.
4. `getLogs` for both events, `owner = me`, in block chunks (`config.logChunk`, e.g. 2,000 on Sepolia, unlimited on anvil). Sort by seq.
5. Decrypt each with the AAD for its seq/kind and `applyEvent` in seq order. A gap or decrypt failure aborts sync without touching the cache (report error; retry later).
6. Check `synced.seq === nextSeq - 1`. Save cache.
7. Resolve `inflight`: if the event at `inflight.seq` carries our `batchId`, drop it; if it carries another batch, our tx lost the race, so put its ops back at the front of the outbox; if there is no event yet, check the receipt (pending → wait; reverted → back to the outbox).

Sync runs on unlock, when the popup opens, every 60 s while unlocked (alarm), and before every flush.

### 7.3 `flush()`: rebase, then send

1. If `inflight` is set and pending, do nothing. Otherwise `sync()`.
2. Rebase each outbox item in order against the current synced state `S` (`merge.ts`):

| Local op | Situation in `S`                                                                               | Result                                                                                                                                                                                 |
| -------- | ---------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| add      | —                                                                                              | send as is                                                                                                                                                                             |
| modify   | entry unchanged since `baseSeq`                                                                | send, `baseSeq = version(S)`                                                                                                                                                           |
| modify   | other fields changed since `baseSeq`                                                           | send (different fields merge naturally)                                                                                                                                                |
| modify   | field `f` changed since `baseSeq` (`fieldSeq[f] > baseSeq`) to a **different** value than ours | send the non-conflicting fields; also emit `add` of a **conflict copy**: S's entry with our values for the conflicting fields, new id, `conflictOf = id`, title suffixed " (conflict)" |
| modify   | entry tombstoned after `baseSeq`                                                               | emit `add` of a conflict copy built from `localBase` + our changes                                                                                                                     |
| delete   | entry changed since `baseSeq`                                                                  | drop the delete, add a notice                                                                                                                                                          |
| delete   | already deleted                                                                                | drop                                                                                                                                                                                   |
| settings | —                                                                                              | send (last writer wins)                                                                                                                                                                |

3. Build one `OpsPayload` with all rebased ops (stacked update). If the padded size would exceed 8 KB, split into several batches sent one after another.
4. Encrypt with `seq = S.seq + 1`, `simulateContract` then `writeContract` `append(seq, ct)`. Record `inflight` **before** sending.
5. On `StaleSeq` (in simulate or on revert): clear inflight, go back to step 1. Give up after 3 tries and show "Sync conflict, retrying later".
6. On success: the outbox items move to `inflight`; the next `sync()` confirms them.

A second device can never overwrite the first: the contract accepts exactly one write per seq.

### 7.4 `compact()` ("Compact vault")

Only on user click. Flush first so the outbox is empty, then sync, then encrypt `SnapshotPayload{state: synced}` with `kind = 2` and send `snapshot(seq, ct)` with the same stale-retry loop. Show a gas estimate (`estimateContractGas`) before confirming. Old events remain on chain as history.

### 7.5 Recovery

New device: enter 24 words → set master password → `sync()` from scratch. Nothing else.

## 8. Extension

### 8.1 Processes

- **background (service worker):** the only place that sees keys. Owns `sync`, `flush`, `compact`, storage, alarms. Exposes a typed RPC via `browser.runtime.onMessage`: `getStatus, createVault, restoreVault, unlock, lock, listEntries, getEntry, saveEntry, deleteEntry, resolveConflict, compact, exportVault, getSettings, setSettings, fillCurrentTab`.
- **popup:** UI only. Holds no keys; asks the background for decrypted entries on demand and drops them on close.
- **content script:** receives `{username, password}` only after a user click in the popup and only if `location.origin` exactly equals the entry's origin. It fills the first visible password field and the username field before it. No automatic filling, no page scanning beyond that.

Permissions: `storage`, `alarms`, `activeTab`, `scripting`. Host permissions: the RPC URL(s) only.

### 8.2 Screens

1. **Welcome:** "Create new vault" / "Restore from recovery phrase". Network picker (anvil / sepolia).
2. **Show words:** 24 words in a grid, warning that losing them means losing the vault, "I wrote them down".
3. **Confirm words:** ask for 3 random positions.
4. **Restore:** 24-word input with wordlist autocomplete and checksum validation.
5. **Master password:** twice, minimum 10 characters, strength hint.
6. **Fund address:** vault address + copy button + balance. Anvil: "Fund (dev)" button. Sepolia: faucet hint and a note not to fund from a personal wallet. Continues when balance > 0.
7. **Unlock:** master password, "Forgot? Restore from words".
8. **Vault list:** search, entries sorted by title, "Fill" button for entries matching the current tab origin, "+ Add". Status badge: `Synced` / `N pending` / `Offline` / `N conflicts`.
9. **Entry view/edit:** title, URL, username, password (reveal, copy, generate 20-char), notes. Delete with confirm.
10. **Conflicts:** side-by-side original vs conflict copy, "Keep this one" (deletes the other) or "Keep both".
11. **Settings:** auto-lock minutes, network and contract address, vault address with explorer link, ETH balance, **Compact vault** (with gas estimate), export (encrypted JSON of the synced state), lock, "Remove vault from this device".

## 9. Anchoring (integration point only)

`anchor.ts` computes leaves `keccak256(abi.encodePacked(owner, uint64 seq, keccak256(ct)))` for a seq range and their Merkle root (sorted-pair hashing, OpenZeppelin-compatible). It exposes:

```ts
interface Anchorer {
  anchor(root: Hex, meta: { owner: Hex; fromSeq: number; toSeq: number }): Promise<{ ref: string }>;
}
```

ChainKeep ships a no-op/stub implementation and a script that prints the root. Max's existing anchoring project implements `Anchorer`. Verification: recompute the root from the logs and compare.

## 10. Testing

| Layer       | What                                                                                                                                                                                                                                                                                                                                                                                      | Tool                  |
| ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------- |
| Contract    | seq starts at 0; append increments; stale reverts with `StaleSeq`; snapshot updates head; owners are isolated; events emitted with right topics; gas snapshot (`forge snapshot`)                                                                                                                                                                                                          | forge                 |
| keys        | pinned test vector; two keys independent; wrap/unwrap round trip; wrong password throws                                                                                                                                                                                                                                                                                                   | vitest                |
| envelope    | round trip; padding sizes (1 B and 511 B → 512; 513 B → 1024); tamper → fail; wrong seq/kind/owner in AAD → fail                                                                                                                                                                                                                                                                          | vitest                |
| vault       | apply each op type; seq gap throws; snapshot then later ops = replay of all ops (property test with random op sequences)                                                                                                                                                                                                                                                                  | vitest (+ fast-check) |
| merge       | one test per row of the table in 7.3                                                                                                                                                                                                                                                                                                                                                      | vitest                |
| integration | against anvil (spawned in vitest globalSetup, contract deployed per suite): two devices A and B with the same words; offline edits on both; both flush; both converge to identical state; stale retry path; compact then fresh device replays to the same state; deleting the cache and re-syncing gives the same state; crash between send and confirm (inflight) does not duplicate ops | vitest + anvil        |
| extension   | manual checklist in `docs/manual-test.md` on Chrome and Firefox: onboarding, restore in a second profile, edit on both, fill on exact origin only, auto-lock                                                                                                                                                                                                                              | manual                |

CI (GitHub Actions): `forge test`, `pnpm -r test`, `pnpm -r build`, lint/typecheck.

## 11. Measurements (for the report)

- `scripts/measure-gas.ts`: gas for `append` with 1, 5, 10, 20 ops per batch; `snapshot` for 10, 30, 100 entries; first import as 30 single ops vs one snapshot. Output CSV to `docs/data/`. Run on anvil and Sepolia. Until the envelope and codec exist (T2.3/T3.1), ciphertext sizes are modelled from SPEC 6.1 padding over synthetic payloads (JSON length as an upper bound for CBOR); calldata is random bytes so its cost is realistic.
- `scripts/bench-replay.ts`: replay time for 10, 100, 500 events with and without a snapshot; with cold and warm cache.
- Observer view: a script that lists what someone without keys sees for a vault address (timestamps, sizes, count of writes).

## 12. Milestones and tasks

Each task is small, with a clear "done when". Do them in order inside a milestone; milestones M1–M3 can run in parallel. Owners follow the team split.

### M0 — Repo scaffold (by 9 Dec)

- [x] **T0.1** pnpm workspace, root scripts, TS strict config, ESLint + Prettier. Done when `pnpm -r build` runs on empty packages.
- [x] **T0.2** `contracts/` Foundry init, `packages/core` with vitest, `apps/extension` with WXT (popup "Hello ChainKeep"). Done when the extension loads in Chrome and Firefox dev mode.
- [x] **T0.3** GitHub Actions CI running forge + vitest + build.

### M1 — Contract (Max, by 9 Dec)

- [x] **T1.1** `ChainKeep.sol` as in section 4 with forge tests from section 10. Done when `forge test` passes and `forge snapshot` is committed.
- [x] **T1.2** `Deploy.s.sol`, `scripts/gen-abi.ts` writes `packages/core/src/abi.ts`, `config.ts` with anvil address and deploy block. `pnpm dev:chain` starts anvil and deploys.
- [x] **T1.3** `scripts/fund.ts` and a first `measure-gas.ts` on anvil.

### M2 — Keys and envelope (Gian, by 9 Dec)

- [ ] **T2.1** `keys.ts` with test vector. Done when 24 words → address + vault key is pinned in a test.
- [ ] **T2.2** `unlock.ts` (PBKDF2 wrap of entropy) with tests.
- [ ] **T2.3** `envelope.ts` (padding, AAD, AES-GCM) with tests from section 10.

### M3 — Codec, state and replay (Hrishi, by 16 Dec)

- [ ] **T3.1** `codec.ts`: payload types, CBOR encode/decode, runtime validation of decoded data.
- [ ] **T3.2** `vault.ts`: `applyEvent`, `localView(synced, outbox)`, property test snapshot vs full replay.
- [ ] **T3.3** `chain.ts`: `ChainClient` interface (`getHead, getLogs, append, snapshot, getReceipt`) with viem implementation and an in-memory fake for unit tests.
- [ ] **T3.4** `sync.ts` `sync()` only (read path), integration test against anvil with events written by a test helper.

### M4 — Write path and conflicts (Hrishi + Max, by 16 Dec)

- [ ] **T4.1** `merge.ts` rebase with one test per table row.
- [ ] **T4.2** `flush()` with inflight tracking and stale retry.
- [ ] **T4.3** Two-device convergence integration test and crash/inflight test.
- [ ] **T4.4** `compact()` and fresh-device-from-snapshot test.

### M5 — Extension shell (Dehlen, by 16 Dec)

- [ ] **T5.1** Choose Preact/React; popup router; typed RPC in `messages.ts`; `storage.ts` wrapper.
- [ ] **T5.2** Onboarding screens 1–6 wired to `keys.ts`/`unlock.ts` in the background.
- [ ] **T5.3** Unlock screen, session storage, auto-lock alarm.

### M6 — End-to-end MVP (January wk 1–2)

- [ ] **T6.1** Background wires `sync/flush` to alarms, unlock and popup open; status badge.
- [ ] **T6.2** Vault list, entry view/edit, delete, password generator.
- [ ] **T6.3** Conflicts screen and notices.
- [ ] **T6.4** Restore flow on a second browser profile. Done when an entry added in profile A appears in profile B after restore, and edits in both converge.
- [ ] **T6.5** `docs/manual-test.md` written and passed on Chrome and Firefox.

### M7 — Sepolia, snapshots in UI, measurements (January wk 3)

- [ ] **T7.1** Deploy to Sepolia; `config.ts` sepolia entry; RPC URL via build-time env (`VITE_SEPOLIA_RPC`); log chunking verified.
- [ ] **T7.2** Settings screen incl. Compact vault with gas estimate, export.
- [ ] **T7.3** Gas and replay benchmarks on Sepolia; CSVs + short write-up in `docs/report-notes.md`.
- [ ] **T7.4** Fill-on-click content script with exact-origin check.

### M8 — Anchoring and hardening (January wk 3–4)

- [ ] **T8.1** `anchor.ts` leaves/root + `Anchorer` stub + script; hand-off notes for the anchoring project.
- [ ] **T8.2** Security pass: no secrets in logs/messages, CSP, permission review, lock clears everything, observer-view script.
- [ ] **T8.3** Demo script (two profiles, offline edit, conflict, compact, restore) and recorded run.

## 13. Open points

- Exact January deadline.
- Sepolia RPC provider and its `getLogs` block-range limit (sets `logChunk`).
- WXT vs plain Vite: WXT is the default; only revisit if T0.2 runs into Firefox MV3 problems.
