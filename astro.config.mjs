// @ts-check
import { defineConfig, fontProviders } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import react from '@astrojs/react';
import mdx from '@astrojs/mdx';

// https://astro.build/config
export default defineConfig({
  vite: {
    plugins: [tailwindcss()],
  },

  // Variable fonts served by the site itself. Licences (SIL OFL 1.1) in public/licenses/.
  fonts: [
    {
      provider: fontProviders.local(),
      name: 'Merriweather',
      cssVariable: '--font-merriweather',
      fallbacks: ['Georgia', 'serif'],
      options: {
        variants: [
          { weight: '300 900', style: 'normal', src: ['./src/assets/fonts/merriweather.woff2'] },
          {
            weight: '300 900',
            style: 'italic',
            src: ['./src/assets/fonts/merriweather-italic.woff2'],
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

  integrations: [react(), mdx()],
});
