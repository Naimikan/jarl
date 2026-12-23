'use client';

import { IconSearch } from '@tabler/icons-react';
import { useRouter } from 'next/navigation';
import {
  type ChangeEvent,
  type KeyboardEvent,
  type MouseEvent,
  useEffect,
  useEffectEvent,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';

import { Dialog, DialogContent, DialogTrigger } from '@jarl/react/dialog';
import { dialogTheme } from '@jarl/theme';

import { loadPagefind, type SearchHit, searchDocs } from '@/lib/search';

import './Search.css';

type Status = 'idle' | 'done' | 'unavailable';

const subscribeToNothing = () => () => {};
const isApple = () => /Mac|iPhone|iPad/.test(navigator.userAgent);

/** Whether a key press goes to a field, where `/` is text and not the shortcut. */
const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName));

/** The hits in the order they are shown: grouped by where the page sits in the sidebar. */
const groupHits = (hits: SearchHit[]) => {
  const groups = new Map<string, SearchHit[]>();

  for (const hit of hits) {
    groups.set(hit.group, [...(groups.get(hit.group) ?? []), hit]);
  }

  return [...groups];
};

/**
 * The docs search: a field in the header that opens a dialog, also with Ctrl K, ⌘K or `/`. The
 * results follow the WAI-ARIA combobox pattern: focus stays in the field and the arrow keys move
 * through the results.
 */
