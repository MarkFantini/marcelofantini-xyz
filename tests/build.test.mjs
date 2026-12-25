// Builds the site as Cloudflare does and reads the result.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import process from 'node:process';
import { after, before, describe, test } from 'node:test';
import { promisify } from 'node:util';

const run = promisify(execFile);
const root = path.resolve(import.meta.dirname, '..');
const examples = path.join(root, 'src/content/examples');
const TEXT = /\.(html|css|js|xml|txt|json|svg)$/;

/**
 * @param {string | undefined} branch value of WORKERS_CI_BRANCH, or undefined for a local build
 * @param {string[]} options
 */
async function build(branch, ...options) {
  const outDir = await mkdtemp(path.join(tmpdir(), 'site-'));
  const env = { ...process.env, WORKERS_CI_BRANCH: branch };
  if (branch === undefined) delete env.WORKERS_CI_BRANCH;
  await run(
    process.execPath,
    ['node_modules/astro/bin/astro.mjs', 'build', '--outDir', outDir, ...options],
    {
      cwd: root,
      env,
    },
  );
  const files = await readdir(outDir, { recursive: true });
  const read = (file) => readFile(path.join(outDir, file), 'utf8');
  const text = (await Promise.all(files.filter((f) => TEXT.test(f)).map(read))).join('\n');
  return { files, read, text, clean: () => rm(outDir, { recursive: true }) };
}

