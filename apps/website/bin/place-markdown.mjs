// Moves the Markdown version of each page next to the page: `out/markdown/docs/theme.md` to
// `out/docs/theme.md`. See app/markdown.
import { cpSync, rmSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL('../out/', import.meta.url));

cpSync(`${OUT}markdown/docs`, `${OUT}docs`, { recursive: true });
rmSync(`${OUT}markdown`, { recursive: true });
