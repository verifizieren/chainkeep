import { defineConfig } from 'wxt';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  manifestVersion: 3,
  vite: () => ({ plugins: [react(), tailwindcss()] }),
  manifest: ({ browser }) => ({
    name: 'ChainKeep',
    description: 'Personal password wallet with an encrypted on-chain log.',
    ...(browser === 'firefox' && {
      browser_specific_settings: {
        gecko: {
          id: 'chainkeep@chainkeep.local',
          data_collection_permissions: { required: ['none'] },
        },
      },
    }),
  }),
});
