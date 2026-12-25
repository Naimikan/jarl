import { listPackageSizes } from '@/lib/sizes';

interface PackageSizesProps {
  /** The package whose entry points to list: `@jarl-ui/react` or `@jarl-ui/theme`. */
  package: string;
}

/**
 * What each entry point of a package costs, measured at build time with the configuration CI checks
 * (`.size-limit.mjs`). Entries that only check tree-shaking (`{ Button } from the root entry`) are left
 * out.
 */
export const PackageSizes = ({ package: packageName }: PackageSizesProps) => {
  const rows = listPackageSizes(packageName);

  if (!rows) {
    return <p>The sizes could not be measured: build the packages first.</p>;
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
          {rows.map(({ entry, name, note, size }) => (
            <tr key={name} role="row">
              <td role="cell">
                <code>{entry}</code>
                {note && ` (${note})`}
              </td>
              <td role="cell">{size}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
  /* biome-ignore-end lint/a11y/noRedundantRoles: see above. */
};
