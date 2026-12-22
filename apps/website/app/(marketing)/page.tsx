import Link from 'next/link';
import { Fragment } from 'react';
import type { MDXComponents } from 'mdx/types';
import type { Metadata } from 'next';

import { REPOSITORY_URL } from '@/constants';
import { pageMetadata } from '@/lib/metadata';

import { ButtonDemo } from './_components/ButtonDemo';
import ThemedCode from './_components/code/themed.mdx';
import UnstyledCode from './_components/code/unstyled.mdx';
import { InstallCommand } from './_components/InstallCommand';

import './home.css';

export const metadata: Metadata = pageMetadata({ path: '/' });

// Highlighted by the same MDX pipeline as the docs, without the prose wrapper or the code block bar.
const DEMO_CODE: MDXComponents = { wrapper: Fragment, pre: (props) => <pre {...props} /> };

export default function IndexPage() {
  return (
    <main className="home" id="content">
      <section className="home__intro">
        <h1 className="home__title">
          Headless React components,{' '}
          <span className="home__title-accent">with an optional theme.</span>
        </h1>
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
        <p className="home__install-note">
          Not on npm yet: see <Link href="/docs/releases">Releases</Link>.
        </p>
      </section>

      <section aria-label="Example" className="home__demo demo">
        <ButtonDemo
          code={{
            unstyled: <UnstyledCode components={DEMO_CODE} />,
            themed: <ThemedCode components={DEMO_CODE} />,
          }}
        />
      </section>

      <section className="home__packages">
        <div>
          <h2>@jarl/react</h2>
          <p>
            Components and hooks that follow the WAI-ARIA patterns. Button, Checkbox and Dialog ship
            no styles and expose every state as a <code>data-*</code> attribute you can target from
            CSS. Input still ships some CSS of its own, which moves to <code>@jarl/theme</code>.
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
            The pages of Button, Checkbox and Dialog cover their anatomy, examples, keyboard support
            and API; the Input pages get the same once Input moves to the Button model. Start with{' '}
            <Link href="/docs/components/button">Button</Link>.
          </p>
        </div>
      </section>
    </main>
  );
}
