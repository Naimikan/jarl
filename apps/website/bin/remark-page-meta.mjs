import { toString as mdastToString } from 'mdast-util-to-string';

import { exportConst } from './export-const.mjs';

/**
 * Exports `meta` from every MDX page: `title` is the `# Heading` and `description` the lead paragraph
 * that follows it, after any callout (both as plain text). The page's `<title>` and description meta
 * tags come from it, so they never drift from what the page says.
 */
export default function remarkPageMeta() {
  return (tree) => {
    const index = tree.children.findIndex((node) => node.type === 'heading' && node.depth === 1);
    const heading = tree.children[index];
    let leadIndex = index + 1;

    // remark-callouts runs first and marks the blockquotes that are callouts.
    while (tree.children[leadIndex]?.data?.hProperties?.role === 'note') {
      leadIndex += 1;
    }

    const lead = tree.children[leadIndex];

    const meta = {
      title: heading ? mdastToString(heading) : undefined,
      description:
        lead?.type === 'paragraph' ? mdastToString(lead).replace(/\s+/g, ' ').trim() : undefined,
    };

    tree.children.push(exportConst('meta', meta));
  };
}
