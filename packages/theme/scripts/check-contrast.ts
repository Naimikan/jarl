/**
 * Fails when a component palette breaks WCAG 2.2 contrast (1.4.3 text 4.5:1, 1.4.11 non-text 3:1).
 *
 * Reads the palette and the semantic colors from `src/tokens.ts`, and the styles of Button, Checkbox,
 * Dialog, Field, Input, InputNumber, Radio, Switch and Tooltip. Textarea has the colors of Input, and
 * NativeSelect adds a pair of semantic colors. Checks that every step of the palette has its contrast
 * against white in every hue (see `generate-palette.ts`), then the pairs of semantic colors that meet in
 * the components, then every state of each component against the default page background (`surface`) and the background of what
 * floats over it (`surface-floating`). Run it with `pnpm check:contrast`.
 */
import { readFileSync } from 'node:fs';

import { palette, type SemanticColorName, semanticColors } from '../src/tokens.ts';
import { BRAND, CONTRAST_TARGETS, CONTRAST_TOLERANCE, contrast, STEPS } from './palette-math.ts';

const readStyles = (component: string) =>
  readFileSync(new URL(`../src/components/${component}/styles.css`, import.meta.url), 'utf8');

const css = readStyles('button');
const checkboxCss = readStyles('checkbox');
const dialogCss = readStyles('dialog');
const fieldCss = readStyles('field');
const inputCss = readStyles('input');
const inputNumberCss = readStyles('input-number');
const radioCss = readStyles('radio');
const switchCss = readStyles('switch');
const tooltipCss = readStyles('tooltip');

const TEXT = 4.5;
const BORDER = 3;
// Not a WCAG minimum: below it, a hover or pressed fill cannot be told from what is behind it.
const VISIBLE = 1.05;

const hexOfColor = (color: string): string => {
  const [name, shade] = color.split('-');

  const group = (palette as Record<string, unknown>)[name as string];

  const hex = shade ? (group as Record<string, string>)[shade] : group;

  if (typeof hex !== 'string') {
    throw new Error(`Cannot resolve ${color}`);
  }

  return hex;
};

const hexOf = (reference: string): string =>
  hexOfColor(/var\(--jarl-palette-([a-z0-9-]+)\)/.exec(reference)?.[1] ?? reference);

type Scheme = 'light' | 'dark';
type Palette = Record<string, Record<Scheme, string>>;

const semantic = (name: string): Record<Scheme, string> => {
  const color = semanticColors[name as SemanticColorName];

  if (!color) {
    throw new Error(`Unknown semantic color ${name}`);
  }

  return { light: hexOfColor(color.light), dark: hexOfColor(color.dark) };
};

const readBlock = (selector: string, source = css, prefix = '--jarl-button-'): Palette => {
  const start = source.indexOf(selector);

  if (start === -1) {
    throw new Error(`Missing block ${selector}`);
  }

  const body = source.slice(source.indexOf('{', start) + 1, source.indexOf('\n  }', start));

  const palette: Palette = {};

  const pattern = new RegExp(
    `(${prefix}[a-z-]+):\\s*(?:light-dark\\(\\s*(var\\([^)]*\\))\\s*,\\s*(var\\([^)]*\\))\\s*\\)|var\\(--jarl-color-([a-z-]+)\\))`,
    'g',
  );

  for (const match of body.matchAll(pattern)) {
    palette[match[1] as string] = match[4]
      ? semantic(match[4])
      : { light: hexOf(match[2] as string), dark: hexOf(match[3] as string) };
  }

  return palette;
};

const neutral = readBlock(':root {');
const solid = readBlock('.jarl-button[data-color],');

const failures: string[] = [];
let checks = 0;

const expectContrast = (label: string, a: string, b: string, minimum: number) => {
  checks += 1;

  const ratio = contrast(a, b);

  // Also fails on NaN, which a value that is not a hex color gives.
  if (!(ratio >= minimum)) {
    failures.push(`${label}: ${ratio.toFixed(2)}:1 (needs ${minimum}:1)`);
  }
};

// The palette: each step has the same contrast against white in every hue, and blue-500 is the brand.
checks += 1;

if (palette.blue[500] !== BRAND) {
  failures.push(`blue-500 is ${palette.blue[500]}, not the brand color ${BRAND}`);
}

