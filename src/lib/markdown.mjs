// @ts-check
// Markdown chain of the posts. Formulas become HTML and MathML at build time, so readers download
// no script for them.
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';

import { checkNotes, figures, markBareLinks, sideNotes } from './side-notes.mjs';
import { excerpt } from './summary.mjs';

/** @typedef {{ path?: string, messages: { source?: string, line?: number, reason: string, cause?: unknown }[] }} File */
/** @typedef {{ type: string, value?: string, tagName?: string, properties?: Record<string, unknown>, children?: Node[] }} Node */

const LABELS = {
  pt: {
    table: 'Tabela',
    math: 'Fórmula',
    note: 'Nota',
    back: 'Voltar ao texto da nota',
  },
  en: { table: 'Table', math: 'Formula', note: 'Note', back: 'Back to the text of note' },
};

/**
 * "R$ 5 a R$ 10" would silently become a formula. Stop the build on what looks like money: a letter
 * right before the dollar sign, or a space right inside it. Runs right after remark-math.
 */
function failOnMoney() {
  /** @param {Node} tree @param {File} file */
  return (tree, file) => {
    /** @param {Node} node */
    const visit = (node) => {
      node.children?.forEach((child, i, siblings) => {
        const before = siblings[i - 1];
        const afterLetter = before?.type === 'text' && /\p{L}$/u.test(before.value ?? '');
        if (child.type === 'inlineMath' && (afterLetter || /^\s|\s$/.test(child.value ?? ''))) {
          throw new Error(
            `"$${child.value}$" in ${file.path} became a formula. If it is money, write \\$ instead ` +
              'of $. If it is a formula, take out the spaces inside the $ and the letter before it.',
          );
        }
        visit(child);
      });
    };
    visit(tree);
  };
}

/**
 * A formula KaTeX cannot read would be published as red source text. Stop the build instead.
 * Runs right after rehype-katex, which only leaves a message.
 */
function failOnMathError() {
  /** @param {unknown} _tree @param {File} file */
  return (_tree, file) => {
    const error = file.messages.find((message) => message.source === 'rehype-katex');
    if (error) {
      const line = error.line ? `:${error.line}` : '';
      throw new Error(`Invalid formula in ${file.path}${line}: ${error.cause ?? error.reason}`);
    }
  };
}

/**
 * A line may break after a formula, which would leave the full stop, or the number of a note, alone
 * at the start of the next one. Keeps them together. A formula long enough to break is left as is.
 */
function keepTogether() {
  /** @param {Node} node @param {string} name @returns {Node[]} */
  const findAll = (node, name) => {
    const classes = node.properties?.className;
    const found = Array.isArray(classes) && classes.includes(name) ? [node] : [];
    return [...found, ...(node.children ?? []).flatMap((child) => findAll(child, name))];
  };
  /** @param {Node} node */
  const visit = (node) => {
    const classes = node.properties?.className;
    if (!node.children || (Array.isArray(classes) && classes.includes('katex-display'))) return;
    /** @type {Node[]} */
    const children = [];
    const rest = [...node.children];
    for (let child = rest.shift(); child; child = rest.shift()) {
      const isMath =
        findAll(child, 'katex')[0] === child && findAll(child, 'katex-base').length === 1;
      if (!isMath) {
        visit(child);
        children.push(child);
        continue;
      }
      const group = [child];
      const mark = rest[0]?.type === 'text' && rest[0].value?.match(/^[.,;:!?)\]”’]+/)?.[0];
      if (mark) {
        group.push({ type: 'text', value: mark });
        rest[0] = { ...rest[0], value: rest[0].value?.slice(mark.length) };
        if (!rest[0].value) rest.shift();
      }
      while (rest[0]?.tagName === 'sup') group.push(/** @type {Node} */ (rest.shift()));
      children.push(
        group.length === 1
          ? child
          : {
              type: 'element',
              tagName: 'span',
              properties: { className: ['together'] },
              children: group,
            },
      );
    }
    node.children = children;
  };
  return visit;
}

/** @param {{ path?: string }} file */
const labelsOf = (file) => (/en\.mdx?$/.test(file.path ?? '') ? LABELS.en : LABELS.pt);

/**
 * Wide tables and formulas scroll inside their own space, so the page never scrolls sideways.
 * The box can be focused, for people who scroll with the keyboard.
 */
function scrollableBlocks() {
  /** @param {Node} tree @param {File} file */
  return (tree, file) => {
    const labels = labelsOf(file);
    /** @param {Node} node */
    const visit = (node) => {
      node.children = node.children?.map((child) => {
        const classes = child.properties?.className;
        const isMath = Array.isArray(classes) && classes.includes('katex-display');
        if (child.tagName !== 'table' && !isMath) {
          visit(child);
          return child;
        }
        return {
          type: 'element',
          tagName: isMath ? 'span' : 'div',
          properties: {
            className: ['scroll'],
            tabIndex: 0,
            role: 'region',
            ariaLabel: isMath ? labels.math : labels.table,
          },
          children: [child],
        };
      });
    };
    visit(tree);
  };
}

/** Options of `unified()` from `@astrojs/markdown-remark`. */
export const markdownOptions = {
  remarkPlugins: [remarkMath, failOnMoney, checkNotes],
  rehypePlugins: [
    rehypeKatex,
    failOnMathError,
    excerpt,
    keepTogether,
    () => sideNotes(labelsOf),
    figures,
    markBareLinks,
    scrollableBlocks,
  ],
};
