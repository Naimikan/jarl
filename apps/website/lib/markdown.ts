/**
 * The docs as plain Markdown, for tools that read text instead of HTML: AI agents, mostly. Made at build
 * time from the same MDX files, types and changelogs as the pages.
 */
import 'server-only';

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import remarkGfm from 'remark-gfm';
import remarkMdx from 'remark-mdx';
import remarkParse from 'remark-parse';
import { unified } from 'unified';

import { getComponentGroup, NAVIGATION_PAGES, SITE_URL } from '@/constants';

import { getTableProps, isSentence } from './api';
import { BASE_COLORS, PALETTES } from './colors';
import { getReleases } from './releases';
import { listPackageSizes } from './sizes';
import { getUnreleasedEntry, isUnreleased, UNRELEASED_MARKDOWN_LABEL } from './unreleased';
import { JARL_VERSION } from './version';

/** The part of a syntax tree node this file reads. */
interface Node {
  attributes?: { name?: string; type: string; value?: unknown }[];
  children?: Node[];
  name?: string | null;
  position?: { end: { offset?: number }; start: { offset?: number } };
  type: string;
  url?: string;
  value?: string;
}

const CONTENT_ROOT = join(process.cwd(), 'content', 'docs');
const RELEASES_HREF = '/docs/releases';

const parser = unified().use(remarkParse).use(remarkGfm).use(remarkMdx);

/** The Markdown version of a page: `/docs/components/button` is at `/docs/components/button.md`. */
export const toMarkdownPath = (href: string) => `${href}.md`;

const toMarkdownUrl = (href: string) => `${SITE_URL}${toMarkdownPath(href)}`;

const toPageUrl = (href: string) => `${SITE_URL}${href}/`;

const code = (text: string) => `\`${text}\``;

const table = (headers: string[], rows: string[][]) =>
  [headers, headers.map(() => '---'), ...rows]
    .map((cells) => `| ${cells.map((cell) => cell.replaceAll('|', '\\|')).join(' | ')} |`)
    .join('\n');

/** The paragraphs and `- ` lists of a JSDoc, in one table cell. */
const toCell = (text: string) =>
  text
    .replace(/\n{2,}|\n(?=\s*- )/g, '<br>')
    .replace(/\s+/g, ' ')
    .trim();

const apiTable = ({ entry, label = 'Prop', omit, type }: Record<string, string | undefined>) =>
  table(
    [label, 'Type', 'Default', 'Description'],
    getTableProps(entry ?? '', type ?? '', omit).map((prop) => [
      code(prop.name),
      code(prop.type),
      prop.default && !isSentence(prop.default) ? code(prop.default) : (prop.default ?? '-'),
      toCell(prop.description),
    ]),
  );

const packageSizes = ({ package: name }: Record<string, string | undefined>) =>
  table(
    ['Import', 'Size'],
    (listPackageSizes(name ?? '') ?? []).map(({ entry, note, size }) => [
      note ? `${code(entry)} (${note})` : code(entry),
      size,
    ]),
  );

const colorExplorer = (_: Record<string, string | undefined>, href: string) => {
  const steps = PALETTES[0]?.shades.map((shade) => shade.step) ?? [];

  return [
    `(An interactive explorer of the contrast between these colors, only on [the page](${toPageUrl(href)}).)`,
    BASE_COLORS.map((color) => `- ${color.name}: ${code(color.hex)}`).join('\n'),
    table(
      ['Palette', ...steps],
      PALETTES.map(({ name, shades }) => [name, ...shades.map((shade) => code(shade.hex))]),
    ),
  ].join('\n\n');
};

/** A description that also says when the page is about something that is not released. */
const withUnreleased = (description: string, href: string) =>
  getUnreleasedEntry(href) ? `${description} Not released yet.` : description;

const componentCards = ({ group }: Record<string, string | undefined>) =>
  getComponentGroup(group ?? '')
    .items.map(
      ({ description, href, title }) =>
        `- [${title}](${toMarkdownUrl(href)}): ${withUnreleased(description ?? '', href)}`,
    )
    .join('\n');

