/** A table with this many columns at most, and cells this short, fits a phone as a real table. */
const COMPACT_COLUMNS = 3;
const COMPACT_CELL_LENGTH = 30;

const textOf = (node) =>
  node.type === 'text' ? node.value : (node.children ?? []).map(textOf).join('');

const childElements = (node, tagName) =>
  (node.children ?? []).filter((child) => child.type === 'element' && child.tagName === tagName);

/**
 * Tells the CSS how each Markdown table stacks on a phone (see `Prose.css`), so authors write plain tables:
 * - `data-compact` on a narrow table whose cells are all short: it stays a table.
 * - `data-label` on the cells that need their header once the header row is hidden: every column but the
 *   first (the row's title), a "Description" column, and the explanation in a two-column table.
 * - `data-empty` on a "-" cell (no value), which the stacked layout leaves out.
 */
export default function rehypeTableLayout() {
  const visit = (node) => {
    if (node.type === 'element' && node.tagName === 'table') {
      layOut(node);
      return;
    }

    for (const child of node.children ?? []) {
      visit(child);
    }
  };

  const layOut = (table) => {
    const [thead] = childElements(table, 'thead');
    const [tbody] = childElements(table, 'tbody');
    const [headerRow] = thead ? childElements(thead, 'tr') : [];

    if (!(headerRow && tbody)) {
      return;
    }

    const headers = childElements(headerRow, 'th').map((th) => textOf(th).trim());
    const rows = childElements(tbody, 'tr');
    const cells = rows.flatMap((row) => childElements(row, 'td'));

    if (
      headers.length <= COMPACT_COLUMNS &&
      cells.every((td) => textOf(td).trim().length <= COMPACT_CELL_LENGTH)
    ) {
      table.properties ??= {};
      table.properties.dataCompact = '';
      return;
    }

    for (const row of rows) {
      childElements(row, 'td').forEach((td, index) => {
        td.properties ??= {};
        const header = headers[index] ?? '';
        const isTitle = index === 0;
        const isExplanation = header === 'Description' || (headers.length === 2 && index === 1);

        if (!(isTitle || isExplanation)) {
          td.properties.dataLabel = header;
        }

        if (textOf(td).trim() === '-') {
          td.properties.dataEmpty = '';
        }
      });
    }
  };

  return visit;
}
