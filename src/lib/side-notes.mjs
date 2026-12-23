// @ts-check
// Side notes and figures, written as standard Markdown. The admin of the site writes the same format,
// so a change here has to be made there too.
//
//   The method is described by Heron.[^1]
//
//   ![What the image shows](picture.jpg)[^2]
//   *Caption, in italics right under the image.*
//
//   [^1]: **Subject, optional: a first paragraph only in bold**
//
//       Text of the note.

/** @typedef {{ path?: string }} File */
/** @typedef {{ type: string, value?: string, tagName?: string, identifier?: string, url?: string, properties?: Record<string, unknown>, children?: Node[] }} Node */

/** @type {(tagName: string, properties: Record<string, unknown>, children: Node[]) => Node} */
const element = (tagName, properties, children) => ({
  type: 'element',
  tagName,
  properties,
  children,
});

/** @param {Node} node */
const isBlank = (node) => node.type === 'text' && !node.value?.trim();

/** @param {Node | undefined} node @param {string} name */
const hasClass = (node, name) =>
  Array.isArray(node?.properties?.className) && node.properties.className.includes(name);

/** A paragraph with a note is a `div` with the class `p`. @param {Node} node */
const isParagraph = (node) => node.tagName === 'p' || hasClass(node, 'p');

/**
 * Stops the build on what would be lost or shown wrong without a warning. Runs on the Markdown tree.
 */
export function checkNotes() {
  /** @param {Node} tree @param {File} file */
  return (tree, file) => {
    /** @type {Set<string | undefined>} */
    const used = new Set();
    /** @type {string[]} */
    const defined = [];
    /** Addresses written apart, as in `![text][name]`. @type {Map<string | undefined, string>} */
    const addresses = new Map();
    /** @param {string} problem */
    const fail = (problem) => {
      throw new Error(`${problem} (in ${file.path})`);
    };
    /** @param {Node} node @param {string} [note] the note this node is in */
    const visit = (node, note) => {
      const missing = node.type === 'text' && node.value?.match(/\[\^[^\]\s]+\]/);
      if (missing) fail(`The note ${missing[0]} has no text`);
      if (node.type === 'footnoteReference') {
        if (note) fail(`The note [^${note}] has another note inside`);
        used.add(node.identifier);
      }
      if (node.type === 'image' || node.type === 'imageReference') {
        if (note) fail(`The note [^${note}] has an image inside`);
        const url = node.url ?? addresses.get(node.identifier) ?? '';
        if (/^(https?:)?\/\//.test(url)) {
          fail(`The image ${url} is on another site. Put the file beside the post`);
        }
      }
      if (node.type === 'footnoteDefinition') {
        if (defined.includes(node.identifier ?? '')) {
          fail(`Two notes are called [^${node.identifier}]`);
        }
        defined.push(node.identifier ?? '');
      }
      const inside = node.type === 'footnoteDefinition' ? node.identifier : note;
      node.children?.forEach((child) => visit(child, inside));
    };
    /** @param {Node} node */
    const collect = (node) => {
      if (node.type === 'definition' && !addresses.has(node.identifier)) {
        addresses.set(node.identifier, node.url ?? '');
      }
      node.children?.forEach(collect);
    };
    collect(tree);
    visit(tree);
    const unused = defined.find((id) => !used.has(id));
    if (unused !== undefined) fail(`No text points to the note [^${unused}]`);
  };
}

/** Elements that cannot hold a note: it goes right after them. */
const AFTER = /^(table|h[1-6])$/;

/**
 * Takes the notes from the list at the end of the text and puts each one right after its number, so
 * it can stand beside the line on wide screens and open under it on a phone.
 *
 * @param {(file: File) => { note: string, back: string }} labelsOf
 */
