// Measures gas for append/snapshot on a fresh anvil and writes docs/data/gas-anvil.csv.
// Run: pnpm measure:gas
//
// First version (T1.3): the envelope and codec are not written yet, so ciphertext
// sizes follow SPEC 6.1 padding applied to synthetic payloads whose size is
// estimated as JSON length (a slight overestimate of CBOR). The ciphertext bytes
// themselves are random, so calldata costs match real ciphertext. Replace the size
// model with the real envelope once T2.3/T3.1 exist.
import { execFileSync, spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPublicClient, createWalletClient, http, toHex, type Address, type Hex } from 'viem';
import { foundry } from 'viem/chains';
import { chainKeepAbi } from '../packages/core/src/abi.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const contracts = join(root, 'contracts');
const outFile = join(root, 'docs', 'data', 'gas-anvil.csv');
const PORT = 8546;
const RPC = `http://127.0.0.1:${PORT}`;

// ---- size model (SPEC 6.1/6.2/6.3) ----

const FIELDS = ['title', 'url', 'username', 'password', 'notes'] as const;
const OPS_PAD = 512;
const SNAPSHOT_PAD = 4096;
const ENVELOPE_OVERHEAD = 1 + 1 + 12 + 16; // version, keyVer, nonce, GCM tag

function entryFields(i: number) {
  const n = String(i).padStart(3, '0');
  return {
    title: `Example Service ${n}`,
    url: `https://accounts.example${n}.com`,
    username: `user${n}@mail.example`,
    password: 'x'.repeat(20),
    notes: '',
  };
}

const uuid = (i: number) => `00000000-0000-4000-8000-${String(i).padStart(12, '0')}`;
const meta = { v: 1, deviceId: uuid(9999), ts: 1_765_000_000_000 };

function opsPayloadSize(nOps: number): number {
  const ops = Array.from({ length: nOps }, (_, i) => ({
    op: 'add',
    id: uuid(i),
    fields: entryFields(i),
  }));
  return JSON.stringify({ ...meta, batchId: uuid(8888), ops }).length;
}

function snapshotPayloadSize(nEntries: number): number {
  const entries: Record<string, unknown> = {};
  for (let i = 0; i < nEntries; i++) {
    entries[uuid(i)] = {
      fields: entryFields(i),
      fieldSeq: Object.fromEntries(FIELDS.map((f) => [f, i])),
    };
  }
  const state = {
    seq: nEntries,
    entries,
    tombstones: {},
    settings: { autoLockMin: 15, settingsSeq: 0 },
  };
  return JSON.stringify({ ...meta, state }).length;
}

function ctSize(payloadBytes: number, pad: number): number {
  const plain = 4 + payloadBytes; // u32 length prefix
  return Math.ceil(plain / pad) * pad + ENVELOPE_OVERHEAD;
}

const randomCt = (size: number): Hex => toHex(randomBytes(size));

// ---- chain helpers ----

