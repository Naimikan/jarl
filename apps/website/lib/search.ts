import { BASE_PATH, NAVIGATION } from '@/constants';

/** The parts of Pagefind's browser API the search uses. The index is built in `postbuild`. */
interface PagefindSubResult {
  excerpt: string;
  title: string;
  url: string;
  /** One per matched word. A heading and a `SearchBoost` have a `weight` over 1. */
  // biome-ignore lint/style/useNamingConvention: Pagefind's name.
  weighted_locations: { balanced_score: number; location: number; weight: number }[];
}

interface PagefindResultData {
  /** The text of the page. A `location` counts its words. */
  content: string;
  excerpt: string;
  meta: { title?: string };
  // biome-ignore lint/style/useNamingConvention: Pagefind's name.
  sub_results: PagefindSubResult[];
  url: string;
  // biome-ignore lint/style/useNamingConvention: Pagefind's name.
  weighted_locations: PagefindSubResult['weighted_locations'];
}

interface Pagefind {
  debouncedSearch: (
    query: string,
    options?: object,
    debounceMs?: number,
  ) => Promise<{ results: { data: () => Promise<PagefindResultData>; id: string }[] } | null>;
  init: () => Promise<void>;
  options: (options: { excerptLength?: number }) => Promise<void>;
}

/** One place to go: a section of a page, or the page itself. */
export interface SearchHit {
  /** Excerpt with the matched words in `<mark>`, as Pagefind returns it. */
  excerpt: string;
  /** Where the page sits in the sidebar: its group, or its section. */
  group: string;
  id: string;
  page: string;
  /** For `router.push`: without the base path, which Next adds. */
  path: string;
  title: string;
  /** For `href`: with the base path, as Pagefind gives it. */
  url: string;
}

const PAGES_SHOWN = 8;
const SECTIONS_PER_PAGE = 3;

/** The `data-pagefind-weight` of a `SearchBoost`. */
export const BOOST_WEIGHT = 10;

let pagefind: Promise<Pagefind> | undefined;

/**
 * Loads Pagefind on first use. It only exists in a build: in `next dev` the import fails and the
 * search says so.
 */
export const loadPagefind = (): Promise<Pagefind> => {
  pagefind ??= import(/* webpackIgnore: true */ `${BASE_PATH}/_pagefind/pagefind.js`).then(
    async (module: Pagefind) => {
      await module.options({ excerptLength: 16 });
      await module.init();
      return module;
    },
  );
  pagefind.catch(() => {
    pagefind = undefined;
  });

  return pagefind;
};

/** Pagefind's URLs start with the path the site is served from, `/jarl` in production. */
const withoutBasePath = (url: string) =>
  url.startsWith(`${BASE_PATH}/`) ? url.slice(BASE_PATH.length) : url;

const groupOf = (path: string): string => {
  const page = path.split('#')[0].replace(/\/$/, '');

  for (const section of NAVIGATION) {
    if (page === section.overview?.href) {
      return section.label;
    }

    const groups = section.groups ?? [{ label: section.label, items: section.items }];

    for (const group of groups) {
      if (group.items.some((item) => page === item.href || page.startsWith(`${item.href}/`))) {
        return group.label;
      }
    }
  }

  return 'Docs';
};

/**
 * Whether the query only has words of a `SearchBoost` in the section, whole: "select" and "select dropdown", but not
 * "select all", nor "tab", which Pagefind takes for "tabs".
 */
const isNamedBy = (query: string, { weighted_locations }: PagefindSubResult, content: string) => {
  const words = content.toLowerCase().split(/\s+/);
  const names = weighted_locations
    .filter(({ weight }) => weight === BOOST_WEIGHT)
    .map(({ location }) => words[location]);

  // Pagefind leaves the punctuation out too.
  const asked = query.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [];

  return asked.every((word) => names.includes(word));
};

/**
 * The sections of a page that answer best: Pagefind gives them in the order of the page. Those with the words in
 * their heading go first, or a long section that only repeats them would win.
 */
const pickSections = (sections: PagefindSubResult[], page: string) => {
  const score = ({ weighted_locations: words }: PagefindSubResult, minWeight: number) =>
    words.reduce((sum, word) => (word.weight > minWeight ? sum + word.balanced_score : sum), 0);

  return (
    sections
      .toSorted((a, b) => score(b, 1) - score(a, 1) || score(b, 0) - score(a, 0))
      // A page and the section of its component in the API have the same name, and both go to the page.
      .filter(
        ({ title }, index, all) =>
          title !== page || all.findIndex((other) => other.title === page) === index,
      )
      .slice(0, SECTIONS_PER_PAGE)
  );
};

/**
 * Searches the docs. Resolves to `null` when a later call replaced this one before it finished, so
 * only the results of the last query are shown.
 */
export const searchDocs = async (query: string): Promise<SearchHit[] | null> => {
  const search = await (await loadPagefind()).debouncedSearch(query, {}, 150);

  if (!search) {
    return null;
  }

  const pages = await Promise.all(search.results.slice(0, PAGES_SHOWN).map((r) => r.data()));

  const hits = pages.flatMap((data) => {
    const page = data.meta.title ?? data.url;
    const group = groupOf(withoutBasePath(data.url));
    const sections =
      data.sub_results.length > 0
        ? pickSections(data.sub_results, page)
        : [{ ...data, title: page }];

    return sections.map((section) => {
      // The section under the page's own heading is the page: link to its top, not to `#<heading>`.
      const url = section.title === page ? data.url : section.url;

      return {
        excerpt: section.excerpt,
        group,
        id: section.url,
        isNamed: isNamedBy(query, section, data.content),
        page,
        path: withoutBasePath(url),
        title: section.title,
        url,
      };
    });
  });

  // Pagefind also counts how long a page is and how often it has the word, and a few names are in many pages.
  return hits.toSorted((a, b) => Number(b.isNamed) - Number(a.isNamed));
};
