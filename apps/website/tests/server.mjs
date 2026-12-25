// Serves the static export, or the one in `OUT`, under `/jarl/`, with `404.html` for an unknown path, as GitHub Pages does.
// Pages need their trailing slash: there is no redirect.
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = fileURLToPath(new URL(process.env.OUT ?? '../out', import.meta.url));
const BASE_PATH = '/jarl';
const CONTENT_TYPES = {
  '.css': 'text/css',
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8',
  '.webp': 'image/webp',
  '.woff2': 'font/woff2',
};

if (!existsSync(OUT)) {
  throw new Error(`${OUT} is missing. Run \`pnpm test:website\` from the root of the repository.`);
}

const readPage = async (path) => {
  const file = normalize(path.endsWith('/') ? `${path}index.html` : path);
  return { body: await readFile(join(OUT, file)), type: CONTENT_TYPES[extname(file)] };
};

createServer(async (request, response) => {
  const { pathname } = new URL(request.url ?? '/', 'http://localhost');

  try {
    if (!pathname.startsWith(`${BASE_PATH}/`)) {
      throw new Error('Outside the base path');
    }

    const { body, type } = await readPage(decodeURIComponent(pathname.slice(BASE_PATH.length)));
    response.writeHead(200, { 'content-type': type ?? 'application/octet-stream' }).end(body);
  } catch {
    const { body, type } = await readPage('/404.html');
    response.writeHead(404, { 'content-type': type }).end(body);
  }
}).listen(Number(process.env.PORT), '127.0.0.1');
