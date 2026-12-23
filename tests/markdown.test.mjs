import assert from 'node:assert/strict';
import { test } from 'node:test';
import { URL } from 'node:url';

import { createMarkdownProcessor } from '@astrojs/markdown-remark';

import { markdownOptions } from '../src/lib/markdown.mjs';

const processor = await createMarkdownProcessor(markdownOptions);
/** @param {string} markdown @param {string} [file] */
const html = async (markdown, file = '/posts/a/pt.md') =>
  (await processor.render(markdown, { fileURL: new URL(`file://${file}`) })).code;

test('a formula that KaTeX cannot read stops the build', async () => {
  await assert.rejects(html('Texto $\\frac{1$ e mais.'), /Invalid formula in .*pt\.md/);
});

test('wide tables and formulas scroll by themselves, named in the language of the post', async () => {
  const markdown = '| a |\n| - |\n| 1 |\n\n$$\nx\n$$\n';
  const pt = await html(markdown);
  assert.match(pt, /<div class="scroll" tabindex="0" role="region" aria-label="Tabela"><table>/);
  assert.match(pt, /<span class="scroll" tabindex="0" role="region" aria-label="Fórmula">/);
  const en = await html(markdown, '/posts/a/en.md');
  assert.match(en, /aria-label="Table"/);
  assert.match(en, /aria-label="Formula"/);
});

test('money is never taken for a formula', async () => {
  for (const text of [
    'De R$ 5 a R$ 10.',
    'De R$5 a R$10.',
    'De US$5 a US$10.',
    'From $5 to $10.',
  ]) {
    await assert.rejects(html(text), /became a formula/, text);
  }
  assert.doesNotMatch(await html('De R\\$ 5 a R\\$ 10. Só um R$ 7 também vale.'), /katex/);
  assert.match(await html('Seja ($x$) e **$y$**, com $ z $.'), /katex/);
});

test('footnotes are named in the language of the post', async () => {
  const markdown = 'Texto.[^1]\n\n[^1]: Nota.\n';
  const pt = await html(markdown);
  assert.match(pt, />Notas de rodapé<\/h2>/);
  assert.match(pt, /aria-label="Voltar à referência 1"/);
  const en = await html(markdown, '/posts/a/en.md');
  assert.match(en, />Footnotes<\/h2>/);
  assert.match(en, /aria-label="Back to reference 1"/);
});
