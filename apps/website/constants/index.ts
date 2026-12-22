export const isProduction = process.env.NODE_ENV === 'production';

/** Where GitHub Pages serves the site; `basePath` in `next.config.mjs` must match. */
export const SITE_URL = 'https://naimikan.github.io/jarl';
export const BASE_PATH = isProduction ? '/jarl' : '';

export const OWNER_URL = 'https://github.com/Naimikan';
export const REPOSITORY_URL = 'https://github.com/Naimikan/jarl';

export interface NavigationItem {
  /** Shows the title as code, for a page named after a hook (`useFloating`). */
  code?: boolean;
  href: string;
  /** The title of the previous and next links, when `title` needs its section to make sense. */
  pageTitle?: string;
  title: string;
}

/** Items of a section that share a heading, such as the form components. */
export interface NavigationGroup {
  items: NavigationItem[];
  label: string;
}

/**
 * A section lists its pages, or groups of pages, never both. `overview` is a page that lists the
 * others: it comes first in the sidebar.
 */
export type NavigationSection = { label: string; overview?: NavigationItem } & (
  | { groups?: never; items: NavigationItem[] }
  | { groups: NavigationGroup[]; items?: never }
);

/** The sidebar, in order. Previous and next links, the sitemap and the static pages follow it. */
export const NAVIGATION: NavigationSection[] = [
  {
    label: 'Get Started',
    items: [
      { title: 'Installation', href: '/docs/get-started/installation' },
      { title: 'Releases', href: '/docs/releases' },
    ],
  },
  {
    label: 'Theme',
    overview: { title: 'Overview', pageTitle: 'Theme', href: '/docs/theme' },
    items: [
      { title: 'Color tokens', href: '/docs/theme/tokens' },
      { title: 'Using with other CSS', href: '/docs/theme/integration' },
    ],
  },
  {
    label: 'Components',
    overview: { title: 'Overview', pageTitle: 'Components', href: '/docs/components' },
    groups: [
      { label: 'Actions', items: [{ title: 'Button', href: '/docs/components/button' }] },
      {
        label: 'Forms',
        items: [
          { title: 'Checkbox', href: '/docs/components/checkbox' },
          { title: 'Input', href: '/docs/components/input' },
          { title: 'InputNumber', href: '/docs/components/input-number' },
        ],
      },
      { label: 'Overlays', items: [{ title: 'Dialog', href: '/docs/components/dialog' }] },
    ],
  },
  {
    label: 'Utilities',
    overview: { title: 'Overview', pageTitle: 'Utilities', href: '/docs/utilities' },
    items: [
      { title: 'useFloating', href: '/docs/utilities/floating', code: true },
      { title: 'useAnchored', href: '/docs/utilities/anchored', code: true },
    ],
  },
];

/** Every page of the sidebar, in order. */
export const NAVIGATION_PAGES: NavigationItem[] = NAVIGATION.flatMap((section) => [
  ...(section.overview ? [section.overview] : []),
  ...(section.items ?? section.groups.flatMap((group) => group.items)),
]);

/** Where `/docs` and the header's Docs link go. */
export const DOCS_HOME_HREF: string = NAVIGATION_PAGES[0].href;
