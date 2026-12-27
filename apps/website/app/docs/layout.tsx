import type { ReactNode } from 'react';

import { Footer } from '@/components/layout/Footer';
import { Sidebar } from '@/components/layout/Sidebar';

import './layout.css';

export interface LayoutProps {
  children: ReactNode;
}

export default function DocsLayout({ children }: LayoutProps) {
  return (
    <div className="docs-layout">
      <div aria-hidden className="docs-layout__sidebar-background" />
      <Sidebar />
      {children}
      <Footer />
    </div>
  );
}