for (const [name, steps] of Object.entries(palette)) {
  if (typeof steps !== 'object') {
    continue;
  }

  for (const step of STEPS) {
    checks += 1;

    const target = CONTRAST_TARGETS[step];
    const ratio = contrast(steps[step], palette.white);

    if (Math.abs(ratio - target) > target * CONTRAST_TOLERANCE) {
      failures.push(
        `${name}-${step}: ${ratio.toFixed(2)}:1 against white (the step needs ${target.toFixed(2)}:1)`,
      );
    }
  }
}

const pages: Record<Scheme, string> = semantic('surface');

// What a component can be on: the page, or a panel that floats over it.
const backdrops: Record<string, Record<Scheme, string>> = {
  page: pages,
  'floating surface': semantic('surface-floating'),
};

const channels = (hex: string) =>
  [1, 3, 5].map((start) => Number.parseInt(hex.slice(start, start + 2), 16));

/** The color that shows when `color` covers `background` at `opacity` (0 to 100). */
const blend = (color: string, background: string, opacity: number) => {
  const behind = channels(background);

  return `#${channels(color)
    .map((channel, index) =>
      Math.round((channel * opacity + (behind[index] as number) * (100 - opacity)) / 100)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
};

/** The translucent tint of a neutral `outline` or `ghost` button, over a background. */
const neutralTint = (state: string, scheme: Scheme, background: string) => {
  const mix = String.raw`color-mix\(\s*in srgb,\s*var\(--jarl-color-([a-z-]+)\) (\d+)%,\s*transparent\s*\)`;
  const match = new RegExp(
    String.raw`--jarl-button-tint-${state}:\s*light-dark\(\s*${mix},\s*${mix}\s*\)`,
  ).exec(css.slice(css.indexOf(':root {')));

  if (!match) {
    throw new Error(`Cannot read --jarl-button-tint-${state}`);
  }

  const [name, opacity] = scheme === 'light' ? [match[1], match[2]] : [match[3], match[4]];

  return blend(semantic(name as string)[scheme], background, Number(opacity));
};

// The semantic colors that meet in the components: text on a surface, a control on a surface, the
// mark of a checked checkbox on its fill.
const semanticPairs: [string, string, number][] = [
  ['text', 'surface', TEXT],
  ['text', 'surface-hover', TEXT],
  ['text', 'surface-active', TEXT],
  ['text', 'surface-floating', TEXT],
  ['text-disabled', 'surface', TEXT],
  ['text-disabled', 'surface-disabled', TEXT],
  ['text-disabled', 'surface-floating', TEXT],
  ['danger', 'surface', TEXT],
  ['danger', 'surface-floating', TEXT],
  ['on-inverse', 'inverse', TEXT],
  ['on-inverse', 'inverse-hover', TEXT],
  ['on-inverse', 'inverse-active', TEXT],
  ['on-inverse', 'text-disabled', TEXT],
  ['border-control', 'surface', BORDER],
  ['border-control', 'surface-floating', BORDER],
  ['focus', 'surface', BORDER],
  ['focus', 'surface-floating', BORDER],
  ['inverse', 'surface', BORDER],
  ['inverse', 'surface-floating', BORDER],
  ['border-disabled', 'surface', BORDER],
  ['border-disabled', 'surface-floating', BORDER],
  ['border-disabled', 'surface-disabled', BORDER],
  ['on-inverse', 'border-disabled', BORDER],
];

for (const [foreground, background, minimum] of semanticPairs) {
  for (const scheme of ['light', 'dark'] as const) {
    expectContrast(
      `--jarl-color-${foreground} on --jarl-color-${background} (${scheme})`,
      semantic(foreground)[scheme],
      semantic(background)[scheme],
      minimum,
    );
  }
}

const expectOnBackdrops = (label: string, color: string, scheme: Scheme, minimum: number) => {
  for (const [place, colors] of Object.entries(backdrops)) {
    expectContrast(`${label} on ${place}`, color, colors[scheme], minimum);
  }
};

const check = (name: string, palette: Palette) => {
  for (const scheme of ['light', 'dark'] as const) {
    const get = (token: string) => (palette[token] ?? neutral[token])?.[scheme] as string;
    const at = `${name} (${scheme})`;

    for (const state of ['', '-hover', '-active']) {
      expectContrast(
        `${at} solid text on accent${state}`,
        get('--jarl-button-on-accent'),
        get(`--jarl-button-accent${state}`),
        TEXT,
      );
    }

    expectOnBackdrops(`${at} solid fill`, get('--jarl-button-accent'), scheme, BORDER);

    const ink = get('--jarl-button-ink');

    for (const [place, colors] of Object.entries(backdrops)) {
      const background = colors[scheme];

      expectContrast(`${at} outline text on ${place}`, ink, background, TEXT);
      expectContrast(`${at} outline border on ${place}`, ink, background, BORDER);

      for (const state of ['hover', 'active']) {
        const own = palette[`--jarl-button-tint-${state}`]?.[scheme];
        const tint = own ?? neutralTint(state, scheme, background);

        expectContrast(`${at} outline text on ${state} tint, on ${place}`, ink, tint, TEXT);

        // The tint of a color also differs in hue, which this ratio does not see.
        if (!own) {
          expectContrast(`${at} ${state} tint on ${place}`, tint, background, VISIBLE);
        }
      }
    }
  }
};

check('neutral', {});

const colorNames = Object.keys(palette).filter(
  (key) => typeof palette[key as keyof typeof palette] === 'object',
);

for (const name of colorNames) {
  check(name, readBlock(`.jarl-button[data-color="${name}"]`));
}

// The neutral default button (no data-color, no data-variant).
for (const scheme of ['light', 'dark'] as const) {
  const t = (token: string) => neutral[token]?.[scheme] as string;

  expectContrast(`default (${scheme}) text`, t('--jarl-button-color'), t('--jarl-button-bg'), TEXT);
  expectContrast(
    `default (${scheme}) hover text`,
    t('--jarl-button-hover-color'),
    t('--jarl-button-hover-bg'),
    TEXT,
  );
  expectContrast(
    `default (${scheme}) active text`,
    t('--jarl-button-active-color'),
    t('--jarl-button-active-bg'),
    TEXT,
  );
  expectOnBackdrops(`default (${scheme}) border`, t('--jarl-button-border-color'), scheme, BORDER);
  expectContrast(
    `default (${scheme}) disabled text`,
    t('--jarl-button-disabled-color'),
    t('--jarl-button-disabled-bg'),
    TEXT,
  );
  expectOnBackdrops(
    `default (${scheme}) disabled border`,
    t('--jarl-button-disabled-border-color'),
    scheme,
    BORDER,
  );
  expectOnBackdrops(
    `default (${scheme}) focus ring`,
    t('--jarl-button-focus-outline-color'),
    scheme,
    BORDER,
  );
}

// A disabled button without a color is gray, without opacity.
for (const scheme of ['light', 'dark'] as const) {
  const disabledColor = neutral['--jarl-button-disabled-color']?.[scheme] as string;

  expectContrast(
    `disabled (${scheme}) solid text on fill`,
    disabledColor,
    solid['--jarl-button-disabled-bg']?.[scheme] as string,
    TEXT,
  );
  expectOnBackdrops(`disabled (${scheme}) outline text`, disabledColor, scheme, TEXT);
}

// A disabled color button keeps its hue: its text on its own fill (solid) and on the page.
// The checks read the per-color variables, so make sure the rule that applies them is still there.
checks += 1;

const disabledRule = css.slice(css.indexOf('.jarl-button[data-color] {'));

if (
  !(
    disabledRule.startsWith('.jarl-button[data-color] {') &&
    [
      'color: var(--jarl-button-ink-disabled)',
      'bg: var(--jarl-button-tint-disabled)',
      'border-color: var(--jarl-button-edge-disabled)',
    ].every((mapping) =>
      disabledRule
        .slice(0, disabledRule.indexOf('}'))
        .includes(`--jarl-button-disabled-${mapping}`),
    )
  )
) {
  failures.push('.jarl-button[data-color] no longer applies the disabled color of each palette');
}

for (const name of colorNames) {
  const block = readBlock(`.jarl-button[data-color="${name}"]`);

  for (const scheme of ['light', 'dark'] as const) {
    const get = (token: string) => block[token]?.[scheme] as string;
    const at = `${name} (${scheme}) disabled`;

    expectContrast(
      `${at} solid text on fill`,
      get('--jarl-button-ink-disabled'),
      get('--jarl-button-tint-disabled'),
      TEXT,
    );
    expectOnBackdrops(`${at} outline text`, get('--jarl-button-ink-disabled'), scheme, TEXT);
  }
}

// Checkbox and Radio: every part of the box is non-text (1.4.11).
for (const { name, colors, scheme } of (['light', 'dark'] as const).flatMap((each) => [
  { name: 'checkbox', colors: readBlock(':root {', checkboxCss, '--jarl-checkbox-'), scheme: each },
  { name: 'radio', colors: readBlock(':root {', radioCss, '--jarl-radio-'), scheme: each },
])) {
  const t = (token: string) => {
    const value = colors[`--jarl-${name}-${token}`]?.[scheme];

    if (!value) {
      throw new Error(`Missing ${token} in the ${name} styles`);
    }

    return value;
  };
  const at = `${name} (${scheme})`;

  expectContrast(`${at} border on box`, t('border-color'), t('bg'), BORDER);
  expectOnBackdrops(`${at} border`, t('border-color'), scheme, BORDER);
  expectOnBackdrops(`${at} hover border`, t('hover-border-color'), scheme, BORDER);
  expectOnBackdrops(`${at} checked fill`, t('checked-bg'), scheme, BORDER);
  expectContrast(`${at} mark on checked fill`, t('indicator-color'), t('checked-bg'), BORDER);

  // Checked and hovered: the fill, with some of the color of the mark.
  const share = new RegExp(
    String.raw`var\(--jarl-${name}-checked-bg\) (\d+)%,\s*var\(--jarl-${name}-indicator-color\)`,
  ).exec(name === 'checkbox' ? checkboxCss : radioCss)?.[1];
  const hoverFill = blend(t('checked-bg'), t('indicator-color'), Number(share));

  expectOnBackdrops(`${at} checked fill on hover`, hoverFill, scheme, BORDER);
  expectContrast(`${at} mark on checked fill on hover`, t('indicator-color'), hoverFill, BORDER);
  expectContrast(`${at} change of the checked fill on hover`, hoverFill, t('checked-bg'), VISIBLE);
  expectOnBackdrops(`${at} invalid border`, t('invalid-color'), scheme, BORDER);
  expectContrast(`${at} mark on invalid fill`, t('indicator-color'), t('invalid-color'), BORDER);
  expectOnBackdrops(`${at} focus ring`, t('focus-outline-color'), scheme, BORDER);
  expectOnBackdrops(`${at} disabled border`, t('disabled-color'), scheme, BORDER);
  expectContrast(`${at} disabled border on box`, t('disabled-color'), t('disabled-bg'), BORDER);
  expectContrast(`${at} mark on disabled fill`, t('indicator-color'), t('disabled-color'), BORDER);
  expectOnBackdrops(`${at} disabled label text`, t('label-disabled-color'), scheme, TEXT);
  expectOnBackdrops(`${at} invalid label text`, t('label-invalid-color'), scheme, TEXT);
}

// Switch: the track, the thumb on it and what the thumb holds, which can be a letter.
const switchColors = readBlock(':root {', switchCss, '--jarl-switch-');

for (const scheme of ['light', 'dark'] as const) {
  const t = (token: string) => {
    const value = switchColors[`--jarl-switch-${token}`]?.[scheme];

    if (!value) {
      throw new Error(`Missing --jarl-switch-${token} in the switch styles`);
    }

    return value;
  };
  const expectState = (
    state: string,
    { content, edge, thumb, track }: Record<'content' | 'edge' | 'thumb' | 'track', string>,
    contentMinimum = TEXT,
  ) => {
    const at = `switch (${scheme}) ${state}`;

    expectOnBackdrops(`${at} edge of the track`, t(edge), scheme, BORDER);
    expectContrast(`${at} thumb on the track`, t(thumb), t(track), BORDER);
    expectContrast(`${at} content of the thumb`, t(content), t(thumb), contentMinimum);
  };

  expectState('off', {
    content: 'thumb-color',
    edge: 'border-color',
    thumb: 'thumb-bg',
    track: 'bg',
  });
  expectState('off, hover', {
    content: 'thumb-color',
    edge: 'hover-border-color',
    thumb: 'hover-border-color',
    track: 'hover-bg',
  });
  expectState('off, invalid', {
    content: 'thumb-color',
    edge: 'invalid-color',
    thumb: 'invalid-color',
    track: 'bg',
  });
  // WCAG asks for no contrast in a disabled control: its content is held to the minimum of an icon.
  expectState(
    'off, disabled',
    {
      content: 'thumb-color',
      edge: 'disabled-color',
      thumb: 'disabled-color',
      track: 'disabled-bg',
    },
    BORDER,
  );

  for (const [state, track, minimum] of [
    ['on', 'checked-bg', TEXT],
    ['on, hover', 'checked-hover-bg', TEXT],
    ['on, invalid', 'invalid-color', TEXT],
    ['on, disabled', 'disabled-color', BORDER],
  ] as const) {
    expectState(
      state,
      {
        content: state === 'on, hover' ? 'checked-bg' : track,
        edge: track,
        thumb: 'checked-thumb-bg',
        track,
      },
      minimum,
    );
  }

  expectOnBackdrops(`switch (${scheme}) focus ring`, t('focus-outline-color'), scheme, BORDER);
  for (const token of ['label-disabled-color', 'label-invalid-color']) {
    expectOnBackdrops(`switch (${scheme}) ${token}`, t(token), scheme, TEXT);
  }
}

// Dialog: its text on its own background.
const dialog = readBlock(':root {', dialogCss, '--jarl-dialog-');

for (const scheme of ['light', 'dark'] as const) {
  expectContrast(
    `dialog (${scheme}) text`,
    dialog['--jarl-dialog-color']?.[scheme] as string,
    dialog['--jarl-dialog-bg']?.[scheme] as string,
    TEXT,
  );
}

// Tooltip: its text on its own background, and that background on what it covers.
const tooltip = readBlock(':root {', tooltipCss, '--jarl-tooltip-');

for (const scheme of ['light', 'dark'] as const) {
  const background = tooltip['--jarl-tooltip-bg']?.[scheme] as string;

  expectContrast(
    `tooltip (${scheme}) text`,
    tooltip['--jarl-tooltip-color']?.[scheme] as string,
    background,
    TEXT,
  );
  expectOnBackdrops(`tooltip (${scheme}) background`, background, scheme, BORDER);
}

// Field: the label of a disabled control, and the error with its icon. The rest takes the color of the page.
const field = readBlock(':root {', fieldCss, '--jarl-field-');

for (const scheme of ['light', 'dark'] as const) {
  for (const token of ['--jarl-field-label-disabled-color', '--jarl-field-error-color']) {
    expectOnBackdrops(`${token} (${scheme})`, field[token]?.[scheme] as string, scheme, TEXT);
  }
}

// Input: the text, the placeholder and the addons on the field, and the frame on the page.
const input = readBlock(':root {', inputCss, '--jarl-input-');
const stepper = readBlock(':root {', inputNumberCss, '--jarl-input-number-');

for (const scheme of ['light', 'dark'] as const) {
  const t = (token: string) => (input[token] ?? stepper[token])?.[scheme] as string;
  const at = `input (${scheme})`;

  expectContrast(`${at} text`, t('--jarl-input-color'), t('--jarl-input-bg'), TEXT);
  expectContrast(
    `${at} placeholder`,
    t('--jarl-input-placeholder-color'),
    t('--jarl-input-bg'),
    TEXT,
  );
  expectContrast(`${at} addon text`, t('--jarl-input-addon-color'), t('--jarl-input-bg'), TEXT);
  expectContrast(
    `${at} read-only text`,
    t('--jarl-input-color'),
    t('--jarl-input-readonly-bg'),
    TEXT,
  );
  expectContrast(
    `${at} disabled text`,
    t('--jarl-input-disabled-color'),
    t('--jarl-input-disabled-bg'),
    TEXT,
  );
  expectOnBackdrops(`${at} border`, t('--jarl-input-border-color'), scheme, BORDER);
  expectOnBackdrops(`${at} hover border`, t('--jarl-input-hover-border-color'), scheme, BORDER);
  expectOnBackdrops(`${at} invalid border`, t('--jarl-input-invalid-border-color'), scheme, BORDER);
  expectOnBackdrops(`${at} focus ring`, t('--jarl-input-focus-outline-color'), scheme, BORDER);
  expectContrast(
    `${at} stepper icon`,
    t('--jarl-input-number-stepper-color'),
    t('--jarl-input-bg'),
    BORDER,
  );
  expectContrast(
    `${at} stepper icon on hover`,
    t('--jarl-input-number-stepper-color'),
    t('--jarl-input-number-stepper-hover-bg'),
    BORDER,
  );
  expectOnBackdrops(
    `${at} separator of the stepper`,
    t('--jarl-input-number-stepper-border-color'),
    scheme,
    BORDER,
  );
  expectContrast(
    `${at} stepper icon pressed`,
    t('--jarl-input-number-stepper-color'),
    t('--jarl-input-number-stepper-active-bg'),
    BORDER,
  );
}

if (failures.length > 0) {
  console.error(
    `Contrast: ${failures.length} of ${checks} checks failed\n- ${failures.join('\n- ')}`,
  );
  process.exit(1);
}

console.log(`Contrast: ${checks} checks passed`);
