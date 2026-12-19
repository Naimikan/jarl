import { valueToEstree } from 'estree-util-value-to-estree';
import { toString as mdastToString } from 'mdast-util-to-string';

/**
 * Exports `meta` from every MDX page: `title` is the `# Heading` and `description` the lead paragraph
 * that follows it (both as plain text). The page's `<title>` and description meta tags come from it, so
 * they never drift from what the page says.
 */
export default function remarkPageMeta() {
  return (tree) => {
    const index = tree.children.findIndex((node) => node.type === 'heading' && node.depth === 1);
    const heading = tree.children[index];
    const lead = tree.children[index + 1];

    const meta = {
      title: heading ? mdastToString(heading) : undefined,
      description:
        lead?.type === 'paragraph' ? mdastToString(lead).replace(/\s+/g, ' ').trim() : undefined,
    };

    tree.children.push({
      type: 'mdxjsEsm',
      value: '',
      data: {
        estree: {
          type: 'Program',
          sourceType: 'module',
          body: [
            {
              type: 'ExportNamedDeclaration',
              specifiers: [],
              source: null,
              declaration: {
                type: 'VariableDeclaration',
                kind: 'const',
                declarations: [
                  {
                    type: 'VariableDeclarator',
                    id: { type: 'Identifier', name: 'meta' },
                    init: valueToEstree(meta),
                  },
                ],
              },
            },
          ],
        },
      },
    });
  };
}
