// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

import { unified } from '@astrojs/markdown-remark';
import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';

import { markdownOptions } from './src/lib/markdown.mjs';

// https://astro.build/config
export default defineConfig({
  // The public address, also in previews: canonical links, feeds and the sitemap point to it.
  site: 'https://marcelofantini.xyz',

  vite: {
    plugins: [tailwindcss()],
  },

  // Variable fonts served by the site itself. Licences (SIL OFL 1.1) in public/licenses/.
  // "Site Serif" is Merriweather cut down to Latin characters: its licence reserves the original
  // name for unmodified files, so this copy has another name, here and inside the files.
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Site Serif',
      cssVariable: '--font-site-serif',
      fallbacks: ['Georgia', 'serif'],
      options: {
        variants: [
          { weight: '300 900', style: 'normal', src: ['./src/assets/fonts/site-serif.woff2'] },
          {
            weight: '300 900',
            style: 'italic',
            src: ['./src/assets/fonts/site-serif-italic.woff2'],
          },
        ],
      },
    },
    {
      provider: fontProviders.local(),
      name: 'Merriweather Sans',
      cssVariable: '--font-merriweather-sans',
      fallbacks: ['Arial', 'sans-serif'],
      options: {
        variants: [
          {
            weight: '300 800',
            style: 'normal',
            src: ['./src/assets/fonts/merriweather-sans.woff2'],
          },
          {
            weight: '300 800',
            style: 'italic',
            src: ['./src/assets/fonts/merriweather-sans-italic.woff2'],
          },
        ],
      },
    },
  ],

  markdown: {
    processor: unified(markdownOptions),
    // Colours come from global.css: comments are muted, everything else is plain text.
    shikiConfig: { theme: 'css-variables' },
  },

  integrations: [react(), mdx()],
});
