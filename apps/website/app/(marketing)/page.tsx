import { IconArrowRight } from '@tabler/icons-react';
import Link from 'next/link';
import type { Metadata } from 'next';

import { InstallCommand } from '@/components/ui/InstallCommand';
import { pageMetadata } from '@/lib/metadata';
import { formatSize, getPackageSizes } from '@/lib/sizes';

import { StyleDemo } from './_components/StyleDemo';

import './home.css';

export const metadata: Metadata = pageMetadata({ path: '/' });

const EVERYTHING = '@jarl-ui/react: everything';

/** What the whole package adds to a bundle, measured at build time as in CI. */
const getFullSize = () => {
  const sizes = getPackageSizes();

  if (!sizes) {
    return null;
  }

  const entry = sizes.find(({ name }) => name === EVERYTHING);

  if (!entry) {
    throw new Error(`${EVERYTHING} is not in .size-limit.mjs.`);
  }

  return formatSize(entry.size);
};

export default function IndexPage() {
  const fullSize = getFullSize();

  return (
    <main className="home" id="content">
      <section className="home__intro home__container">
        <div className="home__start">
          <h1 className="home__title">
            Headless React components, <span className="home__accent">with an optional theme.</span>
          </h1>
          <p className="home__lead">
            Jarl components take care of behavior, keyboard support and ARIA, and render plain HTML.
            Style them with your own CSS, or add <code>@jarl-ui/theme</code> for a ready-made look.
          </p>
          <div className="home__actions">
            <Link className="jarl-button" data-color="blue" href="/docs/get-started/quick-start">
              Get started
              <IconArrowRight aria-hidden size={16} />
            </Link>
            <Link className="jarl-button" data-variant="outline" href="/docs/components">
              See the components
            </Link>
          </div>
          <InstallCommand />
        </div>
        <div>
          <h2 className="visually-hidden">The same form with three stylesheets</h2>
          <StyleDemo />
        </div>
      </section>

      <div className="home__facts home__container">
        <section className="home__fact">
          <h2>Keyboard and roles are built in</h2>
          <p>
            Each component follows the WAI-ARIA pattern for its widget, when there is one, and its
            page lists the keys and the attributes.
          </p>
          <Link href="/docs/get-started/project-status#accessibility">What the tests cover</Link>
        </section>
        <section className="home__fact">
          <h2>Your CSS can read every state</h2>
          <p>
            A disabled, invalid or open element says so in its HTML, so a plain selector is enough
            to style it.
          </p>
          <Link href="/docs/get-started/styling">How to style the components</Link>
        </section>
        <section className="home__fact">
          <h2>You ship what you import</h2>
          <p>
            Each component has its own entry point, and there are no runtime dependencies besides
            React.
            {fullSize &&
              ` All the components together are ${fullSize} of JavaScript, minified and compressed.`}
          </p>
          <Link href="/docs/get-started/project-status#bundle-size">
            The size of each component
          </Link>
        </section>
      </div>
    </main>
  );
}
