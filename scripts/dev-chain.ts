// Starts anvil, deploys ChainKeep, regenerates the ABI and checks that the
// deployment matches packages/core/src/config.ts. Keeps anvil running until Ctrl-C.
// Run: pnpm dev:chain
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { networks } from '../packages/core/src/config.ts';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const contracts = join(root, 'contracts');
const net = networks.anvil;
const port = new URL(net.rpcUrl).port;
// anvil's first default account; anvil keeps it unlocked, so no key is needed.
const deployer = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266';

async function rpc(method: string): Promise<unknown> {
  const res = await fetch(net.rpcUrl, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params: [] }),
  });
  const body = (await res.json()) as { result?: unknown };
  return body.result;
}

async function isUp(): Promise<boolean> {
  try {
    return (await rpc('eth_chainId')) !== undefined;
  } catch {
    return false;
  }
}

if (await isUp()) {
  console.error(`Something is already listening on ${net.rpcUrl}. Stop it first.`);
  process.exit(1);
}

const anvil = spawn('anvil', ['--port', port, '--chain-id', String(net.chainId)], {
  stdio: ['ignore', 'inherit', 'inherit'],
});
const stop = () => {
  anvil.kill('SIGINT');
};
process.on('SIGINT', stop);
process.on('SIGTERM', stop);
anvil.on('exit', (code) => process.exit(code ?? 0));

try {
  for (let i = 0; !(await isUp()); i++) {
    if (i > 50) throw new Error('anvil did not start within 10 s');
    await new Promise((r) => setTimeout(r, 200));
  }

  execFileSync('node', [join(root, 'scripts', 'gen-abi.ts')], { stdio: 'inherit' });

  execFileSync(
    'forge',
    [
      'script',
      'script/Deploy.s.sol',
      '--rpc-url',
      net.rpcUrl,
      '--broadcast',
      '--unlocked',
      '--sender',
      deployer,
      '--silent',
    ],
    { cwd: contracts, stdio: 'inherit' },
  );

  const run = JSON.parse(
    readFileSync(
      join(contracts, 'broadcast', 'Deploy.s.sol', String(net.chainId), 'run-latest.json'),
      'utf8',
    ),
  ) as {
    transactions: { contractAddress: string }[];
    receipts: { blockNumber: string }[];
  };
  const address = run.transactions[0]?.contractAddress ?? '';
  const block = BigInt(run.receipts[0]?.blockNumber ?? -1);

  if (address.toLowerCase() !== net.contract.toLowerCase() || block !== net.deployBlock) {
    throw new Error(
      `Deployed at ${address} in block ${block}, but config.ts expects ` +
        `${net.contract} in block ${net.deployBlock}.`,
    );
  }
  console.log(`\nChainKeep at ${net.contract} (block ${block}) on ${net.rpcUrl}. Ctrl-C to stop.`);
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
  stop();
  process.exitCode = 1;
}