export function sideNotes(labelsOf) {
  /** @param {Node} tree @param {File} file */
  return (tree, file) => {
    const list = tree.children?.find((node) => hasClass(node, 'footnotes'));
    if (!list) return;
    tree.children = tree.children?.filter((node) => node !== list);
    const labels = labelsOf(file);

    /** Content of each note, by the id its number points to. @type {Map<string, Node[]>} */
    const contents = new Map();
    for (const item of list.children?.find((node) => node.tagName === 'ol')?.children ?? []) {
      if (item.tagName === 'li') {
        contents.set(String(item.properties?.id), withoutBackLinks(item).children ?? []);
      }
    }

    /** @type {Map<string, number>} */
    const seen = new Map();
    /** @param {Node} sup @returns {[Node, Node]} the number in the text and the note */
    const build = (sup) => {
      const link = /** @type {Node} */ (sup.children?.[0]);
      const number = link.children?.[0].value ?? '';
      const target = String(link.properties?.href).slice(1);
      const source = contents.get(target);
      if (!source) throw new Error(`The text of note ${number} was not found (in ${file.path})`);
      const content = globalThis.structuredClone(source).filter((node) => !isBlank(node));
      // A note mentioned twice is repeated beside the second mention.
      const time = (seen.get(target) ?? 0) + 1;
      seen.set(target, time);
      const id = time > 1 ? `${number}-${time}` : number;

      const [first] = content;
      const bold = first?.tagName === 'p' ? first.children?.filter((node) => !isBlank(node)) : [];
      const subject = bold?.length === 1 && bold[0].tagName === 'strong' ? bold[0].children : null;
      if (subject) content.shift();

      return [
        element(
          'a',
          {
            className: ['note-ref'],
            id: `fnref-${id}`,
            href: `#fn-${id}`,
            ariaLabel: `${labels.note} ${number}`,
          },
          [{ type: 'text', value: number }],
        ),
        element(
          'div',
          {
            className: ['side-note'],
            id: `fn-${id}`,
            role: 'note',
            ariaLabel: `${labels.note} ${number}`,
          },
          [
            element('p', { className: ['note-tab'] }, [
              element(
                'a',
                {
                  className: ['note-back'],
                  href: `#fnref-${id}`,
                  ariaLabel: `${labels.back} ${number}`,
                },
                [{ type: 'text', value: number }],
              ),
              ...(subject ? [element('span', {}, subject)] : []),
            ]),
            ...content,
          ],
        ),
      ];
    };

    /**
     * @param {Node} node
     * @param {{ parent: Node, child: Node }[]} trail from the root down to this node
     */
    const visit = (node, trail) => {
      for (const child of [...(node.children ?? [])]) {
        const path = [...trail, { parent: node, child }];
        if (!isNoteNumber(child)) {
          visit(child, path);
          continue;
        }
        const [ref, note] = build(child);
        node.children?.splice(node.children.indexOf(child), 1, ref);
        path[path.length - 1].child = ref;

        // The closest place that may hold a block: after a table or a title, or inside a block.
        const outside = path.findIndex((step) => AFTER.test(step.child.tagName ?? ''));
        const place =
          outside >= 0 ? path[outside] : path.findLast(({ parent }) => isParagraph(parent));
        const { parent, child: before } = place ?? path[0];
        const siblings = parent.children ?? [];
        let at = siblings.indexOf(before) + 1;
        // Other notes of the same title, table or emphasis are already there.
        while (hasClass(siblings[at], 'side-note')) at += 1;
        siblings.splice(at, 0, note);
        if (parent.tagName === 'p') {
          // A paragraph cannot hold a block in HTML: the browser would close it before the note.
          parent.tagName = 'div';
          parent.properties = { ...parent.properties, className: ['p'], role: 'paragraph' };
        }
      }
    };
    wrapListItems(tree);
    visit(tree, []);
  };
}

/** @param {Node} node */
const isNoteNumber = (node) =>
  node.tagName === 'sup' && node.children?.[0]?.properties?.dataFootnoteRef !== undefined;

