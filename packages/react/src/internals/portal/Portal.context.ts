import { type Context, createContext } from 'react';

export const PortalContext: Context<HTMLElement | null> = createContext<HTMLElement | null>(
  typeof document !== 'undefined' ? document.body : null,
);
