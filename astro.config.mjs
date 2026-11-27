import { defineConfig } from 'astro/config';
import node from '@astrojs/node';

// Every page is pre-rendered to static HTML. Only the Pit Wall endpoint
// (src/pages/api/pitwall.ts) runs on the server.
// `npm run build:preview` makes a self-contained copy (pages as .html files)
// for sharing as a static preview; see scripts/export-preview.mjs.
const preview = process.env.PREVIEW_EXPORT === '1';
export default defineConfig({
  adapter: node({ mode: 'standalone' }),
  ...(preview ? { outDir: './dist-preview', build: { format: 'file', assets: 'assets' } } : {}),
});
