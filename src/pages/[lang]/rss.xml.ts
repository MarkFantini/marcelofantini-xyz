import type { APIRoute, GetStaticPaths } from 'astro';

import { LANGS, SITE_NAME, fullUrl, site, type Lang } from '../../i18n/site';
import { forLang, getPosts, postName, postSummary, postTags, type Post } from '../../lib/posts';
import { escapeXml, xmlResponse } from '../../lib/xml';

/** Like the page with all posts, the feed only exists when there is something in it. */
export const getStaticPaths = (async () => {
  const posts = await getPosts();
  return LANGS.map((lang) => ({
    params: { lang },
    props: { lang, posts: forLang(posts, lang) },
  })).filter(({ props }) => props.posts.length > 0);
}) satisfies GetStaticPaths;

function item(post: Post, lang: Lang) {
  const url = escapeXml(fullUrl(post.path));
  const tags = postTags(post, lang);
  const title = postName(post) + (tags.length > 0 ? ` (${tags.join(', ')})` : '');
  const summary = postSummary(post);
  return `<item>
<title>${escapeXml(title)}</title>
<link>${url}</link>
<guid isPermaLink="true">${url}</guid>
<pubDate>${post.data.date.toUTCString()}</pubDate>${
    // Readers take the description as HTML, so its text is escaped once more.
    summary ? `\n<description>${escapeXml(escapeXml(summary))}</description>` : ''
  }
</item>`;
}

export const GET: APIRoute<{ lang: Lang; posts: Post[] }> = ({ props: { lang, posts } }) => {
  const t = site[lang];
  return xmlResponse(
    `<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
<channel>
<title>${escapeXml(SITE_NAME)}</title>
<link>${escapeXml(fullUrl(t.path.home))}</link>
<description>${escapeXml(t.feedTitle)}</description>
<language>${t.htmlLang.toLowerCase()}</language>
<atom:link href="${escapeXml(fullUrl(t.feed))}" rel="self" type="application/rss+xml"/>
${posts.map((post) => item(post, lang)).join('\n')}
</channel>
</rss>`,
    'application/rss+xml',
  );
};
