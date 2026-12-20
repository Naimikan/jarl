export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    // Optional; when present, one of the parts of the repository.
    'scope-enum': [
      2,
      'always',
      [
        'react',
        'theme',
        'website',
        'playground',
        'examples',
        'configs',
        'ci',
        'deps',
        'deps-dev',
        'release',
      ],
    ],
  },
};
