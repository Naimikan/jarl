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

/** A section lists its pages, or groups of pages, never both. */
export type NavigationSection =
  | { groups?: never; items: NavigationItem[]; label: string }
  | { groups: NavigationGroup[]; items?: never; label: string };

/** The sidebar, in order. Previous and next links, the sitemap and the static pages follow it. */
export const NAVIGATION: NavigationSection[] = [
  {
    label: 'Get Started',
    items: [
      { title: 'Quick start', href: '/docs/get-started/quick-start' },
      { title: 'Styling', href: '/docs/get-started/styling' },
      { title: 'Work with AI', href: '/docs/get-started/work-with-ai' },
      { title: 'Project status', href: '/docs/get-started/project-status' },
      { title: 'Releases', href: '/docs/releases' },
    ],
  },
  {
    label: 'Theme',
    items: [
      { title: 'Overview', pageTitle: 'Theme', href: '/docs/theme' },
      { title: 'Color tokens', href: '/docs/theme/tokens' },
      { title: 'Using with other CSS', href: '/docs/theme/integration' },
    ],
  },
  {
    label: 'Components',
    groups: [
      { label: 'Actions', items: [{ title: 'Button', href: '/docs/components/button' }] },
      {
        label: 'Forms',
        items: [
          { title: 'Checkbox', href: '/docs/components/checkbox' },
          { title: 'Input', href: '/docs/components/input' },
          { title: 'InputNumber', href: '/docs/components/input-number' },
          { title: 'Switch', href: '/docs/components/switch' },
        ],
      },
      {
        label: 'Overlays',
        items: [
          { title: 'Dialog', href: '/docs/components/dialog' },
          { title: 'Tooltip', href: '/docs/components/tooltip' },
        ],
      },
    ],
  },
  {
    label: 'Utilities',
    items: [
      { title: 'useFloating', href: '/docs/utilities/floating', code: true },
      { title: 'useAnchored', href: '/docs/utilities/anchored', code: true },
    ],
  },
];

/** Every page of the sidebar, in order. */
export const NAVIGATION_PAGES: NavigationItem[] = NAVIGATION.flatMap(
  (section) => section.items ?? section.groups.flatMap((group) => group.items),
);

/** Where `/docs` and the header's Docs link go. */
export const DOCS_HOME_HREF: string = NAVIGATION_PAGES[0].href;
