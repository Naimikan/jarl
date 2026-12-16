import { createLibConfig } from '@jarl/vite-config';

import fs from 'node:fs';
import path from 'node:path';
import { colors } from './src/tokens';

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

const DIST_DIR = path.resolve(__dirname, './dist');

const buildCssFiles = () => {
  if (!fs.existsSync(DIST_DIR)) {
    fs.mkdirSync(DIST_DIR, { recursive: true });
  }

  const colorsCssVars = generateCssVars({ tokensObj: colors, prefix: '--jarl-colors' });

  const tokensCss = `:root {\n${colorsCssVars}}\n`;
  fs.writeFileSync(path.join(DIST_DIR, 'tokens.css'), tokensCss, 'utf8');

  let componentsCss = '';

  const componentsFolder = fs.readdirSync('./src/components', {
    encoding: 'utf-8',
    withFileTypes: true,
  });

  componentsFolder.forEach((each) => {
    const stylesRoute = `${each.parentPath}/${each.name}/styles.css`;

    if (fs.existsSync(stylesRoute)) {
      const componentCss = fs.readFileSync(`${each.parentPath}/${each.name}/styles.css`, 'utf-8');

      componentsCss += `${componentCss}`;
    }
  });

  fs.writeFileSync(path.join(DIST_DIR, 'index.css'), `${tokensCss}${componentsCss}`, 'utf8');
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
