// Sends ETH on the local anvil chain to a vault address.
// Run: pnpm fund:anvil <address> [eth=10]   (needs `pnpm dev:chain` running)
import {
  createPublicClient,
  createWalletClient,
  formatEther,
  http,
  isAddress,
  parseEther,
} from 'viem';
import { foundry } from 'viem/chains';
import { networks } from '../packages/core/src/config.ts';

const net = networks.anvil;
// anvil's first default account; anvil keeps it unlocked, so no key is needed.
const funder = '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266';

const [to, amount = '10'] = process.argv.slice(2);
if (!to || !isAddress(to)) {
  console.error('Usage: pnpm fund:anvil <address> [eth=10]');
  process.exit(1);
}

const transport = http(net.rpcUrl);
const pub = createPublicClient({ chain: foundry, transport });
const wallet = createWalletClient({ account: funder, chain: foundry, transport });

try {
  const chainId = await pub.getChainId();
  if (chainId !== net.chainId) throw new Error(`Expected chain ${net.chainId}, got ${chainId}`);
  const hash = await wallet.sendTransaction({ to, value: parseEther(amount) });
  const receipt = await pub.waitForTransactionReceipt({ hash });
  if (receipt.status !== 'success') throw new Error(`Transfer reverted: ${hash}`);
  const balance = await pub.getBalance({ address: to });
  console.log(`Sent ${amount} ETH to ${to}; balance now ${formatEther(balance)} ETH`);
} catch (err) {
  console.error(
    `fund failed (is \`pnpm dev:chain\` running on ${net.rpcUrl}?):`,
    err instanceof Error ? err.message.split('\n')[0] : err,
  );
  process.exit(1);
}