async function waitForRpc(): Promise<void> {
  for (let i = 0; i < 50; i++) {
    try {
      const res = await fetch(RPC, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_chainId', params: [] }),
      });
      if (res.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((r) => setTimeout(r, 200));
  }
  throw new Error(`anvil did not start on ${RPC}`);
}

type Row = {
  scenario: string;
  count: number;
  payload_bytes_est: number;
  ct_bytes: number;
  txs: number;
  gas_used: bigint;
};

async function main(): Promise<Row[]> {
  execFileSync('forge', ['build', '--silent'], { cwd: contracts, stdio: 'inherit' });
  const artifact = JSON.parse(
    readFileSync(join(contracts, 'out', 'ChainKeep.sol', 'ChainKeep.json'), 'utf8'),
  ) as { bytecode: { object: Hex } };

  const transport = http(RPC);
  const pub = createPublicClient({ chain: foundry, transport });

  // anvil's default accounts are unlocked, so no keys are needed. One per scenario
  // keeps cold/warm storage controlled: deployer, warm owner, import-as-ops,
  // import-as-snapshot.
  const accounts = await createWalletClient({ chain: foundry, transport }).getAddresses();
  const [DEPLOYER, WARM, IMPORT_OPS, IMPORT_SNAP] = accounts;
  if (!DEPLOYER || !WARM || !IMPORT_OPS || !IMPORT_SNAP) throw new Error('anvil needs 4 accounts');
  const wallet = (account: Address) => createWalletClient({ account, chain: foundry, transport });

  const deployHash = await wallet(DEPLOYER).deployContract({
    abi: chainKeepAbi,
    bytecode: artifact.bytecode.object,
  });
  const deployed = await pub.waitForTransactionReceipt({ hash: deployHash });
  const address = deployed.contractAddress;
  if (!address) throw new Error('deploy failed');

  const nextSeq = new Map<Address, bigint>();
  async function send(owner: Address, fn: 'append' | 'snapshot', size: number): Promise<bigint> {
    const seq = nextSeq.get(owner) ?? 0n;
    const hash = await wallet(owner).writeContract({
      address: address as Address,
      abi: chainKeepAbi,
      functionName: fn,
      args: [seq, randomCt(size)],
    });
    const receipt = await pub.waitForTransactionReceipt({ hash });
    if (receipt.status !== 'success') throw new Error(`${fn} reverted at seq ${seq}`);
    nextSeq.set(owner, seq + 1n);
    return receipt.gasUsed;
  }

  const rows: Row[] = [];

  // Warm owner: first write (0 → 1) is excluded so the rows show steady-state cost.
  await send(WARM, 'append', ctSize(opsPayloadSize(1), OPS_PAD));

  for (const n of [1, 5, 10, 20]) {
    const payload = opsPayloadSize(n);
    const ct = ctSize(payload, OPS_PAD);
    const gas = await send(WARM, 'append', ct);
    rows.push({
      scenario: 'append_batch',
      count: n,
      payload_bytes_est: payload,
      ct_bytes: ct,
      txs: 1,
      gas_used: gas,
    });
  }

  for (const n of [10, 30, 100]) {
    const payload = snapshotPayloadSize(n);
    const ct = ctSize(payload, SNAPSHOT_PAD);
    const gas = await send(WARM, 'snapshot', ct);
    rows.push({
      scenario: 'snapshot',
      count: n,
      payload_bytes_est: payload,
      ct_bytes: ct,
      txs: 1,
      gas_used: gas,
    });
  }

  // First import of 30 entries into an empty vault (fresh owners, cold storage).
  {
    const payload = opsPayloadSize(1);
    const ct = ctSize(payload, OPS_PAD);
    let total = 0n;
    for (let i = 0; i < 30; i++) total += await send(IMPORT_OPS, 'append', ct);
    rows.push({
      scenario: 'import_30_single_ops',
      count: 30,
      payload_bytes_est: payload * 30,
      ct_bytes: ct * 30,
      txs: 30,
      gas_used: total,
    });
  }
  {
    const payload = snapshotPayloadSize(30);
    const ct = ctSize(payload, SNAPSHOT_PAD);
    const gas = await send(IMPORT_SNAP, 'snapshot', ct);
    rows.push({
      scenario: 'import_30_snapshot',
      count: 30,
      payload_bytes_est: payload,
      ct_bytes: ct,
      txs: 1,
      gas_used: gas,
    });
  }

  return rows;
}

const anvil = spawn('anvil', ['--port', String(PORT), '--silent'], { stdio: 'ignore' });
try {
  await waitForRpc();
  const rows = await main();
  const header = 'scenario,count,payload_bytes_est,ct_bytes,txs,gas_used';
  const csv = [header, ...rows.map((r) => Object.values(r).join(','))].join('\n') + '\n';
  mkdirSync(dirname(outFile), { recursive: true });
  writeFileSync(outFile, csv);
  console.table(rows.map((r) => ({ ...r, gas_used: Number(r.gas_used) })));
  console.log(`wrote ${outFile.slice(root.length + 1)}`);
} catch (err) {
  console.error(err instanceof Error ? err.message.split('\n')[0] : err);
  process.exitCode = 1;
} finally {
  anvil.kill('SIGINT');
}
