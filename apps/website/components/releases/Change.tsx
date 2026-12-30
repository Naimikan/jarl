import { Fragment } from 'react';

import type { ChangeEntry } from '@/lib/releases';

import { InlineMarkdown } from './InlineMarkdown';

import './Change.css';

const getTags = ({ breaking, packages }: ChangeEntry) => [
  ...(breaking ? [{ className: 'change__breaking', text: 'Breaking' }] : []),
  // Most changes are only in react, so it goes without saying.
  ...(packages.join() === '@jarl-ui/react' ? [] : packages).map((name) => ({
    className: 'change__package',
    text: name.replace('@jarl-ui/', ''),
  })),
];

/** One change: its tags, what it does, and the pull request or the commit it comes from. */
export const Change = ({ entry }: { entry: ChangeEntry }) => (
  <>
    {getTags(entry).map(({ className, text }, index, { length }) => (
      <Fragment key={text}>
        <span className={className}>{text}</span>
        {/* Without it, a screen reader reads the tags as the first words of the sentence. */}
        <span className="visually-hidden">{index === length - 1 ? ':' : ','}</span>{' '}
      </Fragment>
    ))}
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
