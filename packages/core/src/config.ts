import type { Address } from 'viem';

export interface NetworkConfig {
  readonly name: string;
  readonly chainId: number;
  readonly rpcUrl: string;
  /** ChainKeep contract address. */
  readonly contract: Address;
  /** Block the contract was deployed in; replay without a snapshot starts here. */
  readonly deployBlock: bigint;
  /** Max block range per getLogs call; null = unlimited. */
  readonly logChunk: bigint | null;
}

/**
 * Local anvil with default settings. The first deployment by anvil's first
 * account (nonce 0) always lands at the same address in block 1;
 * `pnpm dev:chain` checks this.
 */
const anvil: NetworkConfig = {
  name: 'anvil',
  chainId: 31337,
  rpcUrl: 'http://127.0.0.1:8545',
  contract: '0x5FbDB2315678afecb367f032d93F642f64180aa3',
  deployBlock: 1n,
  logChunk: null,
};

// sepolia is added in T7.1 (RPC URL from VITE_SEPOLIA_RPC).
export const networks = { anvil } as const satisfies Record<string, NetworkConfig>;

export type NetworkName = keyof typeof networks;

export function getNetwork(name: NetworkName): NetworkConfig {
  return networks[name];
}

/**
 * Public, keyless sources for cost estimates in CHF. Both are plain reads and
 * no vault data is sent to either. Mainnet is only used as a price reference;
 * ChainKeep itself runs on test networks.
 */
export const pricingSources = {
  /** Coinbase spot price, `{ data: { amount } }` in CHF per ETH. */
  chfPerEth: 'https://api.coinbase.com/v2/prices/ETH-CHF/spot',
  /** Ethereum mainnet JSON-RPC, for `eth_gasPrice`. */
  mainnetRpc: 'https://ethereum-rpc.publicnode.com',
} as const;
