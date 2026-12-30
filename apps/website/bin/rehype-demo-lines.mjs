/** Tells each `<Demo>` how many lines its code has, so the page that is served already folds the long ones. */
export default function rehypeDemoLines() {
  const count = (node) =>
    node.properties && 'data-line' in node.properties
      ? 1
      : (node.children ?? []).reduce((lines, child) => lines + count(child), 0);

  return (tree) => {
    for (const node of tree.children) {
      if (node.name === 'Demo') {
        node.attributes.push({
          type: 'mdxJsxAttribute',
          name: 'lines',
          value: String(count(node)),
        });
      }
    }
  };
}
