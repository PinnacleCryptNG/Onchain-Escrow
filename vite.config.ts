import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

const optionalSdkStub = path.resolve(__dirname, 'src/aomi/optional-sdk-stub.ts');
const optionalSdkStyle = path.resolve(__dirname, 'src/aomi/optional-sdk-stub.css');

export default defineConfig(() => {
  return {
    define: {
      global: 'globalThis',
      'process.env': {},
    },
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: [
        // Aomi loads Para and Privy only when auth selects them. Guest chat and
        // browser wallets do not. The app's installed Privy build pulls in
        // optional peers that are not part of this integration, so these
        // dynamic imports resolve to a module that throws if it is ever loaded.
        {find: '@privy-io/react-auth/smart-wallets', replacement: optionalSdkStub},
        {find: '@privy-io/react-auth/solana', replacement: optionalSdkStub},
        {find: /^@privy-io\/react-auth$/, replacement: optionalSdkStub},
        {find: '@getpara/react-sdk/styles.css', replacement: optionalSdkStyle},
        {find: '@getpara/react-sdk', replacement: optionalSdkStub},
        {find: '@getpara/wagmi-v2-connector', replacement: optionalSdkStub},
        {find: '@', replacement: path.resolve(__dirname, '.')},
      ],
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modifyâfile watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
