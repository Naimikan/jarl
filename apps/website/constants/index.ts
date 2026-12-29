export const isProduction = process.env.NODE_ENV === 'production';

/** Where GitHub Pages serves the site; `basePath` in `next.config.mjs` must match. */
export const SITE_URL = 'https://naimikan.github.io/jarl';
export const BASE_PATH = isProduction ? '/jarl' : '';

export const OWNER_URL = 'https://github.com/Naimikan';
export const REPOSITORY_URL = 'https://github.com/Naimikan/jarl';

export interface NavigationItem {
  /** Shows the title as code, for a page named after a hook (`useFloating`). */
  code?: boolean;
  /** One line on what a component is for, on the Components page. */
  description?: string;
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

/** A section lists its pages, or groups of pages after a page about all of them, never both. */
export type NavigationSection =
  | { groups?: never; items: NavigationItem[]; label: string; overview?: never }
  | { groups: NavigationGroup[]; items?: never; label: string; overview: NavigationItem };

/** The sidebar, in order. Previous and next links, the sitemap and the static pages follow it. */
export const NAVIGATION: NavigationSection[] = [
  {
    label: 'Get Started',
    items: [
      { title: 'Quick start', href: '/docs/get-started/quick-start' },
      { title: 'Styling', href: '/docs/get-started/styling' },
      { title: 'Composition', href: '/docs/get-started/composition' },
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
    overview: { title: 'Overview', pageTitle: 'Components', href: '/docs/components' },
    groups: [
      {
        label: 'Actions',
        items: [
          {
            title: 'Button',
            href: '/docs/components/button',
            description: 'Runs an action, such as saving or opening a dialog.',
          },
        ],
      },
      {
        label: 'Forms',
        items: [
          {
            title: 'Checkbox',
            href: '/docs/components/checkbox',
            description: 'Turns an option on or off, or picks several from a list.',
          },
          {
            title: 'Field',
            href: '/docs/components/field',
            description: 'Links a control with its label, its help and its error.',
          },
          {
            title: 'Input',
            href: '/docs/components/input',
            description: 'Takes a line of text, with an icon or a unit beside it.',
          },
          {
            title: 'InputNumber',
            href: '/docs/components/input-number',
            description: 'Takes a number, with steps, limits and formatting.',
          },
          {
            title: 'Radio',
            href: '/docs/components/radio',
            description: 'Picks one option from a short list.',
          },
          {
            title: 'Switch',
            href: '/docs/components/switch',
            description: 'Turns a setting on or off right away.',
          },
          {
            title: 'Textarea',
            href: '/docs/components/textarea',
            description: 'Takes several lines of text, and can grow with them.',
          },
        ],
      },
      {
        label: 'Overlays',
        items: [
          {
            title: 'Dialog',
            href: '/docs/components/dialog',
            description: 'Shows a form, a confirmation or details above the page.',
          },
          {
            title: 'Tooltip',
            href: '/docs/components/tooltip',
            description: 'Shows a short message about a control on hover or focus.',
          },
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

/** The pages of a section, in order. */
export const getSectionPages = (section: NavigationSection): NavigationItem[] =>
  section.items ?? [section.overview, ...section.groups.flatMap((group) => group.items)];

/** Every page of the sidebar, in order. */
export const NAVIGATION_PAGES: NavigationItem[] = NAVIGATION.flatMap(getSectionPages);

/** A group of pages by its label, such as Forms. A label that is not in `NAVIGATION` fails the build. */
export const getComponentGroup = (label: string): NavigationGroup => {
  const group = NAVIGATION.flatMap((section) => section.groups ?? []).find(
    (candidate) => candidate.label === label,
  );

  if (!group) {
    throw new Error(`No group of NAVIGATION is called "${label}"`);
  }

  return group;
};

/** Where the header's Docs link goes, and `/docs/`, in `public/docs/index.html`. */
export const DOCS_HOME_HREF: string = NAVIGATION_PAGES[0].href;
