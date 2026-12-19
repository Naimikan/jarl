import { Fragment, type ReactNode } from 'react';

const TOKEN = /(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g;

const renderInline = (text: string): ReactNode[] =>
  text.split(TOKEN).map((part, index) => {
    const key = `${index}-${part}`;

    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={key}>{part.slice(1, -1)}</code>;
    }

    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={key}>{part.slice(2, -2)}</strong>;
    }

    const link = /^\[([^\]]+)\]\(([^)]+)\)$/.exec(part);

    if (link) {
      return (
        <a href={link[2]} key={key}>
          {renderInline(link[1] as string)}
        </a>
      );
    }

    return <Fragment key={key}>{part}</Fragment>;
  });

/**
 * The small Markdown subset changeset descriptions use: `code`, **bold** and links, on one line.
 * Anything else is shown as plain text, never as HTML.
 */
export const InlineMarkdown = ({ children }: { children: string }) =>
  renderInline(children.replace(/\s*\n\s*/g, ' '));
