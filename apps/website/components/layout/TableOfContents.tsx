'use client';

import { IconChevronDown } from '@tabler/icons-react';
import { type FocusEvent, type MouseEvent, useEffect, useMemo, useRef, useState } from 'react';

import './TableOfContents.css';

export interface Heading {
  children?: Heading[];
  id: string;
  value: string;
}

export interface TableOfContentsProps {
  /** The sections of the page (`h2`), with their own (`h3`). */
  contents: Heading[];
}

/**
 * The last heading that scrolled past what is sticky at the top, or the last one once the page reaches
 * its end: the last sections may be too short to scroll that far. None above the first one.
 */
const useActiveHeading = (contents: Heading[]) => {
  const headings = useMemo(
    () => contents.flatMap((section) => [section, ...(section.children ?? [])]),
    [contents],
  );
  const [active, setActive] = useState<Heading>();

  useEffect(() => {
    let frame = 0;

    const update = () => {
      const root = document.documentElement;

      if (window.scrollY > 0 && window.scrollY + root.clientHeight >= root.scrollHeight - 1) {
        setActive(headings.at(-1));
        return;
      }

      // Where following a link to a heading leaves it, and a little more.
      const offset = Number.parseFloat(getComputedStyle(root).scrollPaddingTop) + 24;
      let current: Heading | undefined;

      for (const heading of headings) {
        const element = document.getElementById(heading.id);

        if (element && element.getBoundingClientRect().top <= offset) {
          current = heading;
        }
      }

      setActive(current);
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
  }, [headings]);

  return active;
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

interface TocListProps {
  active?: Heading;
  contents: Heading[];
  onNavigate?: (event: MouseEvent) => void;
}

const TocList = ({ active, contents, onNavigate }: TocListProps) => {
  const renderLink = ({ id, value }: Heading) => (
    <a
      aria-current={(active ?? contents[0])?.id === id ? 'true' : undefined}
      className="toc__link"
      href={`#${id}`}
      onClick={onNavigate}
    >
      {value}
    </a>
  );

  return (
    <ul className="toc__list">
      {contents.map((section) => (
        <li key={section.id}>
          {renderLink(section)}
          {section.children && section.children.length > 0 && (
            <ul className="toc__list toc__list--nested">
              {section.children.map((child) => (
                <li key={child.id}>{renderLink(child)}</li>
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
  const active = useActiveHeading(contents);
  const sidebarRef = useRef<HTMLDivElement>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: scroll whenever the current section changes
  useEffect(() => {
    // Someone using the list would lose their place. A press on the list itself leaves the focus on it.
    if (sidebarRef.current && !sidebarRef.current.matches(':hover, :has(:focus)')) {
      centerCurrentLink(sidebarRef.current);
    }
  }, [active]);

  if (contents.length === 0) {
    return null;
  }

  return (
    // Firefox makes an element that scrolls a Tab stop with no name, even with links inside.
    <div className="toc" ref={sidebarRef} tabIndex={-1}>
      <nav aria-labelledby="toc-title">
        <p className="toc__title" id="toc-title">
          On this page
        </p>
        <TocList active={active} contents={contents} />
      </nav>
    </div>
  );
};

/**
 * A bar with the current section, where the sidebar does not fit. It is a `<details>`, so it also opens the
 * list before the page hydrates.
 */
export const CompactTableOfContents = ({ contents }: TableOfContentsProps) => {
  const active = useActiveHeading(contents);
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
      // Safari leaves the focus on the body after a press on the summary. Anywhere else, Escape is not for the list.
      const isOurs = activeElement === body || details?.contains(activeElement);

      // A layer above, such as the search, has handled it.
      if (event.key === 'Escape' && !event.defaultPrevented && details?.open && isOurs) {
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

  if (contents.length === 0) {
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
    const next = event.relatedTarget;

    // No related target when the window loses the focus, or on a press on something that takes none. A layer
    // opened above, such as the search, leaves the list open below it.
    if (
      next instanceof Element &&
      !event.currentTarget.contains(next) &&
      !next.closest(':popover-open')
    ) {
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
        {active && <span className="toc-compact__section">{active.value}</span>}
        <IconChevronDown aria-hidden className="toc-compact__icon" size={16} />
      </summary>
      <nav aria-label="On this page" className="toc-compact__panel" ref={panelRef} tabIndex={-1}>
        <TocList active={active} contents={contents} onNavigate={onNavigate} />
      </nav>
    </details>
  );
};
