import { IconArrowRight, IconBrandGithub } from '@tabler/icons-react';
import Link from 'next/link';
import { Fragment } from 'react';
import type { MDXComponents } from 'mdx/types';
import type { Metadata } from 'next';

import { InstallCommand } from '@/components/ui/InstallCommand';
import { REPOSITORY_URL } from '@/constants';
import { pageMetadata } from '@/lib/metadata';

import FormCode from './_components/code/form.mdx';
import { HomeSizes } from './_components/HomeSizes';
import { StateDemo } from './_components/StateDemo';
import { StyleDemo } from './_components/StyleDemo';

import './home.css';

export const metadata: Metadata = pageMetadata({ path: '/' });

// Highlighted by the same MDX pipeline as the docs, without the prose wrapper or the code block bar.
const CODE_COMPONENTS: MDXComponents = { wrapper: Fragment, pre: (props) => <pre {...props} /> };

export default function IndexPage() {
  return (
    <main className="home" id="content">
      <section className="home__intro home__container">
        <h1 className="home__title">
          Headless React components, <span className="home__accent">with an optional theme.</span>
        </h1>
        <div className="home__start">
          <p className="home__lead">
            Jarl components take care of behavior, keyboard support and ARIA, and render plain HTML.
            Style them with your own CSS, or add <code>@jarl-ui/theme</code> for a ready-made look.
          </p>
          <div className="home__actions">
            <Link className="jarl-button" data-color="blue" href="/docs/get-started/quick-start">
              Get started
              <IconArrowRight aria-hidden size={16} />
            </Link>
            <a className="jarl-button" data-variant="ghost" href={REPOSITORY_URL}>
              <IconBrandGithub aria-hidden size={16} />
              GitHub
            </a>
          </div>
          <InstallCommand />
        </div>
      </section>

      <section aria-labelledby="home-styles" className="home__container">
        <h2 className="visually-hidden" id="home-styles">
          The same form with three stylesheets
        </h2>
        <StyleDemo />
      </section>

      <section className="home__container">
        <div className="home__jsx">
          <div className="home__text">
            <h2>One piece of JSX for the three</h2>
            <p>
              The three forms render these components, with the same HTML. Labels and layout are
              left out here. The theme is one stylesheet in the <code>jarl</code> cascade layer, so
              your own CSS wins without extra specificity.
            </p>
            <p>
              <Link href="/docs/get-started/styling">How to style the components</Link>
            </p>
          </div>
          <div className="home__box home__code">
            <FormCode components={CODE_COMPONENTS} />
          </div>
        </div>
      </section>

      <section className="home__section home__states home__container">
        <div className="home__text">
          <h2>Your CSS can read every state</h2>
          <p>
            A disabled, invalid or open element says so with a <code>data-*</code> attribute. What
            the browser already tells CSS stays native, like <code>:checked</code>. Variants are
            attributes too: you pass <code>data-variant</code> and the theme, or your CSS, styles
            it.
          </p>
          <p>
            At 1, the button that takes a seat away is disabled. Add one and watch the attributes
            change.
          </p>
        </div>
        <div className="home__box">
          <StateDemo />
        </div>
      </section>

      <section className="home__section home__sizes home__container">
        <div className="home__text">
          <h2>You ship what you import</h2>
          <p>
            No runtime dependencies besides React, and each component has its own entry point. These
            sizes are the JavaScript, minified and compressed with brotli, without React.
          </p>
          <p>
            <Link href="/docs/get-started/project-status#bundle-size">
              The size of each component
            </Link>
          </p>
        </div>
        <HomeSizes />
      </section>
    </main>
  );
}
