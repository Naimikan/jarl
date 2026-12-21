'use client';

import { useEffect, useState } from 'react';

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
 * Highlights the last heading that scrolled past the header, or the last one once the page reaches
 * its end: the last sections may be too short to scroll that far.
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

      const offset = Number.parseFloat(getComputedStyle(root).fontSize) * 6;
      let current: string | undefined;

      for (const id of ids) {
        const element = document.getElementById(id);

        if (element && element.getBoundingClientRect().top <= offset) {
          current = id;
        }
      }

      setActiveId(current ?? ids[0]);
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

export const TableOfContents = ({ contents }: TableOfContentsProps) => {
  const sections = contents.flatMap((node) => node.children ?? []);
  const entries = sections.flatMap((section) => [section, ...(section.children ?? [])]);
  const ids = useHeadingIds(entries.map(toId));
  const activeId = useActiveId(ids);

  if (sections.length === 0) {
    return null;
  }

  const renderLink = (heading: Heading) => {
    const id = ids[entries.indexOf(heading)] ?? toId(heading);

    return (
      <a aria-current={activeId === id ? 'true' : undefined} className="toc__link" href={`#${id}`}>
        {heading.value}
      </a>
    );
  };

  return (
    <aside className="toc">
      <nav aria-labelledby="toc-title">
        <p className="toc__title" id="toc-title">
          On this page
        </p>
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
      </nav>
    </aside>
  );
};
