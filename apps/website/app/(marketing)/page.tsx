import type { Metadata } from 'next';
import Link from 'next/link';

import { REPOSITORY_URL } from '@/constants';
import { pageMetadata } from '@/lib/metadata';
import { ButtonDemo } from './_components/ButtonDemo';
import { InstallCommand } from './_components/InstallCommand';

import './home.css';

const DEMO_CODE = `import { Button } from '@jarl/react/button';
import { buttonTheme } from '@jarl/theme';

<Button {...buttonTheme({ color: 'blue' })}>Save</Button>
<Button {...buttonTheme({ variant: 'outline' })}>Cancel</Button>
<Button disabled {...buttonTheme({ color: 'red', variant: 'ghost' })}>
  Delete
</Button>`;

export const metadata: Metadata = pageMetadata({ path: '/' });

export default function IndexPage() {
  return (
    <main className="home">
      <section className="home__intro">
        <h1 className="home__title">Headless React components, with an optional theme.</h1>
        <p className="home__lead">
          Jarl components take care of behavior, keyboard support and ARIA, and render plain HTML.
          Style them with your own CSS, or add <code>@jarl/theme</code> for a ready-made look.
        </p>
        <div className="home__actions">
          <Link className="jarl-button" data-color="blue" href="/docs/get-started/installation">
            Get started
          </Link>
          <a className="jarl-button" data-variant="ghost" href={REPOSITORY_URL}>
            GitHub
          </a>
        </div>
        <InstallCommand />
      </section>

      <section aria-label="Example" className="home__demo demo">
        <ButtonDemo />
        <pre className="demo__code">
          <code>{DEMO_CODE}</code>
        </pre>
      </section>

      <section className="home__packages">
        <div>
          <h2>@jarl/react</h2>
          <p>
            Components and hooks that follow the WAI-ARIA patterns. No styles: every state is a{' '}
            <code>data-*</code> attribute you can target from CSS.
          </p>
        </div>
        <div>
          <h2>@jarl/theme</h2>
          <p>
            Design tokens and component styles in plain CSS, for light and dark mode, inside a
            cascade layer your own CSS overrides.
          </p>
        </div>
        <div>
          <h2>Documentation</h2>
          <p>
            Every component page covers its anatomy, examples, keyboard support and API. Start with{' '}
            <Link href="/docs/components/button">Button</Link>.
          </p>
        </div>
      </section>
    </main>
  );
}
