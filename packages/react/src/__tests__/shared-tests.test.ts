/// <reference types="vite/types/importMeta.d.ts" />

import { describe, expect, it } from 'vitest';

/*
 * A shared test only sees the components someone wrote in it. This one fails when a new component is in
 * neither the test nor the list of the ones it leaves out, with its reason.
 */
const NOT_A_CONTROL = 'Not a form control.';
const NO_MARK = 'It has no mark to center.';
const NOT_SMALL = 'It is larger than 24px.';
const NO_LABEL = 'Its text is not beside a control.';

const LEFT_OUT: Record<string, Record<string, string>> = {
  'centered-marks.browser.test.tsx': {
    button: NO_MARK,
    dialog: NO_MARK,
    field: NO_MARK,
    input: NO_MARK,
    'input-number': NO_MARK,
    'native-select': NO_MARK,
    switch: NO_MARK,
    textarea: NO_MARK,
    tooltip: NO_MARK,
  },
  'click-targets.browser.test.tsx': {
    button: NOT_SMALL,
    dialog: NOT_SMALL,
    field: 'Its label is only text.',
    input: NOT_SMALL,
    'input-number': NOT_SMALL,
    'native-select': NOT_SMALL,
    textarea: NOT_SMALL,
    tooltip: 'Its target is the element in `render`.',
  },
  'consistent-states.browser.test.tsx': {
    dialog: 'It has no states of a control.',
    tooltip: 'It has no states of a control.',
  },
  'controlled-reset.browser.test.tsx': {
    button: NOT_A_CONTROL,
    dialog: NOT_A_CONTROL,
    field: NOT_A_CONTROL,
    tooltip: NOT_A_CONTROL,
  },
  'form-reset.browser.test.tsx': {
    button: NOT_A_CONTROL,
    dialog: NOT_A_CONTROL,
    field: NOT_A_CONTROL,
    tooltip: NOT_A_CONTROL,
  },
  'interrupted-gestures.browser.test.tsx': {
    field: 'It handles no gesture.',
    textarea: 'It handles no gesture.',
  },
  'long-labels.browser.test.tsx': {
    button: NO_LABEL,
    dialog: NO_LABEL,
    'input-number': NO_LABEL,
    'native-select': NO_LABEL,
    textarea: NO_LABEL,
    tooltip: NO_LABEL,
  },
  'typed-before-hydration.browser.test.tsx': {
    button: NOT_A_CONTROL,
    dialog: NOT_A_CONTROL,
    field: NOT_A_CONTROL,
    tooltip: NOT_A_CONTROL,
  },
};

const COMPONENTS = Object.keys(import.meta.glob('../components/*/index.ts')).map(
  (path) => path.split('/')[2] ?? '',
);

// `props-contract` compares its cases with the exports of the package.
const SOURCES = import.meta.glob<string>(['./*.test.tsx', '!./props-contract.test.tsx'], {
  eager: true,
  import: 'default',
  query: '?raw',
});

describe('The shared tests', () => {
  it('are the ones listed here', () => {
    expect(COMPONENTS).toContain('button');
    expect(Object.keys(SOURCES)).toEqual(
      expect.arrayContaining(Object.keys(LEFT_OUT).map((file) => `./${file}`)),
    );
  });

  it.each(Object.entries(SOURCES))(
    '%s imports every component, or says why not',
    (path, source) => {
      const missing = COMPONENTS.filter((name) => !source.includes(`'@/components/${name}'`));

      expect(missing.sort()).toEqual(Object.keys(LEFT_OUT[path.slice(2)] ?? {}).sort());
    },
  );
});
