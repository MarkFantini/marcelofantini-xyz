import assert from 'node:assert/strict';
import { test } from 'node:test';
import { URL } from 'node:url';

import { createMarkdownProcessor } from '@astrojs/markdown-remark';

import { markdownOptions } from '../src/lib/markdown.mjs';

const processor = await createMarkdownProcessor(markdownOptions);
/** @param {string} markdown @param {string} [file] */
const html = async (markdown, file = '/posts/a/pt.md') =>
  (await processor.render(markdown, { fileURL: new URL(`file://${file}`) })).code;

const REF = (id, n = id) =>
  `<a class="note-ref" id="fnref-${id}" href="#fn-${id}" aria-label="Nota ${n}">${n}</a>`;
const NOTE = (id, body, subject = '', n = id) =>
  `<div class="side-note" id="fn-${id}" role="note" aria-label="Nota ${n}">` +
  `<p class="note-tab"><a class="note-back" href="#fnref-${id}" aria-label="Voltar ao texto da nota ${n}">${n}</a>` +
  `${subject && `<span>${subject}</span>`}</p>${body}</div>`;

test('a note goes right after its number, inside the paragraph', async () => {
  assert.equal(
    await html('Um.[^1] Dois.\n\n[^1]: A nota.'),
    `<div class="p" role="paragraph">Um.${REF(1)}${NOTE(1, '<p>A nota.</p>')} Dois.</div>\n`,
  );
});

test('several notes in a paragraph keep their order, each after its number', async () => {
  const [one, two, three] = [1, 2, 3].map((n) => REF(n) + NOTE(n, `<p>N${n}.</p>`));
  const notes = '\n\n[^1]: N1.\n\n[^2]: N2.\n\n[^3]: N3.';
  assert.equal(
    (await html(`Um,[^1] dois[^2] e três.[^3]${notes}`)).trim(),
    `<div class="p" role="paragraph">Um,${one} dois${two} e três.${three}</div>`,
  );
  const item = await html(`- Um,[^1] dois[^2] e três.[^3]${notes}`);
  assert.ok(item.includes(`Um,${one} dois${two} e três.${three}</div>`));
});

test('two notes in the same emphasis or after a formula keep their order', async () => {
  for (const text of ['Um *a[^1] b[^2]* c.', 'Seja $n$[^1][^2] c.', '## T *a[^1] b[^2]*']) {
    const code = await html(`${text}\n\n[^1]: N.\n\n[^2]: M.`);
    const [one, two] = [code.indexOf('id="fn-1"'), code.indexOf('id="fn-2"')];
    assert.ok(one > 0 && one < two, text);
  }
});

test('the name of a note may have accents', async () => {
  assert.ok((await html('Um.[^citação]\n\n[^citação]: N.')).includes(NOTE(1, '<p>N.</p>')));
});

test('a full stop and a note number stay with the formula before them', async () => {
  const code = await html('Seja $n$.[^1] E $m$ também, com $a = b$.\n\n[^1]: N.');
  assert.match(code, /<span class="together"><span class="katex">/);
  assert.ok(
    code.includes(`</span>.${REF(1)}</span>${NOTE(1, '<p>N.</p>')} E <span class="katex">`),
  );
  assert.equal(code.match(/together/g)?.length, 1);
});

test('a first paragraph only in bold is the subject', async () => {
  const code = await html(
    'Um.[^1]\n\n[^1]: **A tabuleta**\n\n    Texto da nota.\n\n    Mais *texto*.',
  );
  assert.ok(
    code.includes(NOTE(1, '<p>Texto da nota.</p><p>Mais <em>texto</em>.</p>', 'A tabuleta')),
  );
  // Bold inside a longer paragraph is only bold.
  assert.match(
    await html('Um.[^1]\n\n[^1]: **Forte** e mais.'),
    /<\/a><\/p><p><strong>Forte<\/strong> e mais\.<\/p>/,
  );
});

test('a note may hold paragraphs, lists, code, tables and formulas', async () => {
  const code = await html(
    'Um.[^1]\n\n[^1]: Texto.\n\n    - a\n    - b\n\n    ```js\n    x\n    ```\n\n    $$\n    y\n    $$\n\n    | a |\n    | - |\n    | 1 |\n',
  );
  const note = code.slice(code.indexOf('<div class="side-note"'));
  for (const part of ['<ul>', '<pre', 'katex-display', '<table>']) assert.ok(note.includes(part));
  assert.doesNotMatch(code, /<p>[^]*?<div class="side-note"[^]*?<\/p>\s*$/);
});

