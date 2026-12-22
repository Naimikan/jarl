import { NAVIGATION, type NavigationItem, type NavigationSection } from '@/constants';
import type { PageMeta } from '@/lib/mdx';

/** A page of the catalog, with the first sentence of its lead. */
export interface CatalogItem extends NavigationItem {
  description: string;
}

export interface CatalogGroup {
  /** The anchor of the group on its section's overview page. */
  id: string;
  items: CatalogItem[];
  label: string;
}

export interface CatalogSection {
  groups: CatalogGroup[];
  label: string;
  overview: NavigationItem;
}

const slugify = (text: string) =>
  text
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, '-')
    .replaceAll(/^-|-$/g, '');

// The first sentence of the page's lead. Leads start with a plain sentence, without abbreviations.
const describe = async (item: NavigationItem): Promise<CatalogItem> => {
  if (!item.href.startsWith('/docs/')) {
    throw new Error(`${item.href} is not a docs page`);
  }

  // Imported here rather than with getDocBySlug, whose notFound() would turn the page into a 404.
  const { meta } = (await import(
    `@/content/docs/${item.href.slice('/docs/'.length)}/page.mdx`
  )) as {
    meta?: PageMeta;
  };

  if (!meta?.description) {
    throw new Error(`${item.href} has no lead paragraph to describe it in the catalog`);
  }

  return { ...item, description: meta.description.split(/(?<=[.?!])\s/)[0] as string };
};

const find = (label: string): NavigationSection & { overview: NavigationItem } => {
  const section = NAVIGATION.find((item) => item.label === label);

  if (!section?.overview) {
    throw new Error(`The navigation has no "${label}" section with an overview page`);
  }

  return { ...section, overview: section.overview };
};

/**
 * A section of the sidebar (Components, Utilities) with the lead of each page, read at build time. A
 * section in groups keeps them; a flat one is a single group named after the section.
 */
export const getCatalogSection = async (label: string): Promise<CatalogSection> => {
  const section = find(label);
  const groups = section.groups ?? [{ label: section.label, items: section.items }];

  return {
    label: section.label,
    overview: section.overview,
    groups: await Promise.all(
      groups.map(async (group) => ({
        id: slugify(group.label),
        label: group.label,
        items: await Promise.all(group.items.map(describe)),
      })),
    ),
  };
};
