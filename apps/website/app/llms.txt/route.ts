import { getSectionPages, NAVIGATION, REPOSITORY_URL, SITE_URL } from '@/constants';
import { getMarkdownPages } from '@/lib/markdown';
import { DEFAULT_DESCRIPTION } from '@/lib/metadata';
import { JARL_VERSION } from '@/lib/version';

// Written to `out/llms.txt` by the static export. The format is https://llmstxt.org.
export const dynamic = 'force-static';

export const GET = () => {
  const pages = new Map(getMarkdownPages().map((page) => [page.href, page]));

  const sections = NAVIGATION.map((section) => {
    const links = getSectionPages(section).map(({ href }) => {
      const page = pages.get(href);

      return page && `- [${page.title}](${page.url}): ${page.description}`;
    });

    return `## ${section.label}\n\n${links.join('\n')}`;
  });

  const text = [
    '# Jarl',
    `> ${DEFAULT_DESCRIPTION}`,
    `Two npm packages, released together with the same version number (${JARL_VERSION}): \`@jarl-ui/react\`, the components and hooks, and \`@jarl-ui/theme\`, the optional styles in plain CSS.`,
    [
      "- Import each component from its own entry point: `import { Button } from '@jarl-ui/react/button'`.",
      '- No component has props for its appearance (`variant`, `color`, `size`) or an `as` prop. The Styling page says what to use instead.',
      '- These docs are built from the `main` branch, so they can describe changes that are not released yet. The Releases page lists what each version has.',
      '- The API tables of each page list every prop Jarl adds to the native element. A part that takes the props of another one, or a hook that takes the ones of its component, links to that table.',
    ].join('\n'),
    ...sections,
    `## Optional\n\n- [All the pages in one file](${SITE_URL}/llms-full.txt)\n- [Source code](${REPOSITORY_URL})`,
  ].join('\n\n');

  return new Response(`${text}\n`, { headers: { 'content-type': 'text/plain; charset=utf-8' } });
};
