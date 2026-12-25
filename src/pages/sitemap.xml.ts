import type { APIRoute } from 'astro';

import { LANGS, fullUrl, site } from '../i18n/site';
import { getPosts, isoDate } from '../lib/posts';
import { escapeXml, xmlResponse } from '../lib/xml';

/** Every page search engines should know: the fixed pages and the posts. */
export const GET: APIRoute = async () => {
  const posts = await getPosts();
  const pages = LANGS.flatMap((lang) => {
    const { posts: allPosts, ...always } = site[lang].path;
    return [...Object.values(always), ...(posts.length > 0 ? [allPosts] : [])];
  });
  const urls = [
    ...pages.map((path) => ({ path, date: undefined })),
    ...posts.map(({ path, data }) => ({ path, date: data.updated ?? data.date })),
  ].map(
    ({ path, date }) =>
      `<url><loc>${escapeXml(fullUrl(path))}</loc>` +
      `${date ? `<lastmod>${isoDate(date)}</lastmod>` : ''}</url>`,
  );
  return xmlResponse(
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>`,
  );
};
