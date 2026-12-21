import 'server-only';

import { readFileSync } from 'node:fs';
import { dirname, join, sep } from 'node:path';
import ts from 'typescript';

/** One documented prop of a public `@jarl/react` type. */
export interface ApiProp {
  default?: string;
  /** The JSDoc text, without its tags. */
  description: string;
  name: string;
  type: string;
}

// Next runs the build and the dev server from `apps/website`.
const reactRoot = join(process.cwd(), '..', '..', 'packages', 'react');
const reactSrc = join(reactRoot, 'src');
// TypeScript names files with `/` on every platform.
const toCompilerPath = (path: string) => path.split(sep).join('/');
const reactSrcPrefix = `${toCompilerPath(reactSrc)}/`;
// A file the compiler host serves from memory: it names the requested type, so generic types are read
// with their default type arguments (`UseCheckboxProps` as `UseCheckboxProps<HTMLElement>`).
const entryFile = toCompilerPath(join(reactSrc, '__api__.ts'));

const config = ts.getParsedCommandLineOfConfigFile(join(reactRoot, 'tsconfig.json'), undefined, {
  ...ts.sys,
  onUnRecoverableConfigFileDiagnostic: (diagnostic) => {
    throw new Error(ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'));
  },
});

if (!config) {
  throw new Error(`Cannot read ${join(reactRoot, 'tsconfig.json')}`);
}

const { options } = config;

/** The source file behind a public entry point, from the `exports` of `@jarl/react`. */
const getEntrySource = (entry: string) => {
  const manifest = JSON.parse(readFileSync(join(reactRoot, 'package.json'), 'utf8'));
  const types: string | undefined = manifest.exports[`./${entry}`]?.types;

  if (!types) {
    throw new Error(`@jarl/react has no "./${entry}" entry point`);
  }

  return join(reactRoot, types.replace(/^\.\/dist\//, 'src/').replace(/\.d\.ts$/, '.ts'));
};

const createProgram = (source: string) => {
  const host = ts.createCompilerHost(options);
  const { fileExists, getSourceFile, readFile } = host;

  host.fileExists = (fileName) => fileName === entryFile || fileExists(fileName);
  host.readFile = (fileName) => (fileName === entryFile ? source : readFile(fileName));
  host.getSourceFile = (fileName, languageVersion, ...rest) =>
    fileName === entryFile
      ? ts.createSourceFile(fileName, source, languageVersion)
      : getSourceFile(fileName, languageVersion, ...rest);

  return ts.createProgram({ rootNames: [entryFile], options, host });
};

/** Whether the first `(` of `text` closes at its last character. */
const wrapsWhole = (text: string) => {
  if (!text.startsWith('(')) {
    return false;
  }

  let depth = 0;

  for (const [index, char] of [...text].entries()) {
    depth += char === '(' ? 1 : char === ')' ? -1 : 0;

    if (depth === 0) {
      return index === text.length - 1;
    }
  }

  return false;
};

const typeFormat =
  ts.TypeFormatFlags.NoTruncation |
  ts.TypeFormatFlags.UseSingleQuotesForStringLiteralType |
  ts.TypeFormatFlags.UseAliasDefinedOutsideCurrentScope;

/**
 * The props of `typeName`, exported from `@jarl/react/<entry>`, that `@jarl/react` declares itself, in
 * declaration order. Props inherited from React's DOM types are left out. Throws if the type is not
 * exported there or if a prop has no JSDoc, so the build fails instead of printing an incomplete table.
 */
export const getApiProps = (entry: string, typeName: string): ApiProp[] => {
  const entrySource = getEntrySource(entry);
  const specifier = `./${toCompilerPath(join(dirname(entrySource), 'index').slice(reactSrc.length + 1))}`;
  const program = createProgram(
    `import type { ${typeName} } from '${specifier}';\nexport type Target = ${typeName};\n`,
  );
  const checker = program.getTypeChecker();
  const file = program.getSourceFile(entryFile);
  const diagnostics = file ? program.getSemanticDiagnostics(file) : [];

  if (!file || diagnostics.length > 0) {
    const message = diagnostics
      .map((diagnostic) => ts.flattenDiagnosticMessageText(diagnostic.messageText, '\n'))
      .join('\n');

    throw new Error(`Cannot read ${typeName} from @jarl/react/${entry}: ${message}`);
  }

  const alias = file.statements.find(ts.isTypeAliasDeclaration);

  if (!alias) {
    throw new Error(`Cannot read ${typeName} from @jarl/react/${entry}`);
  }

  const target = checker.getTypeAtLocation(alias.name);

  return checker
    .getPropertiesOfType(target)
    .filter((prop) =>
      prop.declarations?.some((declaration) =>
        declaration.getSourceFile().fileName.startsWith(reactSrcPrefix),
      ),
    )
    .map((prop) => {
      const description = ts.displayPartsToString(prop.getDocumentationComment(checker)).trim();

      if (!description) {
        throw new Error(`${typeName}.${prop.name} in @jarl/react/${entry} has no JSDoc`);
      }

      const defaultTag = prop.getJsDocTags(checker).find((tag) => tag.name === 'default');
      let type = checker.typeToString(checker.getTypeOfSymbol(prop), alias, typeFormat);

      // Optional props carry `undefined` in their type; the table says it with the Default column.
      if (prop.flags & ts.SymbolFlags.Optional) {
        type = type.replace(/^undefined \| | \| undefined(?=$| \|)/g, '');
      }

      // `React.` is how the checker names React's types from this file; the docs import them by name.
      // `SyntheticEvent`'s second argument is its default, `Event`.
      type = type.replace(/\bReact\./g, '').replace(/(SyntheticEvent<\w+), Event>/g, '$1>');

      // A function type keeps the parentheses it needed next to `| undefined`.
      if (wrapsWhole(type)) {
        type = type.slice(1, -1);
      }

      return {
        name: prop.name,
        type,
        default: defaultTag?.text ? ts.displayPartsToString(defaultTag.text).trim() : undefined,
        description,
      };
    });
};
