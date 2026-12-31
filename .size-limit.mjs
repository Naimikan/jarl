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
  react('@jarl-ui/react/button', 'components/button/index.js', '890 B'),
  react('@jarl-ui/react/checkbox', 'components/checkbox/index.js', '1.55 kB'),
  react('@jarl-ui/react/dialog', 'components/dialog/index.js', '6.55 kB'),
  react('@jarl-ui/react/field', 'components/field/index.js', '2.1 kB'),
  react('@jarl-ui/react/floating', 'utilities/floating/index.js', '6.9 kB'),
  // Tree-shaking: useFloating alone leaves useAnchored out.
  react('@jarl-ui/react/floating: { useFloating }', 'utilities/floating/index.js', '4.15 kB', {
    import: '{ useFloating }',
  }),
  react('@jarl-ui/react/input', 'components/input/index.js', '1.4 kB'),
  react('@jarl-ui/react/input-number', 'components/input-number/index.js', '6.35 kB'),
  react('@jarl-ui/react/native-select', 'components/native-select/index.js', '1.55 kB'),
  react('@jarl-ui/react/radio', 'components/radio/index.js', '2.2 kB'),
  react('@jarl-ui/react/switch', 'components/switch/index.js', '1.65 kB'),
  react('@jarl-ui/react/textarea', 'components/textarea/index.js', '1.1 kB'),
  react('@jarl-ui/react/tooltip', 'components/tooltip/index.js', '8.45 kB'),
  // Tree-shaking: Button from the root entry is about the size of @jarl-ui/react/button. If the root
  // entry starts pulling in the other components, this fails.
  react('@jarl-ui/react: { Button } from the root entry', 'index.js', '870 B', {
    import: '{ Button }',
  }),
  react('@jarl-ui/react: everything', 'index.js', '17.75 kB'),
  {
    name: '@jarl-ui/theme/index.css',
    path: 'packages/theme/dist/index.css',
    limit: '14.2 kB',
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
    limit: '2 kB',
    rolldown: false,
  },
  {
    name: '@jarl-ui/theme/checkbox.css',
    path: 'packages/theme/dist/checkbox.css',
    limit: '2.3 kB',
    rolldown: false,
  },
  {
    name: '@jarl-ui/theme/dialog.css',
    path: 'packages/theme/dist/dialog.css',
    limit: '1 kB',
    rolldown: false,
  },
  {
    name: '@jarl-ui/theme/field.css',
    path: 'packages/theme/dist/field.css',
    limit: '1.5 kB',
    rolldown: false,
  },
  {
    name: '@jarl-ui/theme/input.css',
    path: 'packages/theme/dist/input.css',
    limit: '2.6 kB',
    rolldown: false,
  },
  {
    name: '@jarl-ui/theme/input-number.css',
    path: 'packages/theme/dist/input-number.css',
    limit: '2.1 kB',
    rolldown: false,
  },
  {
    name: '@jarl-ui/theme/native-select.css',
    path: 'packages/theme/dist/native-select.css',
    limit: '1.6 kB',
    rolldown: false,
  },
  {
    name: '@jarl-ui/theme/radio.css',
    path: 'packages/theme/dist/radio.css',
    limit: '2.1 kB',
    rolldown: false,
  },
  {
    name: '@jarl-ui/theme/switch.css',
    path: 'packages/theme/dist/switch.css',
    limit: '2.3 kB',
    rolldown: false,
  },
  {
    name: '@jarl-ui/theme/textarea.css',
    path: 'packages/theme/dist/textarea.css',
    limit: '900 B',
    rolldown: false,
  },
  {
    name: '@jarl-ui/theme/tooltip.css',
    path: 'packages/theme/dist/tooltip.css',
    limit: '1.7 kB',
    rolldown: false,
  },
  {
    name: '@jarl-ui/theme: JavaScript helpers and palette',
    path: 'packages/theme/dist/index.js',
    limit: '650 B',
  },
];
