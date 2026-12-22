import Link from 'next/link';

import { NAVIGATION, type NavigationGroup } from '@/constants';
import type { PageMeta } from '@/lib/mdx';

const section = (label: string) => {
  const found = NAVIGATION.find((item) => item.label === label);

  if (!found) {
    throw new Error(`The navigation has no "${label}" section`);
  }

  return found;
};

const components = section('Components');
const utilities = section('Utilities');

if (!(components.groups && utilities.items)) {
  throw new Error('The home expects Components in groups and Utilities as a list of pages');
}

// The components by group, then the utilities: the same pages, in the same order, as the sidebar.
const GROUPS: NavigationGroup[] = [
  ...components.groups,
  { label: utilities.label, items: utilities.items },
];

// The first sentence of the page's lead. Leads start with a plain sentence, without abbreviations.
const descriptionOf = async (href: string) => {
  if (!href.startsWith('/docs/')) {
    throw new Error(`${href} is not a docs page`);
  }

  // Imported here rather than with getDocBySlug, whose notFound() would turn the home into a 404.
  const { meta } = (await import(`@/content/docs/${href.slice('/docs/'.length)}/page.mdx`)) as {
    meta?: PageMeta;
  };

  if (!meta?.description) {
    throw new Error(`${href} has no lead paragraph to describe it on the home page`);
  }

  return meta.description.split(/(?<=[.?!])\s/)[0];
};

export const ComponentList = async () => {
  const groups = await Promise.all(
    GROUPS.map(async (group) => ({
      ...group,
      items: await Promise.all(
        group.items.map(async (item) => ({ ...item, description: await descriptionOf(item.href) })),
      ),
    })),
  );

  return (
    <section aria-labelledby="home-components" className="home__components">
      <h2 id="home-components">Components and utilities</h2>
      <div className="home__groups">
        {groups.map((group) => (
          <div key={group.label}>
            <h3>{group.label}</h3>
            <ul>
              {group.items.map((item) => (
                <li key={item.href}>
                  <Link href={item.href}>{item.code ? <code>{item.title}</code> : item.title}</Link>
                  <p>{item.description}</p>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
};
