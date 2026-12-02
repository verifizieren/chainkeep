// Sample data for the design prototype only. No real secrets: the words are
// the public test mnemonic; addresses and passwords are made up.
export type WriteState = 'confirmed' | 'pending' | 'conflict';

export const testWords = [...Array<string>(23).fill('abandon'), 'art'];

export const vaultAddress = '0x7E3a4C1b9F02d85A6c3E1b0D4f9A2c7B8e5D6f01';
export const contractAddress = '0x5FbDB2315678afecb367f032d93F642f64180aa3';

export const head = 41;
export const writes: WriteState[] = [
  ...Array<WriteState>(8).fill('confirmed'),
  'conflict',
  'pending',
  'pending',
];

export interface SampleEntry {
  id: string;
  title: string;
  origin: string;
  username: string;
  password: string;
  state?: 'pending' | 'conflict';
  matchesTab?: boolean;
}

export const entries: SampleEntry[] = [
  {
    id: '1',
    title: 'GitHub',
    origin: 'github.com',
    username: 'alex-dev',
    password: 'tK4-vexing-Harbor-91',
    matchesTab: true,
  },
  {
    id: '2',
    title: 'Proton Mail',
    origin: 'account.proton.me',
    username: 'alex@proton.me',
    password: 'plum-Ladder-07-quartz',
    state: 'pending',
  },
  {
    id: '3',
    title: 'Uni Basel',
    origin: 'adam.unibas.ch',
    username: 'alex.muster',
    password: 'Nine-otter-52-cobalt',
    state: 'conflict',
  },
  {
    id: '4',
    title: 'Digitec',
    origin: 'www.digitec.ch',
    username: 'alex@proton.me',
    password: 'ember-Vault-33-lilac',
  },
  {
    id: '5',
    title: 'SBB',
    origin: 'www.sbb.ch',
    username: 'alex@proton.me',
    password: 'Rail-mango-18-frost',
  },
  {
    id: '6',
    title: 'Figma',
    origin: 'www.figma.com',
    username: 'alex@proton.me',
    password: 'pixel-Canyon-64-moss',
  },
  {
    id: '7',
    title: 'Postfinance',
    origin: 'www.postfinance.ch',
    username: '81234567',
    password: 'Amber-kite-90-willow',
  },
];