/** Stands for the size of `llms-full.txt` until every page is made. As long as the size, which counts it. */
const FULL_SIZE = '{SIZE}';

/** What stands for each component the pages use. One that is missing here fails the build. */
const COMPONENTS: Record<
  string,
  | 'children'
  /** The children, after a text. Nothing without a text. */
  | { before: (props: Record<string, string | undefined>) => string | undefined }
  | ((props: Record<string, string | undefined>, href: string) => string)
> = {
  ApiTable: apiTable,
  ColorExplorer: colorExplorer,
  ComponentCards: componentCards,
  // Their code, without the preview.
  Demo: 'children',
  Example: 'children',
  Guideline: { before: ({ kind }) => (kind === 'do' ? '**Do:** ' : "**Don't:** ") },
  Guidelines: 'children',
  LlmsFullSize: () => FULL_SIZE,
  PackageManagerTabs: 'children',
  PackageSizes: packageSizes,
  SearchBoost: 'children',
  Unreleased: {
    before: ({ after }) =>
      isUnreleased(after) ? `> **${UNRELEASED_MARKDOWN_LABEL}** ` : undefined,
  },
};

/** The values the pages print with `{NAME}`. */
const VALUES: Record<string, string> = { JARL_VERSION };

const readProps = (node: Node) =>
  Object.fromEntries(
    (node.attributes ?? []).map(({ name, value }) => [
      name,
      typeof value === 'string' ? value : undefined,
    ]),
  );

/** A link between pages, as the URL of the Markdown version of the other page. */
const toAbsoluteLink = (url: string) => {
  const [path = '', hash] = url.split('#');
  const href = path.replace(/\/$/, '');
  const isPage = NAVIGATION_PAGES.some((page) => page.href === href);

  return `${isPage ? toMarkdownUrl(href) : `${SITE_URL}${path}`}${hash ? `#${hash}` : ''}`;
};

/**
 * Takes the MDX out of a page. It edits the source instead of printing the tree again, so the rest stays
 * as it was written.
 */
const toMarkdown = (source: string, href: string) => {
  const edits: { end: number; start: number; text: string }[] = [];

  const rangeOf = (node: Node) => {
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;

    if (start === undefined || end === undefined) {
      throw new Error(`A ${node.type} in ${href} has no position`);
    }

    return { start, end };
  };

  const visit = (node: Node) => {
    if (node.type === 'mdxjsEsm') {
      edits.push({ ...rangeOf(node), text: '' });
      return;
    }

    const value = node.type.endsWith('Expression') ? VALUES[node.value ?? ''] : undefined;

    if (value !== undefined) {
      edits.push({ ...rangeOf(node), text: value });
      return;
    }

    // An HTML element (`<code>`) is Markdown too.
    if (node.type.startsWith('mdx') && !/^[a-z]/.test(node.name ?? '')) {
      const replacement = COMPONENTS[node.name ?? ''];

      if (!replacement) {
        throw new Error(
          `${href} uses ${node.name ? `<${node.name}>` : `{${node.value}}`}: add it to COMPONENTS or VALUES in lib/markdown.ts`,
        );
      }

      const { start, end } = rangeOf(node);

      if (typeof replacement === 'function') {
        edits.push({ start, end, text: replacement(readProps(node), href) });
        return;
      }

      const first = node.children?.at(0);
      const last = node.children?.at(-1);

      if (!(first && last)) {
        throw new Error(`<${node.name}> in ${href} has no children`);
      }

      const text = replacement === 'children' ? '' : replacement.before(readProps(node));

      if (text === undefined) {
        edits.push({ start, end, text: '' });
        return;
      }

      edits.push({ start, end: rangeOf(first).start, text });
      edits.push({ start: rangeOf(last).end, end, text: '' });
    }

    if ((node.type === 'link' || node.type === 'definition') && node.url?.startsWith('/')) {
      const { start, end } = rangeOf(node);
      const urlStart = source.lastIndexOf(node.url, end);

      if (urlStart < start) {
        throw new Error(`Cannot find the link to ${node.url} in ${href}`);
      }

      edits.push({
        start: urlStart,
        end: urlStart + node.url.length,
        text: toAbsoluteLink(node.url),
      });
    }

    for (const child of node.children ?? []) {
      visit(child);
    }
  };

  visit(parser.parse(source) as Node);

  let result = '';
  let position = 0;

  for (const { start, end, text } of edits.sort((a, b) => a.start - b.start)) {
    result += source.slice(position, start) + text;
    position = end;
  }

  return `${(result + source.slice(position)).trim()}\n`;
};

