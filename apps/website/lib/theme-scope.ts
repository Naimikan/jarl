import 'server-only';

import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const THEME = join(process.cwd(), 'node_modules/@jarl-ui/theme/dist/index.css');

/** One variable of each block the previews need: the semantic colors, and the components they show. */
const NEEDED = ['--jarl-color-text:', '--jarl-button-bg:', '--jarl-checkbox-bg:'];

/**
 * The theme defines its variables on `:root`, so a color changed on an element does not reach the
 * components inside. This is the same definitions on `.theme-scope`, for a preview that shows what a change
 * on `:root` does without changing the page.
 */
export const getThemeScopeCss = () => {
  const blocks = readFileSync(THEME, 'utf8').match(/^ *:root \{[\s\S]*?^ *\}/gm) ?? [];

  const rules = NEEDED.map((variable) => {
    const block = blocks.find((text) => text.includes(variable));

    if (!block) {
      throw new Error(`No :root rule of the theme defines ${variable} See lib/theme-scope.ts.`);
    }

    // The page's palette is inherited, so a preview can change one shade.
    return block.replace(':root', '.theme-scope').replace(/^ *--jarl-palette-.*\n/gm, '');
  });

  return `@layer jarl {\n${rules.join('\n')}\n}`;
};
