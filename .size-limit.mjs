// What a consumer ends up bundling, minified and brotli-compressed, React excluded: `pnpm size`, after
// `pnpm devbuild`. Each limit leaves some room over the current size; raise it on purpose, in the PR
// that needs it.

// @jarl/react still imports its own CSS from Input (pending
// migration to @jarl/theme). Rolldown cannot bundle CSS, so those imports stay out: these are
// JavaScript sizes, which is what @jarl/react will ship once that CSS moves to the theme.
const withoutCss = (config) => {
  const { external } = config;

  return {
    ...config,
    external: (id) => id.endsWith('.css') || (external instanceof RegExp && external.test(id)),
  };
};

const react = (name, path, limit, extra = {}) => ({
  name,
  path: `packages/react/dist/${path}`,
  limit,
  ignore: ['react', 'react-dom'],
  modifyRolldownConfig: withoutCss,
  ...extra,
});

export default [
  react('@jarl/react/button', 'components/button/index.js', '750 B'),
  react('@jarl/react/checkbox', 'components/checkbox/index.js', '1.1 kB'),
  react('@jarl/react/dialog', 'components/dialog/index.js', '4.3 kB'),
  react('@jarl/react/floating', 'components/floating/index.js', '3.9 kB'),
  // Tree-shaking: useFloating alone leaves useAnchored out.
  react('@jarl/react/floating: { useFloating }', 'components/floating/index.js', '2.5 kB', {
    import: '{ useFloating }',
  }),
  react('@jarl/react/input', 'components/input/index.js', '3.2 kB'),
  // Tree-shaking: Button from the root entry has the same limit as @jarl/react/button. If the root
  // entry starts pulling in the other components, this fails.
  react('@jarl/react: { Button } from the root entry', 'index.js', '750 B', {
    import: '{ Button }',
  }),
  react('@jarl/react: everything', 'index.js', '9 kB'),
  {
    name: '@jarl/theme/index.css',
    path: 'packages/theme/dist/index.css',
    limit: '4 kB',
    rolldown: false,
  },
  {
    name: '@jarl/theme/tokens.css',
    path: 'packages/theme/dist/tokens.css',
    limit: '900 B',
    rolldown: false,
  },
  {
    name: '@jarl/theme/button.css',
    path: 'packages/theme/dist/button.css',
    limit: '1.6 kB',
    rolldown: false,
  },
  {
    name: '@jarl/theme/checkbox.css',
    path: 'packages/theme/dist/checkbox.css',
    limit: '1.7 kB',
    rolldown: false,
  },
  {
    name: '@jarl/theme/dialog.css',
    path: 'packages/theme/dist/dialog.css',
    limit: '1 kB',
    rolldown: false,
  },
  {
    name: '@jarl/theme: tokens (JS)',
    path: 'packages/theme/dist/index.js',
    limit: '650 B',
  },
];
