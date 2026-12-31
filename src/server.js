import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { createTransit, TransitError } from './transit.js';

const assets = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/styles.css': ['styles.css', 'text/css; charset=utf-8'],
  '/app.js': ['app.js', 'text/javascript; charset=utf-8'],
};

function json(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  response.end(JSON.stringify(data));
}

async function readBody(request) {
  if (request.headers['content-type'] !== 'application/json') {
    throw new TransitError(415, 'Use application/json for this request.');
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size <= 1024) chunks.push(chunk);
  }
  if (size > 1024) throw new TransitError(413, 'The request exceeds 1 KB.');

  let value;
  try {
    value = JSON.parse(Buffer.concat(chunks).toString());
  } catch {
    throw new TransitError(400, 'Send a valid JSON object.');
  }
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    throw new TransitError(400, 'Send a valid JSON object.');
  }
  return value;
}

export function makeServer(transit = createTransit()) {
  return createServer(async (request, response) => {
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Content-Security-Policy', "default-src 'self'; base-uri 'none'; frame-ancestors 'none'");

    try {
      const host = request.headers.host ?? '';
      if (!/^(127\.0\.0\.1|localhost)(:\d+)?$/.test(host)) {
        throw new TransitError(403, 'Open this simulator on localhost.');
      }
      if (request.headers.origin && request.headers.origin !== `http://${host}`) {
        throw new TransitError(403, 'Open BusSignal before sending requests.');
      }
      const { pathname, searchParams } = new URL(request.url, `http://${host}`);
      const { method } = request;
      if (method === 'GET' && Object.hasOwn(assets, pathname)) {
        const [file, type] = assets[pathname];
        const contents = readFileSync(new URL(`../public/${file}`, import.meta.url));
        response.writeHead(200, { 'Content-Type': type });
        return response.end(contents);
      }
      if (method === 'GET' && pathname === '/api/health') {
        return json(response, 200, { status: 'ok' });
      }
      if (method === 'GET' && pathname === '/api/arrivals') {
        return json(response, 200, transit.arrivals(searchParams.get('stop') ?? undefined));
      }
      if (pathname === '/api/simulator') {
        if (method === 'GET') return json(response, 200, transit.simulator());
        if (method === 'POST') return json(response, 200, transit.control(await readBody(request)));
      }
      const telemetry = /^\/api\/buses\/(\d+)\/observations$/.exec(pathname);
      if (method === 'POST' && telemetry) {
        return json(response, 201, transit.publish(telemetry[1], await readBody(request)));
      }
      throw new TransitError(404, 'That resource was not found.');
    } catch (error) {
      if (error instanceof TransitError) return json(response, error.status, { error: error.message });
      console.error(error);
      return json(response, 500, { error: 'BusSignal could not complete this request.' });
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const port = Number(process.env.PORT ?? 3100);
  const server = makeServer();
  server.listen(port, '127.0.0.1', () => {
    console.log(`BusSignal is ready at http://127.0.0.1:${server.address().port}`);
  });
}
