import type { ChangeEntry } from '@/lib/releases';

import { InlineMarkdown } from './InlineMarkdown';

import './Change.css';

/** One change: its tags, what it does, and the pull request or the commit it comes from. */
export const Change = ({ entry }: { entry: ChangeEntry }) => (
  <>
    {entry.breaking && (
      <>
        <span className="change__breaking">Breaking</span>{' '}
      </>
    )}
    {entry.package !== '@jarl-ui/react' && (
      <>
        <span className="change__package">{entry.package.replace('@jarl-ui/', '')}</span>{' '}
      </>
    )}
    <InlineMarkdown>{entry.description}</InlineMarkdown>
    {entry.pullRequest ? (
      <>
        {' '}
        (
        <a aria-label={`Pull request #${entry.pullRequest.number}`} href={entry.pullRequest.url}>
          #{entry.pullRequest.number}
        </a>
        )
      </>
    ) : (
      entry.commit && (
        <>
          {' '}
          (
          <a href={entry.commit.url}>
            <code>{entry.commit.hash}</code>
          </a>
          )
        </>
      )
    )}
  </>
);