const releasesPage = () =>
  `${[
    '# Releases',
    'What changed in `@jarl-ui/react` and `@jarl-ui/theme`, which share a version number.',
    ...getReleases().flatMap(({ date, groups, summary, version }) => [
      `## ${version}${date ? ` (${date})` : ''}`,
      ...(summary ? [toMarkdown(summary, RELEASES_HREF).trim()] : []),
      ...groups.flatMap(({ entries, name }) => [
        `### ${name}`,
        entries
          .map(
            (entry) =>
              `- ${entry.packages.map(code).join(' and ')}, ${entry.type}${entry.breaking ? ', breaking' : ''}: ${entry.description.replaceAll('\n', '\n  ')}`,
          )
          .join('\n'),
      ]),
    ]),
  ].join('\n\n')}\n`;

export interface MarkdownPage {
  /** The lead paragraph, on one line. */
  description: string;
  href: string;
  markdown: string;
  title: string;
  /** The URL of the Markdown version. */
  url: string;
}

/** The first paragraph after the title, past any callout. Without links: some only work in their page. */
const readLead = (markdown: string) =>
  (markdown.split('\n\n').find((block, index) => index > 0 && !block.startsWith('>')) ?? '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/:$/, '.');

const joinPages = (pages: MarkdownPage[]) =>
  pages.map(({ markdown, url }) => `Source: ${url}\n\n${markdown}`).join('\n---\n\n');

const makePages = (): MarkdownPage[] =>
  NAVIGATION_PAGES.map(({ href, pageTitle, title }) => {
    const file = join(CONTENT_ROOT, href.replace('/docs/', ''), 'page.mdx');

    if (href !== RELEASES_HREF && !existsSync(file)) {
      throw new Error(`${href} has no Markdown version: see lib/markdown.ts`);
    }

    const source =
      href === RELEASES_HREF ? releasesPage() : toMarkdown(readFileSync(file, 'utf8'), href);
    const entry = getUnreleasedEntry(href);
    // After the title.
    const markdown = entry
      ? source.replace('\n\n', () => `\n\n> **${UNRELEASED_MARKDOWN_LABEL}** ${code(entry)}.\n\n`)
      : source;

    return {
      description: withUnreleased(readLead(markdown), href),
      href,
      markdown,
      title: pageTitle ?? title,
      url: toMarkdownUrl(href),
    };
  });

let docs: { fullSize: string; pages: MarkdownPage[] } | undefined;

const getDocs = () => {
  if (!docs) {
    const pages = makePages();
    const fullSize = `${Math.round(Buffer.byteLength(joinPages(pages)) / 10_000) * 10} kB`;

    docs = {
      fullSize,
      pages: pages.map((page) => ({
        ...page,
        markdown: page.markdown.replaceAll(FULL_SIZE, fullSize),
      })),
    };
  }

  return docs;
};

/** Every page of the sidebar as Markdown, in its order. */
export const getMarkdownPages = () => getDocs().pages;

/** Every page in one file: `llms-full.txt`. */
export const getLlmsFull = () => joinPages(getMarkdownPages());

/** How big `llms-full.txt` is, to the nearest 10 kB: `420 kB`. */
export const getLlmsFullSize = () => getDocs().fullSize;
