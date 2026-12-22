const MARKER = /^\[!(\w+)\][ \t]*\n?/;
const KINDS = ['note', 'warning'];

/**
 * Turns a blockquote that starts with a GitHub alert marker (`> [!NOTE]`, `> [!WARNING]`) into a
 * `<div class="callout" data-kind="…" role="note">`: a note is not a quote. See `Prose.css`.
 */
export default function remarkCallouts() {
  const visit = (node) => {
    if (node.type === 'blockquote') {
      toCallout(node);
    }

    for (const child of node.children ?? []) {
      visit(child);
    }
  };

  const toCallout = (blockquote) => {
    const [paragraph] = blockquote.children;
    const [text] = paragraph?.type === 'paragraph' ? paragraph.children : [];
    const match = text?.type === 'text' && text.value.match(MARKER);

    if (!match) {
      return;
    }

    const kind = match[1].toLowerCase();
    if (!KINDS.includes(kind)) {
      throw new Error(`Unknown callout [!${match[1]}]: use one of ${KINDS.join(', ')}.`);
    }

    text.value = text.value.slice(match[0].length);
    if (!text.value) {
      paragraph.children.shift();
    }
    // A hard break after the marker (two trailing spaces) would open the callout with an empty line.
    if (paragraph.children[0]?.type === 'break') {
      paragraph.children.shift();
    }
    // The marker on a paragraph of its own.
    if (paragraph.children.length === 0) {
      blockquote.children.shift();
    }

    blockquote.data = {
      hName: 'div',
      hProperties: { className: ['callout'], dataKind: kind, role: 'note' },
    };
  };

  return visit;
}
