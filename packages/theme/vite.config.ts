import fs from 'node:fs';
import path from 'node:path';

import { createLibConfig } from '@jarl-ui/vite-config';

import pkg from './package.json' with { type: 'json' };
import { palette, type SemanticColor, semanticColors, shadows } from './src/tokens.ts';

export type TokenObject = {
  [key: string]: string | number | TokenObject;
};

export interface GenerateCssVarsParams {
  prefix: string;
  tokensObj: TokenObject;
}

export const generateCssVars = ({ tokensObj, prefix }: GenerateCssVarsParams) => {
  let cssTokens = '';

  const basePrefix = prefix.startsWith('--') ? prefix : `--${prefix}`;

  for (const key in tokensObj) {
    if (Object.hasOwn(tokensObj, key)) {
      const tokenValue = tokensObj[key];

      if (tokenValue && typeof tokenValue === 'object') {
        cssTokens += generateCssVars({ tokensObj: tokenValue, prefix: `${basePrefix}-${key}` });
      } else if (tokenValue) {
        cssTokens += `${basePrefix}-${key}: ${tokenValue};\n`;
      }
    }
  }

  return cssTokens;
};

const DIST_DIR = path.resolve(import.meta.dirname, 'dist');
const COMPONENTS_DIR = path.resolve(import.meta.dirname, 'src/components');

// Everything the theme defines lives in the `jarl` layer, so the consumer's unlayered CSS always wins.
// Braces inside strings are not understood: unbalanced braces fail too, so nothing is skipped silently.
const assertLayered = (css: string, source: string) => {
  const withoutComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let depth = 0;
  let statement = '';

  for (const char of withoutComments) {
    if (depth === 0) {
      statement += char;
    }

    if (char === '{' || char === ';') {
      if (depth === 0 && !/^@layer jarl\s*[{;]$/.test(statement.trim())) {
        throw new Error(`${source}: \`${statement.trim()}\` is outside \`@layer jarl\``);
      }

      if (depth === 0) {
        statement = '';
      }
    }

    if (char === '{') {
      depth += 1;
    } else if (char === '}') {
      depth -= 1;
      statement = depth === 0 ? '' : statement;

      if (depth < 0) {
        throw new Error(`${source}: unbalanced braces`);
      }
    }
  }

  if (depth !== 0) {
    throw new Error(`${source}: unbalanced braces`);
  }

  if (statement.trim()) {
    throw new Error(`${source}: \`${statement.trim()}\` is outside \`@layer jarl\``);
  }
};

const paletteVar = (color: string) => {
  const [name, shade] = color.split('-') as [string, string | undefined];
  const group: unknown = palette[name as keyof typeof palette];
  const hex = shade ? (group as Record<string, string> | undefined)?.[shade] : group;

  if (typeof hex !== 'string') {
    throw new Error(`Semantic color refers to ${color}, which is not in the palette`);
  }

  return `var(--jarl-palette-${color})`;
};

const withOpacity = (value: string, opacity: number | undefined) => {
  if (opacity === undefined) {
    return value;
  }

  if (!(opacity >= 0 && opacity <= 100)) {
    throw new Error(`Semantic color opacity ${opacity} is not between 0 and 100`);
  }

  return `color-mix(in srgb, ${value} ${opacity}%, transparent)`;
};

const semanticValue = ({ light, dark, opacity }: SemanticColor) => {
  const lightOpacity = typeof opacity === 'object' ? opacity.light : opacity;
  const darkOpacity = typeof opacity === 'object' ? opacity.dark : opacity;

  if (light === dark && lightOpacity === darkOpacity) {
    return withOpacity(paletteVar(light), lightOpacity);
  }

  return `light-dark(${withOpacity(paletteVar(light), lightOpacity)}, ${withOpacity(paletteVar(dark), darkOpacity)})`;
};

const semanticCssVars = () =>
  Object.entries(semanticColors)
    .map(([name, color]) => `  --jarl-color-${name}: ${semanticValue(color)};\n`)
    .join('');

const buildCssFiles = () => {
  if (!fs.existsSync(DIST_DIR)) {
    fs.mkdirSync(DIST_DIR, { recursive: true });
  }

  const paletteCssVars = generateCssVars({ tokensObj: palette, prefix: '--jarl-palette' });

  const shadowCssVars = generateCssVars({ tokensObj: shadows, prefix: '--jarl-shadow' });

  const tokensCss = `@layer jarl {\n:root {\n${paletteCssVars}${semanticCssVars()}${shadowCssVars}}\n}\n`;

  assertLayered(tokensCss, 'tokens.css');
  fs.writeFileSync(path.join(DIST_DIR, 'tokens.css'), tokensCss, 'utf8');

  let componentsCss = '';
  const componentEntries: string[] = [];

  const componentsFolder = fs.readdirSync(COMPONENTS_DIR, {
    encoding: 'utf-8',
    withFileTypes: true,
  });

  // Sorted, so the output does not depend on the file system's order.
  componentsFolder.sort((a, b) => a.name.localeCompare(b.name));

  componentsFolder.forEach((each) => {
    const stylesRoute = `${each.parentPath}/${each.name}/styles.css`;

    if (fs.existsSync(stylesRoute)) {
      const componentCss = fs.readFileSync(`${each.parentPath}/${each.name}/styles.css`, 'utf-8');

      assertLayered(componentCss, `${each.name}/styles.css`);
      fs.writeFileSync(path.join(DIST_DIR, `${each.name}.css`), componentCss, 'utf8');
      componentEntries.push(`./${each.name}.css`);

      componentsCss += `${componentCss}`;
    }
  });

  fs.writeFileSync(path.join(DIST_DIR, 'index.css'), `${tokensCss}${componentsCss}`, 'utf8');

  // A component's CSS is published only through an explicit `./<name>.css` entry in `exports`, pointing
  // to `./dist/<name>.css`: a new component fails here until it is added there.
  const exports: Record<string, unknown> = pkg.exports;
  const exportedCss = Object.keys(exports).filter(
    (entry) => entry.endsWith('.css') && !['./index.css', './tokens.css'].includes(entry),
  );
  const missing = componentEntries.filter((entry) => !exportedCss.includes(entry));
  const stale = exportedCss.filter((entry) => !componentEntries.includes(entry));
  const misdirected = exportedCss.filter((entry) => exports[entry] !== `./dist${entry.slice(1)}`);

  if (missing.length > 0 || stale.length > 0 || misdirected.length > 0) {
    throw new Error(
      `package.json exports do not match the component CSS: missing ${missing.join(', ') || 'none'}, not built ${stale.join(', ') || 'none'}, wrong path ${misdirected.join(', ') || 'none'}`,
    );
  }
};

export default createLibConfig({
  plugins: [
    {
      name: 'jarl-css-generator',
      closeBundle() {
        buildCssFiles();
      },
    },
  ],
});
