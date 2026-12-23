export type Lang = 'pt' | 'en';

export const SITE_NAME = 'Marcelo Fantini';

/** Text of the page frame, shared by every page. `path` is the address of each page. */
export const site = {
  pt: {
    htmlLang: 'pt-BR',
    name: 'Português',
    skip: 'Ir para o conteúdo',
    privacy: 'Privacidade',
    note: 'Nota',
    openNote: 'Abrir a nota',
    commentOn: 'Comentário sobre',
    minutes: 'min de leitura',
    updated: 'revisto em',
    backHome: 'Voltar ao início',
    onlyInOther: 'em inglês',
    example: 'Texto de exemplo, só para testar o site. Não aparece no endereço público.',
    exampleTag: 'exemplo',
    path: { home: '/pt/', privacy: '/pt/privacidade/' },
  },
  en: {
    htmlLang: 'en',
    name: 'English',
    skip: 'Skip to content',
    privacy: 'Privacy',
    note: 'Note',
    openNote: 'Open the note',
    commentOn: 'Comment on',
    minutes: 'min read',
    updated: 'revised',
    backHome: 'Back to the home page',
    onlyInOther: 'in Portuguese',
    example: 'Example text, only to test the site. It does not appear at the public address.',
    exampleTag: 'example',
    path: { home: '/en/', privacy: '/en/privacy/' },
  },
} as const;

export type Page = keyof (typeof site)['pt']['path'];

export const otherLang = (lang: Lang): Lang => (lang === 'pt' ? 'en' : 'pt');
