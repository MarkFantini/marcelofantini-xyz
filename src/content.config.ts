import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

import { SHOW_EXAMPLES } from './lib/examples';

/**
 * Posts: one folder per post and one file per language, with the images beside them.
 *   src/content/posts/<post>/pt.md
 *   src/content/posts/<post>/en.md
 * The folder name is the address in both languages: /pt/<post>/ and /en/<post>/.
 * Another source for the posts only needs another loader here.
 */
const posts = defineCollection({
  loader: glob({
    base: './src/content',
    pattern: ['posts/*/{pt,en}.md', ...(SHOW_EXAMPLES ? ['examples/*/{pt,en}.md'] : [])],
    generateId: ({ entry }) => entry.replace(/\.md$/, ''),
  }),
  schema: z.discriminatedUnion('type', [
    z.strictObject({
      type: z.literal('article'),
      title: z.string().min(1),
      summary: z.string().min(1),
      date: z.date(),
      /** Last review, shown with the maturity. */
      updated: z.date().optional(),
      /** How finished the text is. Only articles have it: a short note is what it is. */
      maturity: z.enum(['idea', 'developing', 'settled']),
    }),
    // A short note: a commented link, or just text. The title is the name of what is commented.
    z
      .strictObject({
        type: z.literal('note'),
        title: z.string().min(1).optional(),
        summary: z.string().min(1).optional(),
        date: z.date(),
        updated: z.date().optional(),
        link: z.url({ protocol: /^https?$/ }).optional(),
      })
      .refine((note) => !note.link || note.title, {
        path: ['title'],
        error: 'A note with a link needs a title: the name of what is linked.',
      }),
  ]),
});

export const collections = { posts };
