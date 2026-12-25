export type Lang = 'pt' | 'en';

export const SITE_NAME = 'Marcelo Fantini';

/**
 * Text of the page frame, shared by every page. Every address of the site is defined in this file:
 * `path` for the pages, `feed` for the feeds, `postPath` for the posts.
 */
export const site = {
  pt: {
    htmlLang: 'pt-BR',
    ogLocale: 'pt_BR',
    name: 'Português',
    skip: 'Ir para o conteúdo',
    privacy: 'Privacidade',
    note: 'Nota',
    openNote: 'Abrir a nota',
    commentOn: 'Comentário sobre',
    minutes: 'min de leitura',
    updated: 'revisto em',
    maturityLabel: 'Estado do texto',
    maturity: { idea: 'Ideia', developing: 'Em desenvolvimento', settled: 'Consolidado' },
    backHome: 'Voltar ao início',
    onlyInOther: 'em inglês',
    example: 'Texto de exemplo, só para testar o site. Não aparece no endereço público.',
    exampleTag: 'exemplo',
    allPosts: 'Todos os posts',
    allPostsDescription: 'Todos os artigos e notas, por ano.',
    feedTitle: 'Artigos e notas',
    path: { home: '/pt/', posts: '/pt/posts/', privacy: '/pt/privacidade/' },
    feed: '/pt/rss.xml',
  },
  en: {
    htmlLang: 'en',
    ogLocale: 'en_US',
    name: 'English',
    skip: 'Skip to content',
    privacy: 'Privacy',
    note: 'Note',
    openNote: 'Open the note',
    commentOn: 'Comment on',
    minutes: 'min read',
    updated: 'revised',
    maturityLabel: 'State of the text',
    maturity: { idea: 'Idea', developing: 'In progress', settled: 'Settled' },
    backHome: 'Back to the home page',
    onlyInOther: 'in Portuguese',
    example: 'Example text, only to test the site. It does not appear at the public address.',
    exampleTag: 'example',
    allPosts: 'All posts',
    allPostsDescription: 'All articles and notes, by year.',
    feedTitle: 'Articles and notes',
    path: { home: '/en/', posts: '/en/posts/', privacy: '/en/privacy/' },
    feed: '/en/rss.xml',
  },
} as const;

export type Page = keyof (typeof site)['pt']['path'];

/** The language of who asks for none. `public/_redirects` sends the bare address to it too. */
export const DEFAULT_LANG: Lang = 'en';

export const LANGS = ['en', 'pt'] as const satisfies Lang[];

export const SITEMAP = '/sitemap.xml';

export const postPath = (lang: Lang, slug: string) => `/${lang}/${slug}/`;

/** Full address, for what is read outside the site. */
export const fullUrl = (path: string) => new URL(path, import.meta.env.SITE).href;

export const otherLang = (lang: Lang): Lang => (lang === 'pt' ? 'en' : 'pt');
