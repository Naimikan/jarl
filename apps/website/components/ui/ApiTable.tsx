import type { ReactNode } from 'react';

import { getTableProps } from '@/lib/api';

interface ApiTableProps {
  /** The entry point of `@jarl-ui/react` that exports the type: `button` for `@jarl-ui/react/button`. */
  entry: string;
  /** Header of the first column. */
  label?: string;
  /** The entry point and the type whose props are left out: `button/ButtonProps`. Link to its table above. */
  omit?: string;
  /** The exported type to list: `ButtonProps`, `UseButtonProps`... */
  type: string;
}

/** Inline Markdown of a JSDoc line: only code spans. */
const renderInline = (text: string): ReactNode[] =>
  text
    .split(/(`[^`]+`)/)
    .map((part, index) =>
      part.startsWith('`') && part.endsWith('`') && part.length > 1 ? (
        <code key={index}>{part.slice(1, -1)}</code>
      ) : (
        part
      ),
    );

/** A type whose string values do not break at their hyphens: `'top-start'` stays on one line. */
const renderType = (type: string): ReactNode[] =>
  type.split(/('[^']*')/).map((part, index) =>
    part.startsWith("'") ? (
      <span className="api-value" key={index}>
        {part}
      </span>
    ) : (
      part
    ),
  );

/**
 * The JSDoc of a prop as paragraphs and `- ` lists, the only block Markdown the types use. A line that
 * does not start a list item continues the previous paragraph or item.
 */
const renderDescription = (text: string) =>
  text.split(/\n{2,}/).map((block, blockIndex) => {
    const lines = block.split('\n').map((line) => line.trim());

    if (lines[0]?.startsWith('- ')) {
      const items = lines.reduce<string[]>((result, line) => {
        if (line.startsWith('- ')) {
          result.push(line.slice(2));
        } else {
          result[result.length - 1] += ` ${line}`;
        }

        return result;
      }, []);

      return (
        <ul key={blockIndex}>
          {items.map((item, itemIndex) => (
            <li key={itemIndex}>{renderInline(item)}</li>
          ))}
        </ul>
      );
    }

    return <p key={blockIndex}>{renderInline(lines.join(' '))}</p>;
  });

/**
 * The props of a public type of `@jarl-ui/react`, read from its declaration and JSDoc at build time. Renders
 * the same markup as a Markdown table after `bin/rehype-table-layout.mjs`, so it lays out the same way
 * on a phone.
 */
export const ApiTable = ({ entry, label = 'Prop', omit, type }: ApiTableProps) => {
  const props = getTableProps(entry, type, omit);

  // Explicit roles, as in `mdx-components.tsx`: Safari drops table semantics when CSS changes `display`.
  /* biome-ignore-start lint/a11y/noRedundantRoles: see above. */
  return (
    <div className="table-scroll">
      <table className="api-table" role="table">
        <thead role="rowgroup">
          <tr role="row">
            {/* biome-ignore-start lint/a11y/useSemanticElements: they are <th>; the role is explicit for the same reason. */}
            <th role="columnheader">{label}</th>
            <th role="columnheader">Type</th>
            <th role="columnheader">Default</th>
            <th role="columnheader">Description</th>
            {/* biome-ignore-end lint/a11y/useSemanticElements: see above. */}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {props.map((prop) => (
            <tr key={prop.name} role="row">
              <td role="cell">
                <code>{prop.name}</code>
              </td>
              <td data-label="Type" role="cell">
                <code>{renderType(prop.type)}</code>
              </td>
              {prop.default ? (
                <td data-label="Default" role="cell">
                  {/* A sentence with code in it, or a value. */}
                  {prop.default.includes('`') ? (
                    renderInline(prop.default)
                  ) : (
                    <code>{prop.default}</code>
                  )}
                </td>
              ) : (
                <td data-empty="" data-label="Default" role="cell">
                  -
                </td>
              )}
              <td role="cell">{renderDescription(prop.description)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  /* biome-ignore-end lint/a11y/noRedundantRoles: see above. */
};
