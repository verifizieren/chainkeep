# ChainKeep

ChainKeep is a password wallet that runs as a browser extension. The extension encrypts every change to the vault and appends it to a small Solidity contract. A 24-word recovery phrase restores the vault on another device by replaying that log. It is built for one person with a few dozen passwords and needs no servers.

Student project for the Personal Replication seminar at the University of Basel.

## Status

The contract and the project setup are done. Key handling, encryption, sync and the extension UI are still in progress. `SPEC.md` has the full design and the task list with progress.

## Requirements

Node 22.18 or newer, pnpm and Foundry.

## Getting started

```bash
git clone --recurse-submodules https://github.com/verifizieren/chainkeep.git
cd chainkeep
pnpm install
pnpm dev:chain        # local chain with the contract deployed
```

Other commands:

```bash
pnpm -r test                                    # unit tests
cd contracts && forge test                      # contract tests
pnpm --filter @chainkeep/extension dev          # extension in Chrome
pnpm --filter @chainkeep/extension dev:firefox  # extension in Firefox
pnpm fund:anvil <address> [eth]                 # send test ETH on the local chain
pnpm measure:gas                                # gas measurements to docs/data/
```

## Layout

- `contracts/` the `ChainKeep` contract and its tests
- `packages/core/` all logic, without browser APIs
- `apps/extension/` the browser extension
- `scripts/` deployment, ABI generation and measurements
- `docs/` measurement data, status report and slides

## Team

Hrishi Budema, Max Mendes Carvalho, Gian Ledergerber, Dehlen Thavarajah
