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

import { Dialog, DialogContent, DialogTrigger } from '@jarl-ui/react/dialog';
import { Input, InputGroup, InputGroupAddon } from '@jarl-ui/react/input';
import { dialogTheme } from '@jarl-ui/theme';

import { loadPagefind, type SearchHit, searchDocs } from '@/lib/search';
import { hasModifier } from '@/lib/tabs';

import './Search.css';

type Status = 'idle' | 'done' | 'unavailable';

const subscribeToNothing = () => () => {};
const isApple = () => /Mac|iPhone|iPad/.test(navigator.userAgent);

/** Whether a key press goes to a field, where `/` is text and not the shortcut. */
const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || ['INPUT', 'SELECT', 'TEXTAREA'].includes(target.tagName));

/** Whether the browser handles the click on a link: a new tab or window, a download, a menu. */
const opensElsewhere = (event: MouseEvent) =>
  event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey;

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
  const bodyRef = useRef<HTMLDivElement>(null);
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
      if (status === 'unavailable') {
        // Cleared before the retry, so that a second failure is announced too.
        setStatus('idle');
        // The field keeps the query that could not run.
        void runSearch(query);
      }
      loadPagefind().catch(() => setStatus('unavailable'));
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
        bodyRef.current?.scrollTo({ top: 0 });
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

    // With a modifier, they select text or move in the field.
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && !hasModifier(event)) {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      moveTo((active + step + ordered.length) % ordered.length);
    } else if (event.key === 'Enter' && ordered[active]) {
      event.preventDefault();
      go(ordered[active]);
    }
  };

  // The dialog stays open, so the focus stays in the field. A plain press does move it to the link:
  // preventing that would also stop the drag.
  const onResultMouseDown = (event: MouseEvent<HTMLAnchorElement>) => {
    if (opensElsewhere(event)) {
      event.preventDefault();
    }
  };

  const onResultClick = (event: MouseEvent<HTMLAnchorElement>, hit: SearchHit) => {
    if (opensElsewhere(event)) {
      return;
    }

    event.preventDefault();
    go(hit);
  };

  return (
    <Dialog initialFocus={inputRef} onOpenChange={openSearch} open={open}>
      <DialogTrigger aria-keyshortcuts="Control+K Meta+K /" className="search-trigger">
        <IconSearch aria-hidden size={16} />
        <span className="search-trigger__label">Search docs</span>
        <kbd aria-hidden className="search-trigger__keys">
          {apple ? '⌘K' : 'Ctrl K'}
        </kbd>
      </DialogTrigger>

      <DialogContent
        aria-label="Search docs"
        className="search"
        {...dialogTheme({ placement: 'top' })}
      >
        <InputGroup className="search__field">
          <InputGroupAddon>
            <IconSearch aria-hidden size={18} />
          </InputGroupAddon>
          <Input
            aria-activedescendant={hasResults ? optionId(active) : undefined}
            aria-autocomplete="list"
            aria-controls={listId}
            aria-expanded={hasResults}
            aria-label="Search docs"
            autoComplete="off"
            onChange={onChange}
            onKeyDown={onKeyDown}
            placeholder="Search docs"
            ref={inputRef}
            role="combobox"
            spellCheck={false}
            type="search"
            value={query}
          />
        </InputGroup>

        {/* Firefox makes an element that scrolls a Tab stop. The arrows in the field move through the results. */}
        <div className="search__body" ref={bodyRef} tabIndex={-1}>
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
                      // The link itself is the option: an option may not contain a link.
                      <a
                        aria-selected={index === active}
                        className="search__option"
                        href={hit.url}
                        id={optionId(index)}
                        key={hit.id}
                        onClick={(event) => onResultClick(event, hit)}
                        onDragEnd={() => inputRef.current?.focus()}
                        onMouseDown={onResultMouseDown}
                        onMouseMove={() => index !== active && setActive(index)}
                        role="option"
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
                    );
                  })}
                </div>
              ))}
          </div>

          {status === 'idle' && (
            <p className="search__message">Search the components, the theme and the guides.</p>
          )}
          <div role="status">
            {hasResults && (
              // With the query, it is announced again when another search has as many results.
              <p className="visually-hidden">
                {ordered.length} {ordered.length === 1 ? 'result' : 'results'} for “{searched}”.
              </p>
            )}
            {status === 'done' && !hasResults && (
              <p className="search__message">No results for “{searched}”.</p>
            )}
            {status === 'unavailable' && (
              <p className="search__message">
                The search did not load. Reload the page to try again, or browse the docs.
              </p>
            )}
          </div>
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
