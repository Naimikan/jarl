/** What to follow in an element of a demo, in the HTML it renders. */
export interface LivePart {
  /** The attributes that say which element it is, such as `role`. */
  keep?: string[];
  /** The attributes that change. One that the element does not have now is left out. */
  live?: string[];
  /** Others that change too, marked only in the whole HTML. */
  mark?: string[];
  /** Finds the element. */
  select: string;
  /** A state that no attribute shows, such as `:checked`: a CSS selector takes the place of the HTML. */
  state?: string;
}

export interface HtmlAttribute {
  live: boolean;
  name: string;
  value: string;
}

export type HtmlToken =
  | { kind: 'attribute'; attribute: HtmlAttribute }
  | { kind: 'punctuation' | 'tag' | 'text'; text: string };

export interface HtmlLine {
  depth: number;
  tokens: HtmlToken[];
}

export interface HtmlPart {
  keep: HtmlAttribute[];
  /** `null` for an attribute that the element does not have now. */
  live: { name: string; value: string | null }[];
  select: string;
  /** What matches now, `:checked` or `:not(:checked)`: a CSS selector takes the place of the HTML. */
  state?: string;
  tag: string;
}

export interface LiveHtml {
  lines: HtmlLine[];
  parts: HtmlPart[];
}

/**
 * What would only confuse: a computed position, the first and last frames of a transition, and `checked`, which
 * is the first value of a control and stays there when it is no longer checked.
 */
const HIDDEN = new Set(['checked', 'data-ending-style', 'data-starting-style', 'style']);

/** What the element is, and then how it is linked, its class and its state. The DOM has no useful order. */
const FIRST = ['type', 'role', 'id', 'popover', 'tabindex'];

/** Written next to the tag, where there is room: in a line of their own, the ones below would move. */
const COMES_AND_GOES = new Set([
  'aria-invalid',
  'data-disabled',
  'data-invalid',
  'disabled',
  'inert',
]);

const VOID = new Set(['input']);
const LINE_WIDTH = 80;

const rank = (name: string) => {
  const index = FIRST.indexOf(name);

  if (index !== -1) {
    return index;
  }

  if (name.startsWith('aria-')) {
    return 10;
  }

  return name === 'class' ? 20 : 30;
};

const punctuation = (text: string): HtmlToken => ({ kind: 'punctuation', text });
const space: HtmlToken = { kind: 'text', text: ' ' };

const widthOf = (tokens: HtmlToken[]) =>
  tokens.reduce(
    (width, token) =>
      width +
      (token.kind === 'attribute'
        ? token.attribute.name.length + token.attribute.value.length + 3
        : token.text.length),
    0,
  );

/** The ids of `useId` as `«r1»`, in the order they appear: the real ones change with every build. */
const createIdCleaner = () => {
  const ids = new Map<string, string>();

  return (value: string) =>
    value.replace(/_[rR]_\w*?_/g, (id) => {
      const known = ids.get(id) ?? `«r${ids.size + 1}»`;
      ids.set(id, known);

      return known;
    });
};

/** The HTML of what is inside `root`. An element with more than two attributes has each one in its line. */
export const readLiveHtml = (root: Element, parts: LivePart[]): LiveHtml => {
  const clean = createIdCleaner();
  const lines: HtmlLine[] = [];

  const isLive = (element: Element, name: string) =>
    parts.some(
      ({ live = [], mark = [], select }) =>
        (live.includes(name) || mark.includes(name)) && element.matches(select),
    );

  const visit = (node: ChildNode, depth: number) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const text = node.textContent?.trim();

      if (text) {
        lines.push({ depth, tokens: [{ kind: 'text', text }] });
      }

      return;
    }

    if (!(node instanceof Element)) {
      return;
    }

    // Of this page, to lay out the demo: it is not in the code.
    if (node.hasAttribute('data-demo-layout')) {
      for (const child of node.childNodes) {
        visit(child, depth);
      }

      return;
    }

    const tag = node.localName;
    const isIcon = tag === 'svg';
    const tokens = [...node.attributes]
      .filter(({ name }) => (isIcon ? name === 'aria-hidden' : !HIDDEN.has(name)))
      .sort((a, b) => rank(a.name) - rank(b.name))
      .map(({ name, value }): HtmlToken & { kind: 'attribute' } => ({
        kind: 'attribute',
        attribute: { live: isLive(node, name), name, value: clean(value) },
      }));
    const fixed = tokens.filter(({ attribute }) => !COMES_AND_GOES.has(attribute.name));
    const start: HtmlToken[] = [
      punctuation('<'),
      { kind: 'tag', text: tag },
      ...tokens
        .filter(({ attribute }) => COMES_AND_GOES.has(attribute.name))
        .flatMap((token) => [space, token]),
    ];
    const end = punctuation(VOID.has(tag) ? ' />' : '>');
    const close: HtmlToken[] = [punctuation('</'), { kind: 'tag', text: tag }, punctuation('>')];
    const text = node.textContent?.trim() ?? '';
    const isLeaf = isIcon || node.children.length === 0;
    const content: HtmlToken[] =
      isLeaf && !VOID.has(tag) ? [{ kind: 'text', text: isIcon ? '…' : text }, ...close] : [];
    const inline = [...start, ...fixed.flatMap((token) => [space, token]), end, ...content];

    if (fixed.length <= 2 && (!isLeaf || depth * 2 + widthOf(inline) <= LINE_WIDTH)) {
      lines.push({ depth, tokens: inline });

      if (isLeaf) {
        return;
      }
    } else {
      lines.push({ depth, tokens: start });

      for (const token of fixed) {
        lines.push({ depth: depth + 1, tokens: [token] });
      }

      if (isLeaf) {
        // The text in the last line, so one that appears, such as an error, adds none.
        lines.push({ depth, tokens: VOID.has(tag) ? [punctuation('/>')] : [end, ...content] });
        return;
      }

      lines.push({ depth, tokens: [punctuation('>')] });
    }

    for (const child of node.childNodes) {
      visit(child, depth + 1);
    }

    lines.push({ depth, tokens: close });
  };

  for (const child of root.childNodes) {
    visit(child, 0);
  }

  return {
    lines,
    parts: parts.flatMap(({ keep = [], live = [], select, state }) => {
      const element = root.querySelector(select);

      if (!element || (live.length === 0 && !state)) {
        return [];
      }

      return {
        keep: keep.map((name) => ({
          live: false,
          name,
          value: clean(element.getAttribute(name) ?? ''),
        })),
        live: live.map((name) => ({ name, value: element.getAttribute(name) })),
        select,
        state: state && (element.matches(state) ? state : `:not(${state})`),
        tag: element.localName,
      };
    }),
  };
};
