import type { ReactNode } from 'react';

import './Prose.css';

export interface ProseProps {
  children?: ReactNode;
}

/** Typography for MDX content. The page decides the landmark (`<main>`) around it. */
export const Prose = ({ children }: ProseProps) => <div className="prose">{children}</div>;
