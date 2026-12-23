// Builds the site as Cloudflare does and reads the result.
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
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

/** @param {string | undefined} branch value of WORKERS_CI_BRANCH, or undefined for a local build */
async function build(branch) {
  const outDir = await mkdtemp(path.join(tmpdir(), 'site-'));
  const env = { ...process.env, WORKERS_CI_BRANCH: branch };
  if (branch === undefined) delete env.WORKERS_CI_BRANCH;
  await run(process.execPath, ['node_modules/astro/bin/astro.mjs', 'build', '--outDir', outDir], {
    cwd: root,
    env,
  });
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

let preview;
// The preview comes first on purpose: what it leaves in Astro's cache must not reach the next builds.
before(async () => {
  preview = await build('feat/any-branch');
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
});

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
  });
}
