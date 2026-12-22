export type Lang = 'pt' | 'en';

export const SITE_NAME = 'Marcelo Fantini';

/** Text of the page frame, shared by every page. `path` is the address of each page. */
export const site = {
  pt: {
    htmlLang: 'pt-BR',
    name: 'Português',
    skip: 'Ir para o conteúdo',
    privacy: 'Privacidade',
    path: { home: '/pt/', privacy: '/pt/privacidade/' },
  },
  en: {
    htmlLang: 'en',
    name: 'English',
    skip: 'Skip to content',
    privacy: 'Privacy',
    path: { home: '/en/', privacy: '/en/privacy/' },
  },
} as const;

export type Page = keyof (typeof site)['pt']['path'];

export const otherLang = (lang: Lang): Lang => (lang === 'pt' ? 'en' : 'pt');
