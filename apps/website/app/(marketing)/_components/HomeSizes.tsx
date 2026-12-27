import type { CSSProperties } from 'react';

import { formatSize, getPackageSizes } from '@/lib/sizes';

/** Three rows, whatever the number of components: the page of each package lists them all. */
const ROWS = [
  { label: 'Button', name: '@jarl-ui/react/button' },
  { label: 'The form on this page', name: '@jarl-ui/react: { the form of the home }' },
  { label: 'Every component and hook', name: '@jarl-ui/react: everything' },
];

/** How much of the package an import adds to a bundle, measured at build time as in CI. */
export const HomeSizes = () => {
  const sizes = getPackageSizes();

  if (!sizes) {
    return <p>The sizes could not be measured: build the packages first.</p>;
  }

  const rows = ROWS.map(({ label, name }) => {
    const size = sizes.find((entry) => entry.name === name)?.size;

    if (size === undefined) {
      throw new Error(`${name} is not in .size-limit.mjs.`);
    }

    return { label, size };
  });
  const largest = Math.max(...rows.map(({ size }) => size));

  return (
    <dl className="home-sizes">
      {rows.map(({ label, size }) => (
        <div
          className="home-sizes__row"
          key={label}
          style={{ '--share': size / largest } as CSSProperties}
        >
          <dt>{label}</dt>
          <dd>{formatSize(size)}</dd>
        </div>
      ))}
    </dl>
  );
};
