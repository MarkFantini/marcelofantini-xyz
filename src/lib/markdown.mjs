// @ts-check
// Markdown chain of the posts. Formulas become HTML and MathML at build time, so readers download
// no script for them.
import rehypeKatex from 'rehype-katex';
import remarkMath from 'remark-math';

/** @typedef {{ path?: string, messages: { source?: string, line?: number, reason: string, cause?: unknown }[] }} File */
/** @typedef {{ type: string, tagName?: string, properties?: Record<string, unknown>, children?: Node[] }} Node */

const LABELS = {
  pt: { table: 'Tabela', math: 'Fórmula' },
  en: { table: 'Table', math: 'Formula' },
};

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
 * Wide tables and formulas scroll inside their own space, so the page never scrolls sideways.
 * The box can be focused, for people who scroll with the keyboard.
 */
function scrollableBlocks() {
  /** @param {Node} tree @param {File} file */
  return (tree, file) => {
    const labels = /en\.mdx?$/.test(file.path ?? '') ? LABELS.en : LABELS.pt;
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
  remarkPlugins: [remarkMath],
  rehypePlugins: [rehypeKatex, failOnMathError, scrollableBlocks],
};
