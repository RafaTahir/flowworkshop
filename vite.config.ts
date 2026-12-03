import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { nycResearchHtml } from './scripts/nyc-research-pages.ts';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), nycResearchHtml()],
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
