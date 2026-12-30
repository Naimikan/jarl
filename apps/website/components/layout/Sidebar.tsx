import { DocsNavigation } from './DocsNavigation';

import './Sidebar.css';

export const Sidebar = () => (
  // Firefox makes an element that scrolls a Tab stop with no name, even with links inside.
  <nav aria-label="Documentation" className="sidebar" tabIndex={-1}>
    <DocsNavigation />
  </nav>
);
