import { createReadStream } from 'node:fs';
import { access, readFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRouter } from './router.js';
import { DomainError } from '../domain/errors.js';

const projectRoot = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '../..',
);
const publicRoot = path.join(projectRoot, 'public');

function sendJson(response, statusCode, body) {
  response.writeHead(statusCode, {
    'content-type': 'application/json; charset=utf-8',
  });
  response.end(JSON.stringify(body));
}

async function readJsonBody(request) {
  let body = '';

  for await (const chunk of request) {
    body += chunk;
    if (body.length > 1_000_000) {
      throw new DomainError('PAYLOAD_TOO_LARGE', 'Request body is too large.');
    }
  }

  if (!body) return undefined;

  try {
    return JSON.parse(body);
  } catch {
    throw new DomainError('BAD_JSON', 'Request body must be valid JSON.');
  }
}

async function serveStaticFile(requestPath, response) {
  let decodedPath;

  try {
    decodedPath = decodeURIComponent(requestPath);
  } catch {
    return false;
  }

  const relativePath = decodedPath.replace(/^\/+/, '');
  const requestedPath = path.resolve(publicRoot, relativePath || 'index.html');

  if (requestedPath !== publicRoot && !requestedPath.startsWith(`${publicRoot}${path.sep}`)) {
    return false;
  }

  try {
    const [publicRealPath, fileRealPath] = await Promise.all([
      realpath(publicRoot),
      realpath(requestedPath),
    ]);

    if (fileRealPath !== publicRealPath && !fileRealPath.startsWith(`${publicRealPath}${path.sep}`)) {
      return false;
    }

    await access(fileRealPath);
    const content = await readFile(fileRealPath);
    response.writeHead(200, {
      'content-type': fileRealPath.endsWith('.html')
        ? 'text/html; charset=utf-8'
        : 'application/octet-stream',
    });
    response.end(content);
    return true;
  } catch {
    return false;
  }
}

export function createApp() {
  const router = createRouter();

  router.add('GET', '/health', (_request, _body, _params) => ({
    statusCode: 200,
    body: { status: 'ok' },
  }));

  return async function app(request, response) {
    try {
      const url = new URL(request.url, 'http://localhost');
      const match = router.match(request.method, url.pathname);

      
        const body = ['POST', 'PUT', 'PATCH'].includes(request.method)
          ? await readJsonBody(request)
          : undefined;
      if (match) {

        const result = await match.handler(request, body, match.params);
        sendJson(response, result.statusCode ?? 200, result.body ?? {});
        return;
      }

      if (url.pathname.startsWith('/api/')) {
        sendJson(response, 404, {
          error: { code: 'NOT_FOUND', message: 'API route not found.' },
        });
        return;
      }

      const served = await serveStaticFile(url.pathname, response);
      if (!served) {
        sendJson(response, 404, {
          error: { code: 'NOT_FOUND', message: 'File not found.' },
        });
      }
    } catch (error) {
      const statusCode = error.code === 'BAD_JSON' ? 400
        : error.code === 'PAYLOAD_TOO_LARGE' ? 413
          : 500;
      sendJson(response, statusCode, {
        error: {
          code: error.code ?? 'INTERNAL_ERROR',
          message: statusCode === 500 ? 'Internal server error.' : error.message,
        },
      });
    }
  };
}