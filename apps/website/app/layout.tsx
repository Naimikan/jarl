import { IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google';
import type { ReactNode } from 'react';

import { Header } from '@/components/layout/Header';
import { ROOT_METADATA, VIEWPORT } from '@/lib/metadata';
import { THEME_SCRIPT } from '@/lib/theme';

import '@/styles/globals.css';

// Downloaded at build time and served from this site: no request to Google from the browser.
// `optional`: with `swap`, a font that arrives late moves the text someone is reading. On a slow connection,
// the visit keeps the fonts of the system until a page is loaded again: the links of the site do not.
const plexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  display: 'optional',
  variable: '--font-plex-sans',
});
const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  display: 'optional',
  // Next.js makes it from Arial, which is not monospaced: the ones of `--site-font-mono` are.
  adjustFontFallback: false,
  variable: '--font-plex-mono',
});

interface RootLayoutProps {
  children: ReactNode;
}

export default function RootLayout({ children }: RootLayoutProps) {
  return (
    <html
      className={`${plexSans.variable} ${plexMono.variable}`}
      data-scroll-behavior="smooth"
      dir="ltr"
      lang="en"
      suppressHydrationWarning
    >
      <head>
        <script
          // biome-ignore lint/security/noDangerouslySetInnerHtml: applies a stored theme before the first paint.
          // biome-ignore lint/style/useNamingConvention: React's API name.
          dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }}
        />
      </head>
      <body>
        <a className="skip-link" href="#content">
          Skip to content
        </a>
        <Header />
        {children}
      </body>
    </html>
  );
}

export { ROOT_METADATA as metadata, VIEWPORT as viewport };