const slugs = await readdir(examples);
const pictures = (await readdir(examples, { recursive: true })).filter((file) =>
  /\.(jpe?g|png|webp|avif|svg)$/.test(file),
);
// Every file of an example, by the body of the text: it must not leak even without its address.
const sentences = await Promise.all(
  (await readdir(examples, { recursive: true }))
    .filter((file) => file.endsWith('.md'))
    .map(async (file) => {
      const body = (await readFile(path.join(examples, file), 'utf8')).split(/^---$/m)[2];
      return body
        .trim()
        .split(/[$`[\n]/)[0]
        .trim();
    }),
);

const posts = path.join(root, 'src/content/posts');
const hasPosts = existsSync(posts);
/** What a preview shows: the examples and the real posts. */
const allSlugs = [...slugs, ...(hasPosts ? await readdir(posts) : [])];

let preview;
// The preview comes first on purpose: what it leaves in Astro's cache must not reach the next builds.
before(async () => {
  // Fresh, because the cache does not notice changes in the Markdown plugins.
  preview = await build('feat/any-branch', '--force');
});
after(() => preview.clean());

describe('preview of a branch', () => {
  test('has a page for every example, marked and out of search engines', async () => {
    for (const slug of slugs) {
      const pages = preview.files.filter((f) => f.endsWith(path.join(slug, 'index.html')));
      assert.ok(pages.length > 0, slug);
      for (const page of pages) {
        const html = await preview.read(page);
        assert.match(html, /class="post-example"/, page);
        assert.match(html, /<meta name="robots" content="noindex">/, page);
      }
    }
    for (const sentence of sentences) assert.ok(preview.text.includes(sentence), sentence);
  });

  test('renders formulas at build time, with no script for them', async () => {
    const html = await preview.read('pt/raiz-quadrada/index.html');
    assert.match(html, /class="katex-html"/);
    assert.match(html, /<math /);
    assert.doesNotMatch(html, /katex-error|<script[^>]*src=/);
    assert.match(html, /<link rel="stylesheet" href="[^"]*katex[^"]*\.css">/);
  });

  test('loads the formula style only where there is a formula', async () => {
    const html = await preview.read('en/only-in-english/index.html');
    assert.doesNotMatch(html, /katex/);
  });

  test('lists a post without translation in both languages, with a mark', async () => {
    const pt = await preview.read('pt/index.html');
    assert.match(pt, /href="\/en\/only-in-english\/"/);
    assert.match(pt, /28 nov\. 2026<\/time>\s*, em inglês/);
    const en = await preview.read('en/index.html');
    assert.match(en, /10 Dec 2026<\/time>\s*, in Portuguese/);
    assert.ok(!preview.files.includes(path.join('pt', 'only-in-english', 'index.html')));
  });

  test('gives every id on the home page a single owner', async () => {
    const pt = await preview.read('pt/index.html');
    const ids = [...pt.matchAll(/ id="([^"]+)"/g)].map(([, id]) => id);
    assert.ok(ids.some((id) => id.startsWith('nota-com-formula-')));
    assert.deepEqual(ids, [...new Set(ids)]);
    for (const [, target] of pt.matchAll(/<a [^>]*href="#([^"]+)"/g))
      assert.ok(ids.includes(target), target);
  });

  test('leaves HTML shown as code in a note as it was written', async () => {
    assert.match(await preview.read('pt/index.html'), /<code>&#x3C;a href="#topo"><\/code>/);
  });

  test('shows only the five newest notes on the home page', async () => {
    const pt = await preview.read('pt/index.html');
    assert.equal(pt.match(/<li class="note"/g)?.length, 5);
    assert.doesNotMatch(pt, /nota-antiga/);
  });

  test('says how finished an article is, in words, with the date of its last review', async () => {
    const marks = {
      'pt/titulo-longo': ['idea', 'Estado do texto: Ideia'],
      'pt/notas-laterais': [
        'developing',
        'Estado do texto: Em desenvolvimento, revisto em 21 dez. 2026',
      ],
      'en/only-in-english': ['developing', 'State of the text: In progress, revised 14 Dec 2026'],
      'pt/raiz-quadrada': ['settled', 'Estado do texto: Consolidado, revisto em 22 dez. 2026'],
      'en/raiz-quadrada': ['settled', 'State of the text: Settled, revised 22 Dec 2026'],
    };
    const drawings = new Map();
    for (const [page, [state, words]] of Object.entries(marks)) {
      const html = await preview.read(`${page}/index.html`);
      const found = [...html.matchAll(/<p class="maturity" data-maturity="(\w+)".*?<\/p>/gs)];
      assert.equal(found.length, 1, page);
      const [[mark, maturity]] = found;
      assert.equal(maturity, state, page);
      assert.ok(html.indexOf('</h1>') < html.indexOf(mark), page);
      const [svg] = mark.match(/<svg[^>]*aria-hidden="true".*?<\/svg>/s);
      drawings.set(state, svg);
      const between = [...mark.matchAll(/>([^<]+)/g)].map(([, part]) => part);
      const text = between.join('').replace(/\s+/g, ' ').trim();
      assert.equal(text, words, page);
      // The review date is not repeated above the title.
      assert.doesNotMatch(html.slice(0, html.indexOf('<h1')), /revisto em|revised/, page);
    }
    assert.equal(new Set(drawings.values()).size, 3);
  });

  test('puts no maturity on notes or in lists', async () => {
    for (const page of ['pt/nota-longa', 'en/nota-so-texto', 'pt', 'en', 'pt/posts', 'en/posts'])
      assert.doesNotMatch(await preview.read(`${page}/index.html`), /data-maturity/, page);
  });

  test('lists every post of each language once, by year', async () => {
    for (const lang of ['pt', 'en']) {
      const html = await preview.read(`${lang}/posts/index.html`);
      const linked = [...html.matchAll(/<li.*?<a href="\/\w\w\/([^"/]+)\/"/gs)].map(([, s]) => s);
      assert.deepEqual(linked.sort(), [...allSlugs].sort(), lang);
      assert.match(html, /<h2[^>]*>2026<\/h2>/);
      assert.match(html, /<meta name="robots" content="noindex">/);
    }
  });

  test('has a feed for each language with every post', async () => {
    for (const lang of ['pt', 'en']) {
      const feed = await preview.read(`${lang}/rss.xml`);
      assert.equal(feed.match(/<item>/g)?.length, allSlugs.length, lang);
      assert.doesNotMatch(feed, /katex|\[\^/);
    }
    const pt = await preview.read('pt/rss.xml');
    const [, published] = pt.match(/<title>Nota, 21 dez\. 2026.*?<pubDate>(.*?)</s) ?? [];
    for (const timeZone of ['America/Sao_Paulo', 'America/Los_Angeles', 'Asia/Tokyo']) {
      const day = new Date(published).toLocaleDateString('en', { timeZone, day: 'numeric' });
      assert.equal(day, '21', timeZone);
    }
    assert.match(pt, /<title>Note, 15 Dec 2026 \(em inglês, exemplo\)<\/title>/);
  });

  test('links to the other language only when the page exists', async () => {
    const both = await preview.read('pt/raiz-quadrada/index.html');
    assert.match(both, /hreflang="pt-BR" href="[^"]*\/pt\/raiz-quadrada\/"/);
    assert.match(both, /hreflang="en" href="[^"]*\/en\/raiz-quadrada\/"/);
    const single = await preview.read('en/only-in-english/index.html');
    assert.doesNotMatch(single, /<link rel="alternate" hreflang|og:locale:alternate/);
  });

  test('opens in English for who asks for no language', async () => {
    const rules = (await preview.read('_redirects')).split('\n').filter((l) => /^[^#]/.test(l));
    assert.deepEqual(rules, ['/ /en/ 302']);
    for (const page of ['pt/index.html', 'en/index.html']) {
      const html = await preview.read(page);
      assert.match(html, /hreflang="x-default" href="https:\/\/marcelofantini\.xyz\/en\/"/, page);
    }
    const home = await preview.read('en/index.html');
    assert.match(home, /class="site-lang" href="\/pt\/"[^>]*>\s*Português/);
    const missing = await preview.read('404.html');
    assert.match(missing, /<html lang="en"/);
    assert.match(missing, /<h1[^>]*>This page does not exist/);
  });

  test('describes a post to who shares it, without formulas or notes', async () => {
    const article = await preview.read('pt/raiz-quadrada/index.html');
    assert.match(article, /property="og:type" content="article"/);
    assert.match(article, /property="og:description" content="Um algoritmo antigo[^"<$]*"/);
    const note = await preview.read('pt/nota-so-texto/index.html');
    assert.match(note, /property="og:description" content="[^"]*não precisa de título\."/);
    const formula = await preview.read('pt/nota-com-formula/index.html');
    assert.doesNotMatch(formula, /og:description|name="description"/);
  });
});

/**
 * Every address of the site, in links, feeds and the sitemap, must lead to a file of the build.
 * @param {Awaited<ReturnType<typeof build>>} site
 */
async function checkAddresses({ files, read }) {
  const origin = 'https://marcelofantini.xyz';
  for (const file of files.filter((f) => /\.(html|xml)$/.test(f))) {
    const text = await read(file);
    const address = `/${file
      .split(path.sep)
      .join('/')
      .replace(/index\.html$/, '')}`;
    if (file.endsWith('index.html')) {
      assert.ok(text.includes(`<link rel="canonical" href="${origin}${address}">`), file);
    }
    const found = [
      ...text.matchAll(/ (?:href|content)="([^"#]+)"/g),
      ...text.matchAll(/<(?:loc|link|guid[^>]*)>([^<]+)</g),
    ].map(([, url]) => url.replace(origin, ''));
    for (const url of found.filter((u) => u.startsWith('/'))) {
      const target = path.join(...url.split('/'), url.endsWith('/') ? 'index.html' : '');
      assert.ok(files.includes(target), `${url} in ${file}`);
    }
  }
}

test('every address in the preview exists', () => checkAddresses(preview));

for (const [name, branch] of [
  ['public site (main)', 'main'],
  ['local build', undefined],
]) {
  test(`${name} has no example at all`, async (t) => {
    const site = await build(branch);
    t.after(site.clean);
    assert.ok(site.files.includes(path.join('pt', 'index.html')));
    for (const slug of slugs) {
      assert.ok(!site.files.some((f) => f.split(path.sep).includes(slug)), slug);
      assert.ok(!site.text.includes(slug), slug);
    }
    for (const sentence of sentences) assert.ok(!site.text.includes(sentence), sentence);
    for (const picture of pictures) {
      const { name } = path.parse(picture);
      assert.ok(!site.files.some((f) => path.basename(f).startsWith(name)), picture);
    }
    assert.doesNotMatch(site.text, /class="post-example"/);
    if (!hasPosts) assert.doesNotMatch(site.text, /data-maturity/);
    await checkAddresses(site);
  });

  // Holds until the first post in src/content/posts/.
  test(`${name} has no list or feed while there are no posts`, { skip: hasPosts }, async (t) => {
    const site = await build(branch);
    t.after(site.clean);
    assert.ok(!site.files.some((f) => /rss\.xml$|posts/.test(f)));
    assert.doesNotMatch(site.text, /rss|\/posts\//);
    assert.equal((await site.read('sitemap.xml')).match(/<loc>/g)?.length, 4);
  });
}
