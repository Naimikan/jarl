/**
 * Fails when a component palette breaks WCAG 2.2 contrast (1.4.3 text 4.5:1, 1.4.11 non-text 3:1).
 *
 * Reads `src/tokens.ts` and the styles of Button and Checkbox, resolves each `light-dark()` pair and
 * checks every state against the default page background (`white` in light mode, `black` in dark
 * mode). Run it with `pnpm check:contrast`.
 */
import { readFileSync } from 'node:fs';

import { colors } from '../src/tokens.ts';

const readStyles = (component: string) =>
  readFileSync(new URL(`../src/components/${component}/styles.css`, import.meta.url), 'utf8');

const css = readStyles('button');
const checkboxCss = readStyles('checkbox');

const TEXT = 4.5;
const BORDER = 3;

const hexOf = (reference: string): string => {
  const [, name, shade] = /var\(--jarl-colors-([a-z]+)(?:-(\d+))?\)/.exec(reference) ?? [];

  const group = (colors as Record<string, unknown>)[name as string];

  const hex = shade ? (group as Record<string, string>)[shade] : group;

  if (typeof hex !== 'string') {
    throw new Error(`Cannot resolve ${reference}`);
  }

  return hex;
};

const luminance = (hex: string) => {
  const n = Number.parseInt(hex.slice(1), 16);

  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((value) => {
    const channel = value / 255;

    return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  }) as [number, number, number];

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

const contrast = (a: string, b: string) => {
  const [lighter, darker] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];

  return (lighter + 0.05) / (darker + 0.05);
};

type Scheme = 'light' | 'dark';
type Palette = Record<string, Record<Scheme, string>>;

const readBlock = (selector: string, source = css, prefix = '--jarl-button-'): Palette => {
  const start = source.indexOf(selector);

  if (start === -1) {
    throw new Error(`Missing block ${selector}`);
  }

  const body = source.slice(source.indexOf('{', start) + 1, source.indexOf('\n  }', start));

  const palette: Palette = {};

  const pattern = new RegExp(
    `(${prefix}[a-z-]+):\\s*light-dark\\(\\s*(var\\([^)]*\\))\\s*,\\s*(var\\([^)]*\\))\\s*\\)`,
    'g',
  );

  for (const match of body.matchAll(pattern)) {
    palette[match[1] as string] = {
      light: hexOf(match[2] as string),
      dark: hexOf(match[3] as string),
    };
  }

  return palette;
};

const neutral = readBlock(':root {');

const failures: string[] = [];
let checks = 0;

const expectContrast = (label: string, a: string, b: string, minimum: number) => {
  checks += 1;

  const ratio = contrast(a, b);

  if (ratio < minimum) {
    failures.push(`${label}: ${ratio.toFixed(2)}:1 (needs ${minimum}:1)`);
  }
};

const pages: Record<Scheme, string> = { light: colors.white, dark: colors.black };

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

    expectContrast(`${at} outline text on page`, get('--jarl-button-ink'), pages[scheme], TEXT);
    expectContrast(`${at} outline border on page`, get('--jarl-button-ink'), pages[scheme], BORDER);
    expectContrast(
      `${at} outline text on hover tint`,
      get('--jarl-button-ink'),
      get('--jarl-button-tint-hover'),
      TEXT,
    );
    expectContrast(
      `${at} outline text on active tint`,
      get('--jarl-button-ink'),
      get('--jarl-button-tint-active'),
      TEXT,
    );
  }
};

check('neutral', {});

for (const name of Object.keys(colors).filter(
  (key) => typeof colors[key as keyof typeof colors] === 'object',
)) {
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
  expectContrast(
    `default (${scheme}) border`,
    t('--jarl-button-border-color'),
    pages[scheme],
    BORDER,
  );
  expectContrast(
    `default (${scheme}) focus ring`,
    t('--jarl-button-focus-outline-color'),
    pages[scheme],
    BORDER,
  );
}

// Checkbox: every part of the box is non-text (1.4.11).
const checkbox = readBlock(':root {', checkboxCss, '--jarl-checkbox-');

for (const scheme of ['light', 'dark'] as const) {
  const t = (token: string) => {
    const value = checkbox[token]?.[scheme];

    if (!value) {
      throw new Error(`Missing ${token} in the checkbox styles`);
    }

    return value;
  };
  const at = `checkbox (${scheme})`;

  expectContrast(
    `${at} border on box`,
    t('--jarl-checkbox-border-color'),
    t('--jarl-checkbox-bg'),
    BORDER,
  );
  expectContrast(`${at} border on page`, t('--jarl-checkbox-border-color'), pages[scheme], BORDER);
  expectContrast(
    `${at} hover border on page`,
    t('--jarl-checkbox-hover-border-color'),
    pages[scheme],
    BORDER,
  );
  expectContrast(
    `${at} checked fill on page`,
    t('--jarl-checkbox-checked-bg'),
    pages[scheme],
    BORDER,
  );
  expectContrast(
    `${at} mark on checked fill`,
    t('--jarl-checkbox-indicator-color'),
    t('--jarl-checkbox-checked-bg'),
    BORDER,
  );
  expectContrast(
    `${at} invalid border on page`,
    t('--jarl-checkbox-invalid-color'),
    pages[scheme],
    BORDER,
  );
  expectContrast(
    `${at} mark on invalid fill`,
    t('--jarl-checkbox-indicator-color'),
    t('--jarl-checkbox-invalid-color'),
    BORDER,
  );
  expectContrast(
    `${at} focus ring`,
    t('--jarl-checkbox-focus-outline-color'),
    pages[scheme],
    BORDER,
  );
  expectContrast(
    `${at} invalid label text on page`,
    t('--jarl-checkbox-label-invalid-color'),
    pages[scheme],
    TEXT,
  );
}

if (failures.length > 0) {
  console.error(
    `Contrast: ${failures.length} of ${checks} checks failed\n- ${failures.join('\n- ')}`,
  );
  process.exit(1);
}

console.log(`Contrast: ${checks} checks passed`);
