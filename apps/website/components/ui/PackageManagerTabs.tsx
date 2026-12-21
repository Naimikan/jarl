'use client';

import {
  Children,
  type KeyboardEvent,
  type ReactNode,
  useId,
  useRef,
  useSyncExternalStore,
} from 'react';

import { Button } from '@jarl/react/button';
import { buttonTheme } from '@jarl/theme';

import { getTabFromKey } from '@/lib/tabs';

import { CopyButton } from './CopyButton';

import './Example.css';

const MANAGERS = ['pnpm', 'npm', 'yarn', 'bun'] as const;
type Manager = (typeof MANAGERS)[number];

const STORAGE_KEY = 'jarl-package-manager';
const DEFAULT_MANAGER: Manager = 'pnpm';

const isManager = (value: unknown): value is Manager => MANAGERS.includes(value as Manager);

// The choice is shared by every block on the page and kept between visits. `chosen` caches it, and
// keeps it when storage is blocked.
let chosen: Manager | null = null;
const listeners = new Set<() => void>();

const readStorage = (): Manager | null => {
  try {
    const value = window.localStorage.getItem(STORAGE_KEY);
    return isManager(value) ? value : null;
  } catch {
    return null;
  }
};

const subscribe = (listener: () => void) => {
  const onStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY) {
      chosen = null;
      listener();
    }
  };

  listeners.add(listener);
  window.addEventListener('storage', onStorage);

  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', onStorage);
  };
};

const getSnapshot = (): Manager => {
  chosen ??= readStorage() ?? DEFAULT_MANAGER;
  return chosen;
};
const getServerSnapshot = (): Manager => DEFAULT_MANAGER;

const choose = (manager: Manager) => {
  chosen = manager;
  try {
    window.localStorage.setItem(STORAGE_KEY, manager);
  } catch {
    // Storage blocked: the choice lasts until the page is left.
  }
  for (const listener of listeners) {
    listener();
  }
};

export interface PackageManagerTabsProps {
  /** One fenced code block per package manager, in this order: pnpm, npm, yarn, bun. */
  children: ReactNode;
}

export const PackageManagerTabs = ({ children }: PackageManagerTabsProps) => {
  const selected = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const id = useId();
  const tabRefs = useRef<Partial<Record<Manager, HTMLButtonElement | null>>>({});
  const panelRefs = useRef<Partial<Record<Manager, HTMLDivElement | null>>>({});
  const blocks = Children.toArray(children);

  if (process.env.NODE_ENV !== 'production' && blocks.length !== MANAGERS.length) {
    console.error(
      `PackageManagerTabs expects ${MANAGERS.length} code blocks (${MANAGERS.join(', ')}), got ${blocks.length}.`,
    );
  }

  const select = (manager: Manager) => {
    choose(manager);
    tabRefs.current[manager]?.focus();
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLButtonElement>) => {
    const target = getTabFromKey(MANAGERS, selected, event.key);

    if (target) {
      event.preventDefault();
      select(target);
    }
  };

  return (
    <div className="example">
      <div className="example__toolbar">
        <div aria-label="Package manager" className="example__tabs" role="tablist">
          {MANAGERS.map((manager) => (
            <Button
              aria-controls={`${id}-${manager}-panel`}
              aria-selected={selected === manager}
              className="example__tab"
              id={`${id}-${manager}-tab`}
              key={manager}
              onClick={() => choose(manager)}
              onKeyDown={handleKeyDown}
              ref={(element) => {
                tabRefs.current[manager] = element;
              }}
              role="tab"
              tabIndex={selected === manager ? 0 : -1}
              {...buttonTheme({ variant: 'ghost' })}
            >
              {manager}
            </Button>
          ))}
        </div>
        <CopyButton
          getText={() => panelRefs.current[selected]?.querySelector('pre')?.textContent ?? ''}
        />
      </div>

      {MANAGERS.map((manager, index) => (
        <div
          aria-labelledby={`${id}-${manager}-tab`}
          className="example__code"
          hidden={selected !== manager}
          id={`${id}-${manager}-panel`}
          key={manager}
          ref={(element) => {
            panelRefs.current[manager] = element;
          }}
          role="tabpanel"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: WAI-ARIA Tabs: a panel without focusable content (here, scrollable code) takes tabIndex 0.
          tabIndex={0}
        >
          {blocks[index]}
        </div>
      ))}
    </div>
  );
};
