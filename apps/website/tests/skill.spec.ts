import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from '@playwright/test';
import ts from 'typescript';

import reactPackage from '../../../packages/react/package.json' with { type: 'json' };

const WEBSITE = fileURLToPath(new URL('../', import.meta.url));
const SKILL = readFileSync(`${WEBSITE}../../skills/jarl/SKILL.md`, 'utf8');
const SITE_URL = 'https://naimikan.github.io/jarl/';

test.describe('the skill for AI agents', () => {
  test('lists every entry point with what it exports', async () => {
    const entries = Object.keys(reactPackage.exports)
      .filter((entry) => /^\.\/[a-z-]+$/.test(entry))
      .map((entry) => entry.replace('.', '@jarl-ui/react'));
    const rows = [...SKILL.matchAll(/^\| `(@jarl-ui\/[a-z/-]+)` +\| (.+)\|$/gm)];

    expect(rows.map(([, name]) => name).sort()).toEqual([...entries, '@jarl-ui/theme'].sort());

    for (const [, name = '', exported = ''] of rows) {
      const listed = [...exported.matchAll(/`(\w+)`/g)].map(([, value]) => value);
      const values = Object.keys(await import(name));

      expect(listed.sort(), name).toEqual(values.sort());
    }
  });

  test('its examples compile with the types of the packages', () => {
    const examples = new Map(
      [...SKILL.matchAll(/^```tsx\n([\s\S]*?)^```/gm)].map(([, code = ''], index) => [
        `${WEBSITE}skill-example-${index}.tsx`,
        code,
      ]),
    );
    const options: ts.CompilerOptions = {
      jsx: ts.JsxEmit.ReactJSX,
      module: ts.ModuleKind.ESNext,
      moduleResolution: ts.ModuleResolutionKind.Bundler,
      noEmit: true,
      skipLibCheck: true,
      strict: true,
      target: ts.ScriptTarget.ES2022,
    };
    // The examples only exist in memory, next to the website's node_modules.
    const host = ts.createCompilerHost(options);
    const { fileExists, readFile, getSourceFile } = host;
    host.fileExists = (file) => examples.has(file) || fileExists(file);
    host.readFile = (file) => examples.get(file) ?? readFile(file);
    host.getSourceFile = (file, ...rest) => {
      const code = examples.get(file);

      return code === undefined
        ? getSourceFile(file, ...rest)
        : ts.createSourceFile(file, code, ts.ScriptTarget.ES2022, true);
    };

    const program = ts.createProgram([...examples.keys()], options, host);
    const errors = ts
      .getPreEmitDiagnostics(program)
      .map(({ file, messageText }) => [
        file?.fileName,
        ts.flattenDiagnosticMessageText(messageText, '\n'),
      ]);

    expect(examples.size).toBeGreaterThan(0);
    expect(errors).toEqual([]);
  });

  test('names CSS variables and type folders that exist', () => {
    const packages = `${WEBSITE}../../packages`;
    const css = readFileSync(`${packages}/theme/dist/index.css`, 'utf8');
    const variables = new Set(SKILL.match(/--jarl-[a-z0-9-]+/g));
    const names = Object.keys(reactPackage.exports)
      .filter((entry) => /^\.\/[a-z-]+$/.test(entry) && entry !== './floating')
      .map((entry) => entry.slice(2));
    const folders = (SKILL.match(/(?:components|utilities)\/[a-z<>-]+\/types\//g) ?? []).flatMap(
      (folder) => names.map((name) => folder.replace('<name>', name)),
    );

    expect(folders.length).toBeGreaterThan(0);
    expect(
      [...variables].filter((variable) => !new RegExp(`${variable}(?![a-z0-9-])`).test(css)),
    ).toEqual([]);
    expect(folders.filter((folder) => !existsSync(`${packages}/react/dist/${folder}`))).toEqual([]);
  });

  // `npx skills add` offers every skill of the repository that does not say it is internal.
  test('is the only one the installer offers', () => {
    const root = `${WEBSITE}../..`;
    const files = execFileSync('git', ['ls-files', '*SKILL.md'], { cwd: root, encoding: 'utf8' });
    const offered = files
      .trim()
      .split('\n')
      .filter((file) => {
        const [, frontmatter = ''] = readFileSync(`${root}/${file}`, 'utf8').split(/^---$/m);

        return !/^metadata:\n(?: {2}.*\n)*? {2}internal: true$/m.test(frontmatter);
      });

    expect(offered).toEqual(['skills/jarl/SKILL.md']);
  });

  test('is in the package on npm', () => {
    const root = `${WEBSITE}../..`;
    const cwd = `${root}/packages/react`;
    const run = (command: string, args: string[], options: { cwd: string }) =>
      execFileSync(command, args, { ...options, encoding: 'utf8', stdio: 'pipe' });

    const packed = run('npm', ['pack', '--dry-run', '--ignore-scripts', '--json'], { cwd });
    const paths = [...packed.matchAll(/"path": "(skills\/[^"]+)"/g)].map(([, path]) => path);
    const files = run('git', ['ls-files', 'skills'], { cwd: root }).trim().split('\n');

    expect(paths.sort()).toEqual(files.sort());
    expect(readFileSync(`${cwd}/skills/jarl/SKILL.md`, 'utf8')).toBe(SKILL);
  });

  test('links pages that exist', async ({ request }) => {
    const urls = SKILL.match(/https:\/\/[^\s)]+/g) ?? [];
    expect(urls.length).toBeGreaterThan(0);

    for (const url of urls) {
      expect(url).toContain(SITE_URL);
      expect((await request.get(url.replace(SITE_URL, ''))).status(), url).toBe(200);
    }
  });
});
