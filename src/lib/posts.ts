import { getCollection, type CollectionEntry } from 'astro:content';

import { postPath, site, type Lang } from '../i18n/site';

export interface Post {
  entry: CollectionEntry<'posts'>;
  data: CollectionEntry<'posts'>['data'];
  lang: Lang;
  /** Folder name, the same in both languages. */
  slug: string;
  path: string;
  isExample: boolean;
  /** The same post in the other language, when there is one. */
  translationPath?: string;
}

export type Maturity = Extract<Post['data'], { type: 'article' }>['maturity'];

/** Page addresses already in use, which a post cannot take. */
const RESERVED = new Set(
  Object.values(site).flatMap(({ path }) => Object.values(path).map((p) => p.split('/')[2])),
);

/** Every post in every language, newest first. */
export async function getPosts(): Promise<Post[]> {
  const entries = await getCollection('posts');
  const files = new Map(entries.map((entry) => [entry.id, entry]));

  return entries
    .map((entry) => {
      const [folder, slug, lang] = entry.id.split('/') as [string, string, Lang];
      if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug) || RESERVED.has(slug)) {
        throw new Error(
          `"${slug}" cannot be the address of a post: use lowercase letters without accents, ` +
            'numbers and hyphens, and not the name of an existing page.',
        );
      }
      const other = lang === 'pt' ? 'en' : 'pt';
      const translation = files.get(`${folder}/${slug}/${other}`);
      if (translation && translation.data.type !== entry.data.type) {
        throw new Error(`"${slug}" is an article in one language and a note in the other.`);
      }
      if (
        translation?.data.type === 'article' &&
        entry.data.type === 'article' &&
        translation.data.maturity !== entry.data.maturity
      ) {
        throw new Error(`"${slug}" has a different maturity in each language.`);
      }
      return {
        entry,
        data: entry.data,
        lang,
        slug,
        path: postPath(lang, slug),
        isExample: folder === 'examples',
        translationPath: translation && postPath(other, slug),
      };
    })
    .sort(
      (a, b) => b.data.date.getTime() - a.data.date.getTime() || a.slug.localeCompare(b.slug, 'en'),
    );
}

/** Posts for the lists of one language: those written in it, plus those that exist only in the other. */
export const forLang = (posts: Post[], lang: Lang) =>
  posts.filter((post) => post.lang === lang || !post.translationPath);

const MONTHS = {
  pt: 'jan. fev. mar. abr. maio jun. jul. ago. set. out. nov. dez.'.split(' '),
  en: 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' '),
};

/** "22 dez. 2026" or "22 Dec 2026". Dates in the header have no time zone, so they are read in UTC. */
export const formatDate = (date: Date, lang: Lang) =>
  `${date.getUTCDate()} ${MONTHS[lang][date.getUTCMonth()]} ${date.getUTCFullYear()}`;

/** "22 dez." or "22 Dec", for lists already grouped by year. */
export const formatDay = (date: Date, lang: Lang) =>
  `${date.getUTCDate()} ${MONTHS[lang][date.getUTCMonth()]}`;

/** Date for the `datetime` attribute. */
export const isoDate = (date: Date) => date.toISOString().slice(0, 10);

/** Reading time in minutes, at 200 words a minute. */
export const readingMinutes = (markdown = '') =>
  Math.max(1, Math.round(markdown.split(/\s+/).length / 200));

/** Name of a post where a title is needed, as in the browser tab. A note may have none. */
export const postName = ({ data, lang }: Post) =>
  data.title ?? `${site[lang].note}, ${formatDate(data.date, lang)}`;

/** Plain text about a post: its summary or, in a note without one, how the text starts. */
export const postSummary = ({ data, entry }: Post): string | undefined => {
  const processed = entry.rendered?.metadata as { frontmatter?: { excerpt?: string } } | undefined;
  return data.summary ?? (processed?.frontmatter?.excerpt || undefined);
};

/** Marks for a post in a list of `lang`: written in the other language, or an example. */
export const postTags = ({ lang: postLang, isExample }: Post, lang: Lang): string[] => [
  ...(postLang === lang ? [] : [site[lang].onlyInOther]),
  ...(isExample ? [site[lang].exampleTag] : []),
];
