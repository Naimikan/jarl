import { IconCircleCheckFilled, IconSquareRoundedXFilled } from '@tabler/icons-react';
import type { ReactNode } from 'react';

import './Guideline.css';

const KINDS = {
  do: { Icon: IconCircleCheckFilled, label: 'Do' },
  dont: { Icon: IconSquareRoundedXFilled, label: "Don't" },
};

export interface GuidelineProps {
  /** A paragraph and, if it needs one, a fenced code block after it. */
  children: ReactNode;
  kind: keyof typeof KINDS;
  /** What the code does, drawn with real components. It is a picture: nothing in it works. */
  preview?: ReactNode;
  /** The text alternative of the preview. */
  previewLabel?: string;
}

/** One advice, in green or red. The icon and the word tell the kind apart without the color. */
export const Guideline = ({ children, kind, preview, previewLabel }: GuidelineProps) => {
  const { Icon, label } = KINDS[kind];

  return (
    // biome-ignore lint/a11y/useSemanticElements: a <fieldset> groups form controls.
    <div aria-label={label} className="guideline" data-kind={kind} role="group">
      <p className="guideline__label">
        <Icon aria-hidden size={20} />
        {label}
      </p>
      {preview && (
        <div
          aria-label={previewLabel}
          className="guideline__preview"
          data-pagefind-ignore
          role="img"
        >
          <div className="guideline__scene" inert>
            {preview}
          </div>
        </div>
      )}
      {children}
    </div>
  );
};

/** A do and a don't, side by side when there is room. */
export const Guidelines = ({ children }: { children: ReactNode }) => (
  <div className="guidelines">
    <div className="guidelines__pair">{children}</div>
  </div>
);