export const Search = () => {
  const router = useRouter();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [hits, setHits] = useState<SearchHit[]>([]);
  // The query the results are for: the field may be ahead of it while the next search runs.
  const [searched, setSearched] = useState('');
  const [status, setStatus] = useState<Status>('idle');
  const [active, setActive] = useState(0);
  // Only the latest search may update the results: an earlier one can finish after it.
  const latestSearch = useRef(0);
  const apple = useSyncExternalStore(subscribeToNothing, isApple, () => false);

  const listId = `${id}-results`;
  const grouped = groupHits(hits);
  const ordered = grouped.flatMap(([, groupHits]) => groupHits);
  const optionId = (index: number) => `${id}-result-${index}`;
  const hasResults = status === 'done' && ordered.length > 0;

  const openSearch = (next: boolean) => {
    setOpen(next);

    if (next) {
      loadPagefind().then(
        () => setStatus((current) => (current === 'unavailable' ? 'idle' : current)),
        () => setStatus('unavailable'),
      );
    }
  };

  const onShortcut = useEffectEvent((event: globalThis.KeyboardEvent) => {
    const shortcut =
      (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey)) ||
      (event.key === '/' && !event.metaKey && !event.ctrlKey && !isTyping(event.target));

    if (shortcut && !event.defaultPrevented) {
      event.preventDefault();
      openSearch(true);
    }
  });

  useEffect(() => {
    document.addEventListener('keydown', onShortcut);
    return () => document.removeEventListener('keydown', onShortcut);
  }, []);

  const runSearch = async (value: string) => {
    const request = ++latestSearch.current;

    if (!value.trim()) {
      setHits([]);
      setStatus('idle');
      return;
    }

    try {
      const results = await searchDocs(value);

      if (results && request === latestSearch.current) {
        setHits(results);
        setSearched(value);
        setActive(0);
        setStatus('done');
      }
    } catch {
      if (request === latestSearch.current) {
        setStatus('unavailable');
      }
    }
  };

  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    setQuery(event.target.value);
    void runSearch(event.target.value);
  };

  const go = (hit: SearchHit) => {
    setOpen(false);
    router.push(hit.path);
  };

  const moveTo = (index: number) => {
    setActive(index);
    document.getElementById(optionId(index))?.scrollIntoView({ block: 'nearest' });
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    // While the next results load, the previous ones stay on screen and stay selectable.
    if (!hasResults || event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      moveTo((active + step + ordered.length) % ordered.length);
    } else if (event.key === 'Enter' && ordered[active]) {
      event.preventDefault();
      go(ordered[active]);
    }
  };

  const onResultClick = (event: MouseEvent<HTMLAnchorElement>, hit: SearchHit) => {
    // A new tab or window opens as for any link.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) {
      return;
    }

    event.preventDefault();
    go(hit);
  };

  const message = {
    idle: 'Search the components, the theme and the guides.',
    done: ordered.length === 0 ? `No results for “${searched}”.` : '',
    unavailable: 'The search index is built with the site: run a production build to use it.',
  }[status];

  return (
    <Dialog initialFocus={inputRef} onOpenChange={openSearch} open={open}>
      <DialogTrigger
        aria-keyshortcuts="Control+K Meta+K /"
        aria-label="Search docs"
        className="search-trigger"
      >
        <IconSearch aria-hidden size={16} />
        <span aria-hidden className="search-trigger__label">
          Search docs
        </span>
        <kbd aria-hidden className="search-trigger__keys">
          {apple ? '⌘K' : 'Ctrl K'}
        </kbd>
      </DialogTrigger>

      <DialogContent
        aria-label="Search docs"
        className="search"
        {...dialogTheme({ placement: 'top' })}
      >
        <div className="search__field">
          <IconSearch aria-hidden className="search__icon" size={18} />
          <input
            aria-activedescendant={hasResults ? optionId(active) : undefined}
            aria-autocomplete="list"
            aria-controls={listId}
            aria-expanded={hasResults}
            aria-label="Search docs"
            autoComplete="off"
            className="search__input"
            onChange={onChange}
            onKeyDown={onKeyDown}
            placeholder="Search docs"
            ref={inputRef}
            role="combobox"
            spellCheck={false}
            type="search"
            value={query}
          />
        </div>

        <div className="search__body">
          <div aria-label="Results" className="search__results" id={listId} role="listbox">
            {hasResults &&
              grouped.map(([group, groupHits], groupIndex) => (
                // biome-ignore lint/a11y/useSemanticElements: a group of options inside the listbox.
                <div
                  aria-labelledby={`${id}-group-${groupIndex}`}
                  className="search__group"
                  key={group}
                  role="group"
                >
                  <p className="search__group-label" id={`${id}-group-${groupIndex}`}>
                    {group}
                  </p>
                  {groupHits.map((hit) => {
                    const index = ordered.indexOf(hit);

                    return (
                      // biome-ignore lint/a11y/useFocusableInteractive: focus stays in the field (aria-activedescendant).
                      <div
                        aria-selected={index === active}
                        className="search__option"
                        id={optionId(index)}
                        key={hit.id}
                        onMouseMove={() => index !== active && setActive(index)}
                        role="option"
                      >
                        <a
                          href={hit.url}
                          onClick={(event) => onResultClick(event, hit)}
                          tabIndex={-1}
                        >
                          <span className="search__title">
                            {hit.title === hit.page ? hit.page : `${hit.page} › ${hit.title}`}
                          </span>
                          <span
                            className="search__excerpt"
                            // biome-ignore lint/security/noDangerouslySetInnerHtml: Pagefind's excerpt of our own pages, with the matches in <mark>.
                            // biome-ignore lint/style/useNamingConvention: React's API name.
                            dangerouslySetInnerHTML={{ __html: hit.excerpt }}
                          />
                        </a>
                      </div>
                    );
                  })}
                </div>
              ))}
          </div>

          {message && <p className="search__message">{message}</p>}
          <p className="visually-hidden" role="status">
            {status === 'done' ? `${ordered.length} results` : ''}
          </p>
        </div>

        <p aria-hidden className="search__footer">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> to move
          </span>
          <span>
            <kbd>Enter</kbd> to open
          </span>
          <span>
            <kbd>Esc</kbd> to close
          </span>
        </p>
      </DialogContent>
    </Dialog>
  );
};
