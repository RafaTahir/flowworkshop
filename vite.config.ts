import { defineConfig } from 'vite';
import { earthRuntime } from './scripts/earth-runtime.ts';
import react from '@vitejs/plugin-react';
import { nycResearchHtml } from './scripts/nyc-research-pages.ts';
import { pricingPage } from './scripts/pricing-page.ts';
import { cityReportPdfs } from './scripts/city-report-pdfs.ts';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react(), earthRuntime(), pricingPage(), nycResearchHtml(), cityReportPdfs()],
  build: { rollupOptions: { input: { app: 'index.html', pricing: 'pricing/index.html' } } },
  optimizeDeps: {
    exclude: ['lucide-react'],
  },
});
