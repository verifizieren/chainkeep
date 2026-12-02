// Design prototype until the background worker and real state exist.
import { createRoot } from 'react-dom/client';
import '@/ui/app.css';
import { App } from '@/ui/App';

const root = document.getElementById('app');
if (root) createRoot(root).render(<App />);
