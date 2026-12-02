// Sample data for the design frames only. No real secrets: the words are the
// public test mnemonic, and addresses and passwords are placeholders.
import type { WriteState } from './components/ChainStrip';

export const testWords = [...Array<string>(23).fill('abandon'), 'art'];

export const vaultAddress = '0x7E3a4C1b9F02d85A6c3E1b0D4f9A2c7B8e5D6f01';
export const contractAddress = '0x5FbDB2315678afecb367f032d93F642f64180aa3';

export const writes: WriteState[] = [
  'confirmed',
  'confirmed',
  'confirmed',
  'confirmed',
  'confirmed',
  'confirmed',
  'confirmed',
  'confirmed',
  'confirmed',
  'conflict',
  'pending',
  'pending',
];

export interface SampleEntry {
  id: string;
  title: string;
  origin: string;
  username: string;
  state?: 'pending' | 'conflict';
  matchesTab?: boolean;
}

export const entries: SampleEntry[] = [
  { id: '1', title: 'GitHub', origin: 'github.com', username: 'alex-dev', matchesTab: true },
  {
    id: '2',
    title: 'Proton Mail',
    origin: 'account.proton.me',
    username: 'alex@proton.me',
    state: 'pending',
  },
  {
    id: '3',
    title: 'Uni Basel',
    origin: 'adam.unibas.ch',
    username: 'alex.muster',
    state: 'conflict',
  },
  { id: '4', title: 'Digitec', origin: 'www.digitec.ch', username: 'alex@proton.me' },
  { id: '5', title: 'SBB', origin: 'www.sbb.ch', username: 'alex@proton.me' },
  { id: '6', title: 'Figma', origin: 'www.figma.com', username: 'alex@proton.me' },
  { id: '7', title: 'Postfinance', origin: 'www.postfinance.ch', username: '81234567' },
];
