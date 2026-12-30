import { BASE_PATH, isProduction } from '@/constants';

/** Where the browser finds the Markdown version of a page. `next dev` serves it from app/markdown. */
export const getMarkdownUrl = (path: string) => `${isProduction ? BASE_PATH : '/markdown'}${path}`;
