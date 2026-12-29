import { exportConst } from './export-const.mjs';

const toText = (node) => node.value ?? (node.children ?? []).map(toText).join('');

/**
 * Exports `toc` from every MDX page: its `h2` headings with their `h3`, for the list of what is on the page.
 * It goes after rehype-slug, which gives them their ids, and before what adds a link to them.
 */
export default function rehypeToc() {
  return (tree) => {
    const toc = [];

    const visit = (node) => {
      const heading = { children: [], id: node.properties?.id, value: toText(node) };

      if (node.tagName === 'h2') {
        toc.push(heading);
      } else if (node.tagName === 'h3') {
        toc.at(-1)?.children.push(heading);
      } else {
        (node.children ?? []).forEach(visit);
      }
    };

    visit(tree);

    tree.children.push(exportConst('toc', toc));
  };
}
