import assert from 'node:assert/strict';
import { test } from 'node:test';
import { URL } from 'node:url';

import { createMarkdownProcessor } from '@astrojs/markdown-remark';

import { markdownOptions } from '../src/lib/markdown.mjs';

const processor = await createMarkdownProcessor(markdownOptions);
/** @param {string} markdown */
async function excerpt(markdown) {
  const fileURL = new URL('file:///posts/a/pt.md');
  const { metadata } = await processor.render(markdown, { fileURL, frontmatter: {} });
  return metadata.frontmatter.excerpt;
}

test('is the first paragraph, without marks or note numbers', async () => {
  const text = await excerpt(
    '## Título\n\nUm *texto* com [link](https://example.com), `código <b>`[^1] e\nfim.\n\nOutro.\n\n[^1]: Nota.',
  );
  assert.equal(text, 'Um texto com link, código <b> e fim.');
});

test('skips a picture and its caption', async () => {
  for (const picture of [
    '![Torre](torre.jpg)',
    '![Torre](torre.jpg)\n_Legenda._',
    '![Torre](torre.jpg)[^1]\n_Legenda._',
    '[![Torre](torre.jpg)](https://example.com)',
    '[![Torre](torre.jpg)](https://example.com)\n_Legenda._',
    '![Torre](torre.jpg)\n![Praia](praia.jpg)',
    '![Torre](torre.jpg)\n![Praia](praia.jpg)\n_Legenda._',
  ]) {
    const text = await excerpt(`${picture}\n\nO texto da nota.[^1]\n\n[^1]: N.`);
    assert.equal(text, 'O texto da nota.', picture);
  }
});

test('keeps a paragraph that only starts with a picture', async () => {
  assert.equal(await excerpt('![Ícone](i.png) Texto da nota.\n\nOutro.'), 'Texto da nota.');
  assert.equal(await excerpt('![Ícone](i.png) *Texto* da nota.\n\nOutro.'), 'Texto da nota.');
});

test('keeps a paragraph that starts with words in italics', async () => {
  assert.equal(await excerpt('*Texto* ![Ícone](i.png)\n\nOutro.'), 'Texto');
});

test('a line break separates words, also when written as HTML', async () => {
  for (const br of ['  \n', '<br>', '<br />', '<BR/>']) {
    assert.equal(
      await excerpt(`Uma linha.${br}Outra <b>linha</b>.`),
      'Uma linha. Outra linha.',
      br,
    );
  }
});

test('stops before the first formula', async () => {
  const start = 'Este começo tem letras bastantes para dizer algo';
  assert.equal(await excerpt(`${start}, $n^2$, e segue. E $x$ não.`), `${start}…`);
  assert.equal(await excerpt(`${start} **com $x$ dentro** e mais.`), `${start} com…`);
  assert.equal(await excerpt(`${start}:\n\n$$\nx\n$$`), `${start}…`);
});

test('is cut between words when long', async () => {
  const text = await excerpt('palavra '.repeat(60));
  assert.ok(text.length <= 201, String(text.length));
  assert.match(text, /palavra…$/);
});

test('is empty when nothing useful is left', async () => {
  assert.equal(await excerpt('- item'), '');
  assert.equal(await excerpt('$x$ é um número.'), '');
  assert.equal(await excerpt('A soma dos $n$ primeiros ímpares.'), '');
});