const INLINE = /^(a|em|strong|del|code|span|sup|img|br|input)$/;

/**
 * The text of a short list item stands loose in the item. One with a note gets a paragraph, as in
 * long items: beside a loose float, Safari draws the mark of the item over the text.
 *
 * @param {Node} node
 */
function wrapListItems(node) {
  node.children?.forEach(wrapListItems);
  if (node.tagName !== 'li' || !node.children) return;
  const end = node.children.findIndex(
    (child) => child.type === 'element' && !INLINE.test(child.tagName ?? ''),
  );
  const text = end < 0 ? node.children : node.children.slice(0, end);
  /** @type {(child: Node) => boolean} */
  const hasNote = (child) => isNoteNumber(child) || !!child.children?.some(hasNote);
  if (text.some(hasNote)) {
    node.children = [element('p', {}, text), ...node.children.slice(text.length)];
  }
}

/** @param {Node} node @returns {Node} */
function withoutBackLinks(node) {
  const children = node.children
    ?.filter((child) => !(child.properties && 'dataFootnoteBackref' in child.properties))
    .map(withoutBackLinks);
  if (children && children.length !== node.children?.length) {
    // The spaces before the links back stay behind.
    while (children.length && isBlank(children[children.length - 1])) children.pop();
    const last = children.at(-1);
    if (last?.type === 'text') last.value = last.value?.trimEnd();
  }
  return children ? { ...node, children } : node;
}

/**
 * An image alone in its paragraph becomes a figure. The italic line right under it is the caption,
 * and a note right after the image stands beside it. Runs after `sideNotes`.
 */
export function figures() {
  /** @param {Node} tree */
  return (tree) => {
    /** @param {Node} node */
    const visit = (node) => {
      node.children = node.children?.map((child) => {
        const figure = isParagraph(child) ? toFigure(child) : null;
        if (!figure) visit(child);
        return figure ?? child;
      });
    };
    visit(tree);
  };
}

/** Sizes to download: the column is 37rem wide, or the whole phone screen. */
const SIZES = '(width >= 40rem) 37rem, calc(100vw - 2.5rem)';

/** @param {Node} paragraph @returns {Node | null} */
function toFigure(paragraph) {
  const [image, ...rest] = (paragraph.children ?? []).filter(
    (node) => !isBlank(node) && node.tagName !== 'br',
  );
  if (image?.tagName !== 'img') return null;

  /** @param {Node} node */
  const isNote = (node) => hasClass(node, 'note-ref') || hasClass(node, 'side-note');
  const at = rest.findIndex((node) => !isNote(node));
  const beside = at < 0 ? rest : rest.slice(0, at);
  const [caption, ...after] = at < 0 ? [] : rest.slice(at);
  if (caption && (caption.tagName !== 'em' || !after.every(isNote))) return null;

  // Files beside the post go through Astro, which writes one file per width.
  if (!/^\/|\.svg$/i.test(String(image.properties?.src))) {
    image.properties = { ...image.properties, widths: [600, 900, 1200, 1800], sizes: SIZES };
  }

  const refs = beside.filter((node) => hasClass(node, 'note-ref'));
  const notes = beside.filter((node) => hasClass(node, 'side-note'));
  // The note comes before the image: only so can it start at the same height, at the side.
  return element('figure', {}, [
    ...(refs.length ? [element('div', { className: ['image-refs'] }, refs)] : []),
    ...notes,
    image,
    ...(caption ? [element('figcaption', {}, [...(caption.children ?? []), ...after])] : []),
  ]);
}

/** Marks the links whose text is the address itself, so that print does not write it twice. */
export function markBareLinks() {
  /** @param {Node} node */
  const visit = (node) => {
    const [text] = node.children ?? [];
    if (node.tagName === 'a' && node.properties && text?.value === node.properties.href) {
      node.properties.dataBare = '';
    }
    node.children?.forEach(visit);
  };
  return visit;
}
