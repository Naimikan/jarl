'use client';

import { IconChevronDown } from '@tabler/icons-react';
import { type FocusEvent, type MouseEvent, useEffect, useRef, useState } from 'react';

import './TableOfContents.css';

export interface Heading {
  children?: Heading[];
  data: {
    id: string;
  };
  depth: number;
  value: string;
}

export interface TableOfContentsProps {
  contents: Heading[];
}

/** A guess used before hydration. rehype-slug numbers duplicates (`button-1`), so the real ids come from the DOM. */
const toId = (heading: Heading) => heading.value.toLowerCase().replace(/\s+/g, '-');

/**
 * The ids rehype-slug gave the listed headings, in document order. Only Markdown headings get the
 * `.anchor` link: headings rendered by the examples (a dialog's title) have ids too.
 */
const useHeadingIds = (fallback: string[]) => {
  const [ids, setIds] = useState(fallback);

  useEffect(() => {
    const headings = document.querySelectorAll<HTMLElement>(
      '.prose :is(h2, h3)[id]:has(> .anchor)',
    );
    const domIds = Array.from(headings, (heading) => heading.id);

    if (domIds.length === fallback.length) {
      setIds(domIds);
    }
  }, [fallback.length]);

  return ids;
};

/**
 * The last heading that scrolled past what is sticky at the top, or the last one once the page reaches
 * its end: the last sections may be too short to scroll that far. None above the first one.
 */
const useActiveId = (ids: string[]) => {
  const [activeId, setActiveId] = useState<string>();

  useEffect(() => {
    let frame = 0;

    const update = () => {
      const root = document.documentElement;

      if (window.scrollY > 0 && window.scrollY + root.clientHeight >= root.scrollHeight - 1) {
        setActiveId(ids.at(-1));
        return;
      }

      // Where following a link to a heading leaves it, and a little more.
      const offset = Number.parseFloat(getComputedStyle(root).scrollPaddingTop) + 24;
      let current: string | undefined;

      for (const id of ids) {
        const element = document.getElementById(id);

        if (element && element.getBoundingClientRect().top <= offset) {
          current = id;
        }
      }

      setActiveId(current);
    };

    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('scroll', onScroll);
    };
  }, [ids]);

  return activeId;
};

/** Moves a list that scrolls, and never the page, as `scrollIntoView` could. */
const centerCurrentLink = (list: HTMLElement) => {
  const link = list.querySelector('[aria-current]');

  if (link) {
    const { height, top } = link.getBoundingClientRect();
    const start = list.getBoundingClientRect().top;

    list.scrollTop += top + height / 2 - start - list.clientHeight / 2;
  }
};

/** The listed headings, and the ids rehype-slug gave them. */
const useEntries = (contents: Heading[]) => {
  const sections = contents.flatMap((node) => node.children ?? []);
  const entries = sections.flatMap((section) => [section, ...(section.children ?? [])]);
  const ids = useHeadingIds(entries.map(toId));

  return { entries, ids, sections };
};

interface TocListProps {
  activeId?: string;
  entries: Heading[];
  ids: string[];
  onNavigate?: (event: MouseEvent) => void;
  sections: Heading[];
}

const TocList = ({ activeId, entries, ids, onNavigate, sections }: TocListProps) => {
  const renderLink = (heading: Heading) => {
    const id = ids[entries.indexOf(heading)] ?? toId(heading);

    return (
      <a
        aria-current={(activeId ?? ids[0]) === id ? 'true' : undefined}
        className="toc__link"
        href={`#${id}`}
        onClick={onNavigate}
      >
        {heading.value}
      </a>
    );
  };

  return (
    <ul className="toc__list">
      {sections.map((section) => (
        <li key={entries.indexOf(section)}>
          {renderLink(section)}
          {section.children && section.children.length > 0 && (
            <ul className="toc__list toc__list--nested">
              {section.children.map((child) => (
                <li key={entries.indexOf(child)}>{renderLink(child)}</li>
              ))}
            </ul>
          )}
        </li>
      ))}
    </ul>
  );
};

