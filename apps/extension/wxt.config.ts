import { defineConfig } from 'wxt';

export default defineConfig({
  manifestVersion: 3,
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
