import { getPackageSizes } from '@/lib/sizes';

interface PackageSizesProps {
  /** The package whose entry points to list: `@jarl-ui/react` or `@jarl-ui/theme`. */
  package: string;
}

/** `672 B`, `4.4 kB`: kilobytes of 1000 bytes, with one decimal, as the limits in `.size-limit.mjs`. */
const formatSize = (bytes: number) =>
  bytes < 1000 ? `${bytes} B` : `${(bytes / 1000).toFixed(1)} kB`;

/**
 * What each entry point of a package costs, measured at build time with the configuration CI checks
 * (`.size-limit.mjs`). Entries that only check tree-shaking (`{ Button } from the root entry`) are left
 * out.
 */
export const PackageSizes = ({ package: packageName }: PackageSizesProps) => {
  const sizes = getPackageSizes();

  if (!sizes) {
    return <p>The sizes could not be measured: build the packages first.</p>;
  }

  const rows = sizes
    .filter(
      ({ name }) =>
        name === packageName ||
        name.startsWith(`${packageName}/`) ||
        name.startsWith(`${packageName}: `),
    )
    .filter(({ name }) => !name.includes(': {'));

  if (rows.length === 0) {
    throw new Error(`No sizes for ${packageName} in .size-limit.mjs.`);
  }

  // Explicit roles, as in `mdx-components.tsx`: Safari drops table semantics when CSS changes `display`.
  /* biome-ignore-start lint/a11y/noRedundantRoles: see above. */
  return (
    <div className="table-scroll">
      <table data-compact="" role="table">
        <thead role="rowgroup">
          <tr role="row">
            {/* biome-ignore-start lint/a11y/useSemanticElements: they are <th>; the role is explicit for the same reason. */}
            <th role="columnheader">Import</th>
            <th role="columnheader">Size</th>
            {/* biome-ignore-end lint/a11y/useSemanticElements: see above. */}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {rows.map(({ name, size }) => {
            const [entry, note] = name.split(': ');

            return (
              <tr key={name} role="row">
                <td role="cell">
                  <code>{entry}</code>
                  {note && ` (${note})`}
                </td>
                <td role="cell">{formatSize(size)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
  /* biome-ignore-end lint/a11y/noRedundantRoles: see above. */
};
