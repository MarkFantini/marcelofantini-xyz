// @ts-check
// Plain text for places that cannot show formulas or notes: the feed, search engines, shared links.
// It is used only when a post has no `summary` of its own.

/** @typedef {import('./markdown.mjs').Node} Node */

const MAX_LENGTH = 200;
/** A shorter piece of a cut paragraph says nothing: "The sum of the…". */
const MIN_CUT_LENGTH = 40;

/** @param {Node} node @param {string} name */
const hasClass = (node, name) => {
  const classes = node.properties?.className;
  return Array.isArray(classes) && classes.includes(name);
};

/** @param {Node} node */
const isNoteNumber = (node) => node.properties?.dataFootnoteRef !== undefined;

/** HTML written in the Markdown is still raw text here. @param {Node} node */
const isBreak = (node) =>
  node.tagName === 'br' || (node.type === 'raw' && /^<br\b/i.test(node.value ?? ''));

/** A picture, linked or not. @param {Node} [node] */
const isImage = (node) => (node?.tagName === 'a' ? node.children?.[0] : node)?.tagName === 'img';

/** Only pictures and their caption in italics. @param {Node} paragraph */
function isPicture({ children = [] }) {
  const nodes = children.filter(
    (node) =>
      !(node.type === 'text' && !node.value?.trim()) &&
      !isBreak(node) &&
      !node.children?.some(isNoteNumber),
  );
  const [caption, ...more] = nodes.filter((node) => !isImage(node));
  return isImage(nodes[0]) && (!caption || caption.tagName === 'em') && !more.length;
}

/**
 * A paragraph as plain text, without note numbers. It ends with "…" before the first formula, at
 * the maximum length, or where a colon announces something that is not here.
 * @param {Node} paragraph
 */
function plainText(paragraph) {
  let text = '';
  /** Returns false at a formula, to stop there. @param {Node} node @returns {boolean} */
  const add = (node) => {
    if (hasClass(node, 'katex')) return false;
    if (node.type === 'text') text += node.value ?? '';
    if (isBreak(node)) text += ' ';
    return isNoteNumber(node) || (node.children ?? []).every(add);
  };
  let complete = add(paragraph);
  text = text.replace(/\s+/g, ' ').trim();
  if (text.length > MAX_LENGTH) {
    text = text.slice(0, MAX_LENGTH).replace(/\s+\S*$/, '');
    complete = false;
  }
  if (complete && !text.endsWith(':')) return text;
  text = text.replace(/[\s.,;:([]+$/, '');
  return text.length < MIN_CUT_LENGTH ? '' : `${text}…`;
}

/**
 * Leaves the first paragraph of text in the `excerpt` field of the processed post, empty when
 * nothing is left of it. Runs after rehype-katex and before the notes move into the text.
 */
export function excerpt() {
  /** @param {Node} tree @param {{ data: { astro?: { frontmatter?: Record<string, unknown> } } }} file */
  return (tree, file) => {
    const fields = file.data.astro?.frontmatter;
    const first = tree.children?.find((node) => node.tagName === 'p' && !isPicture(node));
    if (fields) fields.excerpt = first ? plainText(first) : '';
  };
}
