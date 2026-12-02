// Static design preview until the background and state exist.
import { render } from 'preact';
import '../../ui/styles/app.css';
import { VaultList } from '../../ui/screens/vault';

const root = document.getElementById('app');
if (root) render(<VaultList />, root);
