import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const root = dirname(fileURLToPath(import.meta.url));

// Multi-page build: every page is its own HTML entry.
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(root, 'index.html'),
        commission: resolve(root, 'commission.html'),
        booking: resolve(root, 'booking.html'),
        pricing: resolve(root, 'pricing.html'),
        login: resolve(root, 'login.html'),
        account: resolve(root, 'account.html'),
        admin: resolve(root, 'admin.html'),
      },
    },
  },
});