/** The sidebar on wide screens. It scrolls along with the page, to keep the current section in view. */
export const TableOfContents = ({ contents }: TableOfContentsProps) => {
  const { entries, ids, sections } = useEntries(contents);
  const activeId = useActiveId(ids);
  const sidebarRef = useRef<HTMLElement>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll whenever the current section changes
  useEffect(() => {
    // Someone using the list would lose their place.
    if (sidebarRef.current && !sidebarRef.current.matches(':hover, :focus-within')) {
      centerCurrentLink(sidebarRef.current);
    }
  }, [activeId]);

  if (sections.length === 0) {
    return null;
  }

  return (
    <aside className="toc" ref={sidebarRef}>
      <nav aria-labelledby="toc-title">
        <p className="toc__title" id="toc-title">
          On this page
        </p>
        <TocList activeId={activeId} entries={entries} ids={ids} sections={sections} />
      </nav>
    </aside>
  );
};

/**
 * A bar with the current section, where the sidebar does not fit. It is a `<details>`, so it also opens the
 * list before the page hydrates.
 */
export const CompactTableOfContents = ({ contents }: TableOfContentsProps) => {
  const { entries, ids, sections } = useEntries(contents);
  const activeId = useActiveId(ids);
  const activeEntry = entries.find((_, index) => ids[index] === activeId);
  const detailsRef = useRef<HTMLDetailsElement>(null);
  const panelRef = useRef<HTMLElement>(null);

  const close = () => {
    if (detailsRef.current) {
      detailsRef.current.open = false;
    }
  };

  useEffect(() => {
    // When the press ends: a scroll with a finger starts as one.
    const onPointerUp = (event: PointerEvent) => {
      const details = detailsRef.current;

      if (event.button === 0 && details?.open && !details.contains(event.target as Node)) {
        details.open = false;
      }
    };

    const onKeyDown = (event: KeyboardEvent) => {
      const details = detailsRef.current;
      const { activeElement, body } = document;
      // A press on the padding of the list leaves the focus on the body. Anywhere else, Escape is not for the list.
      const isOurs = activeElement === body || details?.contains(activeElement);

      if (event.key === 'Escape' && details?.open && isOurs) {
        details.open = false;
        details.querySelector('summary')?.focus();
      }
    };

    document.addEventListener('pointerup', onPointerUp);
    document.addEventListener('keydown', onKeyDown);

    return () => {
      document.removeEventListener('pointerup', onPointerUp);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, []);

  if (sections.length === 0) {
    return null;
  }

  const onToggle = () => {
    if (detailsRef.current?.open && panelRef.current) {
      centerCurrentLink(panelRef.current);
    }
  };

  const onNavigate = (event: MouseEvent) => {
    // These open the section in another tab.
    if (!(event.ctrlKey || event.metaKey || event.shiftKey)) {
      close();
    }
  };

  const onBlur = (event: FocusEvent) => {
    // No related target when the window loses the focus, or on a press on something that takes none.
    if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
      close();
    }
  };

  return (
    <details
      className="toc-compact"
      data-pagefind-ignore
      onBlur={onBlur}
      onToggle={onToggle}
      ref={detailsRef}
    >
      <summary className="toc-compact__summary">
        <span className="toc-compact__label">On this page</span>{' '}
        {activeEntry && <span className="toc-compact__section">{activeEntry.value}</span>}
        <IconChevronDown aria-hidden className="toc-compact__icon" size={16} />
      </summary>
      <nav aria-label="On this page" className="toc-compact__panel" ref={panelRef}>
        <TocList
          activeId={activeId}
          entries={entries}
          ids={ids}
          onNavigate={onNavigate}
          sections={sections}
        />
      </nav>
    </details>
  );
};
