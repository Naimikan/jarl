/** The components that show several blocks of code, or one with its preview, with a single copy button. */
const COMPONENTS = ['Example', 'PackageManagerTabs'];

/** The text of a heading without the link that rehype-autolink-headings adds to it. */
const textOf = (node) => {
  if (node.type === 'text') {
    return node.value;
  }

  return node.properties?.ariaHidden ? '' : (node.children ?? []).map(textOf).join('');
};

/**
 * Names the copy button of each block of code after the heading above it, with `copyLabel`, so a screen
 * reader can tell them apart: "Copy code: Load the theme". Those that share a heading are numbered. The
 * blocks inside COMPONENTS are skipped: the CSS hides their own button.
 */
export default function rehypeCopyLabels() {
  return (tree) => {
    /** What has a copy button, by the heading above it. */
    const sections = new Map();
    let heading;

    const visit = (node) => {
      if (/^h[1-6]$/.test(node.tagName)) {
        heading = textOf(node).trim();
        return;
      }

      if (node.tagName === 'pre' || COMPONENTS.includes(node.name)) {
        // The code samples of the home page are MDX too, with no headings.
        if (heading) {
          sections.set(heading, [...(sections.get(heading) ?? []), node]);
        }
        return;
      }

      for (const child of node.children ?? []) {
        visit(child);
      }
    };

    visit(tree);

    for (const [title, nodes] of sections) {
      nodes.forEach((node, index) => {
        const position = nodes.length > 1 ? `, ${index + 1} of ${nodes.length}` : '';
        const copyLabel = `Copy code: ${title}${position}`;

        if (node.tagName === 'pre') {
          node.properties.copyLabel = copyLabel;
        } else {
          node.attributes.push({ type: 'mdxJsxAttribute', name: 'copyLabel', value: copyLabel });
        }
      });
    }
  };
}
