/** Puts `<PageActions />`, which each page provides, after the lead paragraph: the first one below the title. */
export default function rehypePageActions() {
  return (tree, file) => {
    const title = tree.children.findIndex((node) => node.tagName === 'h1');

    // The code samples of the home page are MDX too, with no title.
    if (title === -1) {
      return;
    }

    const lead = tree.children.findIndex(
      (node, index) => index > title && /^(p|h\d)$/.test(node.tagName),
    );

    if (tree.children[lead]?.tagName !== 'p') {
      file.fail('A page needs a lead paragraph after its title.');
    }

    tree.children.splice(lead + 1, 0, {
      type: 'mdxJsxFlowElement',
      name: 'PageActions',
      attributes: [],
      children: [],
    });
  };
}
