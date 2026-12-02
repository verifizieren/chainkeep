import { describe, expect, it } from 'vitest';
import { getAddress, getContractAddress, toEventSelector, toFunctionSelector } from 'viem';
import { chainKeepAbi, getNetwork } from '../src';

describe('config', () => {
  it('anvil contract is the first CREATE of anvil account 0', () => {
    const anvil = getNetwork('anvil');
    const expected = getContractAddress({
      from: '0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266',
      nonce: 0n,
    });
    expect(anvil.contract).toBe(expected);
    expect(getAddress(anvil.contract)).toBe(anvil.contract); // checksummed
    expect(anvil.chainId).toBe(31337);
    expect(anvil.deployBlock).toBe(1n);
  });
});

describe('abi', () => {
  const byName = (name: string) =>
    chainKeepAbi.find((item) => 'name' in item && item.name === name);

  it('has the functions, events and error from SPEC 4', () => {
    expect(toFunctionSelector(byName('append') as never)).toBe(
      toFunctionSelector('append(uint64,bytes)'),
    );
    expect(toFunctionSelector(byName('snapshot') as never)).toBe(
      toFunctionSelector('snapshot(uint64,bytes)'),
    );
    expect(byName('heads')).toBeDefined();
    expect(toEventSelector(byName('VaultOps') as never)).toBe(
      toEventSelector('VaultOps(address,uint64,bytes)'),
    );
    expect(toEventSelector(byName('VaultSnapshot') as never)).toBe(
      toEventSelector('VaultSnapshot(address,uint64,bytes)'),
    );
    expect(byName('StaleSeq')).toMatchObject({
      type: 'error',
      inputs: [{ name: 'given' }, { name: 'current' }],
    });
  });
});
