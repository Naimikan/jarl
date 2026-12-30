export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    // Only the title has a limit: GitHub cuts it, and wraps the rest.
    'body-max-line-length': [0],
    'footer-max-line-length': [0],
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
