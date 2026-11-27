import { defineConfig } from 'astro/config';
import netlify from '@astrojs/netlify';
import node from '@astrojs/node';

// Every page is pre-rendered to static HTML. Only the Pit Wall endpoint
// (src/pages/api/pitwall.ts) runs on the server: on Netlify it becomes a
// Netlify Function.
// `npm run build:preview` makes a self-contained copy (pages as .html files)
// for sharing as a static preview; see scripts/export-preview.mjs.
const preview = process.env.PREVIEW_EXPORT === '1';
export default defineConfig(
  preview
    ? { adapter: node({ mode: 'standalone' }), outDir: './dist-preview', build: { format: 'file', assets: 'assets' } }
    : { adapter: netlify() },
);
