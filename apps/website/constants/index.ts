export const isProduction = process.env.NODE_ENV === 'production';

/** Where GitHub Pages serves the site; `basePath` in `next.config.mjs` must match. */
export const SITE_URL = 'https://naimikan.github.io/jarl';
export const BASE_PATH = isProduction ? '/jarl' : '';

export const OWNER_URL = 'https://github.com/Naimikan';
export const REPOSITORY_URL = 'https://github.com/Naimikan/jarl';

export interface NavigationItem {
  href: string;
  title: string;
}

export interface NavigationSection {
  items: NavigationItem[];
  label: string;
  type: 'separator';
}

export const NAVIGATION: NavigationSection[] = [
  {
    label: 'Get Started',
    type: 'separator',
    items: [
      { title: 'Installation', href: '/docs/get-started/installation' },
      { title: 'Theme', href: '/docs/theme' },
      { title: 'Color tokens', href: '/docs/theme/tokens' },
      { title: 'Using with other CSS', href: '/docs/theme/integration' },
      { title: 'Releases', href: '/docs/releases' },
    ],
  },
  {
    label: 'Components',
    type: 'separator',
    items: [
      { title: 'Anchored Element', href: '/docs/components/anchored-element' },
      { title: 'Button', href: '/docs/components/button' },
      { title: 'Checkbox', href: '/docs/components/checkbox' },
      { title: 'Floating', href: '/docs/components/floating' },
      { title: 'Input', href: '/docs/components/input' },
      { title: 'InputNumber', href: '/docs/components/input-number' },
      { title: 'Modal', href: '/docs/components/modal' },
    ],
  },
];