test('notes in lists and quotes stay there; in titles and tables they go right after', async () => {
  assert.match(
    await html('- a[^1]\n- b\n\n[^1]: N.'),
    /<li><div class="p" role="paragraph">a<a [^>]*>1<\/a><div class="side-note"[^]*<\/li>\s*<li>b<\/li>/,
  );
  assert.match(
    await html('> a[^1]\n\n[^1]: N.'),
    /<blockquote>\s*<div class="p" role="paragraph">a<a [^>]*>1<\/a><div class="side-note"/,
  );
  assert.match(
    await html('## Título[^1]\n\n[^1]: N.'),
    /<h2[^>]*>Título<a [^>]*>1<\/a><\/h2><div class="side-note"/,
  );
  assert.match(
    await html('| a[^1] | b[^2] |\n| - | - |\n| 1 | 2 |\n\n[^1]: N.\n\n[^2]: M.'),
    /<\/table><\/div><div class="side-note" id="fn-1"[^]*<div class="side-note" id="fn-2"/,
  );
});

test('a note marked inside emphasis stands outside it', async () => {
  assert.match(
    await html('Um *dois[^1]* três.\n\n[^1]: N.'),
    /<em>dois<a [^>]*>1<\/a><\/em><div class="side-note"[^]*<\/div> três\.<\/div>/,
  );
});

test('a note mentioned twice is repeated, with ids of its own', async () => {
  const code = await html('Um.[^1]\n\nDois.[^1]\n\n[^1]: N.');
  assert.ok(code.includes(REF(1) + NOTE(1, '<p>N.</p>')));
  assert.ok(code.includes(REF('1-2', 1) + NOTE('1-2', '<p>N.</p>', '', 1)));
});

test('names are in the language of the post, and no list is left at the end', async () => {
  const code = await html('One.[^a]\n\n[^a]: N.', '/posts/a/en.md');
  assert.match(code, /aria-label="Note 1"/);
  assert.match(code, /aria-label="Back to the text of note 1"/);
  assert.doesNotMatch(code, /footnotes|<section|<sup/);
});

test('an image alone in its paragraph is a figure, with caption and note', async () => {
  assert.equal(
    await html('![Um gato](/gato.png)'),
    '<figure><img src="/gato.png" alt="Um gato"></figure>',
  );
  assert.equal(
    await html('![Um gato](/gato.png)\n*O gato em **casa**.*'),
    '<figure><img src="/gato.png" alt="Um gato">' +
      '<figcaption>O gato em <strong>casa</strong>.</figcaption></figure>',
  );
  assert.equal(
    (await html('![Um gato](/gato.png)[^1]\n*Legenda.*\n\n[^1]: N.')).trim(),
    `<figure><div class="image-refs">${REF(1)}</div>${NOTE(1, '<p>N.</p>')}` +
      '<img src="/gato.png" alt="Um gato">' +
      '<figcaption>Legenda.</figcaption></figure>',
  );
  // A note after the caption belongs to the caption.
  assert.match(
    await html('![Um gato](/gato.png)\n*Legenda.*[^1]\n\n[^1]: N.'),
    /<figcaption>Legenda\.<a [^>]*>1<\/a><div class="side-note"/,
  );
  assert.match(await html('![Um gato](/gato.png) no meio do texto.'), /^<p><img/);
});

test('what would be lost or shown wrong stops the build', async () => {
  await assert.rejects(html('Um.[^1]'), /note \[\^1\] has no text .*pt\.md/);
  await assert.rejects(html('Um.\n\n[^1]: N.'), /No text points to the note \[\^1\]/);
  await assert.rejects(html('Um.[^1]\n\n[^1]: N.[^2]\n\n[^2]: M.'), /another note inside/);
  await assert.rejects(html('Um.[^1]\n\n[^1]: ![a](/a.png)'), /an image inside/);
  await assert.rejects(html('![a](https://example.com/a.png)'), /is on another site/);
  await assert.rejects(html('![a][b]\n\n[b]: https://example.com/a.png'), /is on another site/);
  // Of two addresses with the same name, Markdown uses the first.
  const [far, near] = ['[b]: https://example.com/a.png', '[b]: /a.png'];
  await assert.rejects(html(`![a][b]\n\n${far}\n\n${near}`), /is on another site/);
  assert.match(await html(`![a][b]\n\n${near}\n\n${far}`), /<img src="\/a\.png"/);
  await assert.rejects(html('Um.[^1]\n\n[^1]: N.\n\n[^1]: M.'), /Two notes are called \[\^1\]/);
  assert.match(await html('Escreva `[^1]` assim.'), /<code>\[\^1\]<\/code>/);
});
