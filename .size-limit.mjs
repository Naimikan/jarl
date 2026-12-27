// What a consumer ends up bundling, minified and brotli-compressed, React excluded: `pnpm size`, after
// `pnpm devbuild`. Each limit leaves some room over the current size; raise it on purpose, in the PR
// that needs it.

const react = (name, path, limit, extra = {}) => ({
  name,
  path: `packages/react/dist/${path}`,
  limit,
  ignore: ['react', 'react-dom'],
  ...extra,
});

export default [
  react('@jarl-ui/react/button', 'components/button/index.js', '800 B'),
  react('@jarl-ui/react/checkbox', 'components/checkbox/index.js', '1.1 kB'),
  react('@jarl-ui/react/dialog', 'components/dialog/index.js', '5.85 kB'),
  react('@jarl-ui/react/floating', 'utilities/floating/index.js', '6.4 kB'),
  // Tree-shaking: useFloating alone leaves useAnchored out.
  react('@jarl-ui/react/floating: { useFloating }', 'utilities/floating/index.js', '3.85 kB', {
    import: '{ useFloating }',
  }),
  react('@jarl-ui/react/input', 'components/input/index.js', '1 kB'),
  react('@jarl-ui/react/input-number', 'components/input-number/index.js', '5.35 kB'),
  react('@jarl-ui/react/switch', 'components/switch/index.js', '1.25 kB'),
  react('@jarl-ui/react/tooltip', 'components/tooltip/index.js', '7.6 kB'),
  // Tree-shaking: Button from the root entry has the same limit as @jarl-ui/react/button. If the root
  // entry starts pulling in the other components, this fails.
  react('@jarl-ui/react: { Button } from the root entry', 'index.js', '750 B', {
    import: '{ Button }',
  }),
  // The home of the website shows it.
  react('@jarl-ui/react: { the form of the home }', 'index.js', '6.25 kB', {
    import:
      '{ Button, Checkbox, Input, InputGroup, InputGroupAddon, InputNumber, InputNumberDecrement, InputNumberIncrement }',
  }),
  react('@jarl-ui/react: everything', 'index.js', '14.3 kB'),
  {
    name: '@jarl-ui/theme/index.css',
    path: 'packages/theme/dist/index.css',
    limit: '7.9 kB',
    rolldown: false,
  },
  {
    name: '@jarl-ui/theme/tokens.css',
    path: 'packages/theme/dist/tokens.css',
    limit: '950 B',
    rolldown: false,
  },
  {
    name: '@jarl-ui/theme/button.css',
    path: 'packages/theme/dist/button.css',
    limit: '1.9 kB',
    rolldown: false,
  },
  {
    name: '@jarl-ui/theme/checkbox.css',
    path: 'packages/theme/dist/checkbox.css',
    limit: '1.7 kB',
    rolldown: false,
  },
  {
    name: '@jarl-ui/theme/dialog.css',
    path: 'packages/theme/dist/dialog.css',
    limit: '1 kB',
    rolldown: false,
  },
  {
    name: '@jarl-ui/theme/input.css',
    path: 'packages/theme/dist/input.css',
    limit: '1.3 kB',
    rolldown: false,
  },
  {
    name: '@jarl-ui/theme/input-number.css',
    path: 'packages/theme/dist/input-number.css',
    limit: '1 kB',
    rolldown: false,
  },
  {
    name: '@jarl-ui/theme/switch.css',
    path: 'packages/theme/dist/switch.css',
    limit: '1.9 kB',
    rolldown: false,
  },
  {
    name: '@jarl-ui/theme/tooltip.css',
    path: 'packages/theme/dist/tooltip.css',
    limit: '1.4 kB',
    rolldown: false,
  },
  {
    name: '@jarl-ui/theme',
    path: 'packages/theme/dist/index.js',
    limit: '650 B',
  },
];
