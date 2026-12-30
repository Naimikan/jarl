// Puts each app of `examples` in `out/examples/<name>.tgz`, or in the folder passed, to use it out of this
// repository: `pnpm pack` writes the versions that `workspace:` and `catalog:` stand for.
// They are the ones of the last release, since the ones here can use what is not on npm yet.
import { execFileSync } from 'node:child_process';
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  renameSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const target = resolve(
  process.argv[2] ?? fileURLToPath(new URL('../out/examples/', import.meta.url)),
);
const temporary = mkdtempSync(join(tmpdir(), 'jarl-examples-'));

const run = (command, args, cwd) => execFileSync(command, args, { cwd, encoding: 'utf8' });

const tags = ['tag', '--list', '@jarl-ui/react@*', '--sort=-version:refname'];
// Without the tags, as in a shallow clone, the ones of this commit.
const [release = 'HEAD'] = run('git', tags, ROOT).split('\n').filter(Boolean);

try {
  const source = join(temporary, 'source.tar');
  const manifests = ['packages/react/package.json', 'packages/theme/package.json'];
  run(
    'git',
    ['archive', '-o', source, release, 'examples', 'pnpm-workspace.yaml', ...manifests],
    ROOT,
  );
  run('tar', ['-xf', source], temporary);
  mkdirSync(target, { recursive: true });

  for (const name of ['vite', 'next']) {
    const app = `jarl-${name}`;
    const example = join(temporary, 'examples', name);
    const packed = join(temporary, 'packed', name);
    const modules = join(example, 'node_modules/@jarl-ui');

    // Where `pnpm pack` reads the version of a package of the workspace.
    mkdirSync(modules, { recursive: true });
    symlinkSync(join(temporary, 'packages/react'), join(modules, 'react'));
    symlinkSync(join(temporary, 'packages/theme'), join(modules, 'theme'));

    run('pnpm', ['pack', '--pack-destination', packed], example);
    const [archive] = readdirSync(packed);
    const manifest = JSON.parse(run('tar', ['-xOzf', archive, 'package/package.json'], packed));

    // The files in git, and not the ones in the package, which leaves out `.gitignore`.
    rmSync(join(example, 'node_modules'), { recursive: true });
    renameSync(example, join(temporary, app));
    writeFileSync(
      join(temporary, app, 'package.json'),
      `${JSON.stringify({ ...manifest, name: app }, null, 2)}\n`,
    );
    run('tar', ['-czf', join(target, `${name}.tgz`), app], temporary);
  }
} finally {
  rmSync(temporary, { force: true, recursive: true });
}
