// Minimal upload server to test `@jcdfr/ng-deco/file-upload` with real HTTP uploads.
// Zero dependency (Node 20+): multipart parsing uses the built-in Fetch API (`Request.formData()`).
//
// Usage: node tools/upload-server.mjs
// Options (environment variables):
//   PORT       Listening port (default 3000).
//   ORIGIN     Allowed CORS origin (default http://localhost:4200, the Angular dev server).
//   RATE       Bytes read per second, so the browser shows real progress (default 512 KB/s, 0 = no limit).
//   MAX_SIZE   Maximum request size in bytes, larger uploads get a 413 (default 50 MB).
//   FAIL_RATE  Probability of a simulated 500 error, from 0 to 1 (default 0).
// A file whose name contains "fail" always gets a simulated 500 error.
//
// Routes:
//   POST /api/files  multipart/form-data with one `file` field -> 201 { name, size, type }
//   GET  /api/files  uploaded files -> 200 [{ name, size }]

import { createServer } from 'node:http';
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';

const PORT = Number(process.env.PORT ?? 3000);
const ORIGIN = process.env.ORIGIN ?? 'http://localhost:4200';
const RATE = Number(process.env.RATE ?? 512 * 1024);
const MAX_SIZE = Number(process.env.MAX_SIZE ?? 50 * 1024 * 1024);
const FAIL_RATE = Number(process.env.FAIL_RATE ?? 0);
const DIR = join(tmpdir(), 'ng-deco-uploads');

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': ORIGIN,
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};

const send = (res, status, body) => {
  res.writeHead(status, { ...CORS_HEADERS, 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
};

/**
 * Reads the request body at `RATE` bytes per second. Past `MAX_SIZE`, keeps draining without
 * storing, so the 413 response still reaches the browser (destroying the request would reset
 * the connection).
 */
const readBody = async (req) => {
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > MAX_SIZE) {
      continue;
    }
    chunks.push(chunk);
    if (RATE > 0) {
      await sleep((chunk.length / RATE) * 1000);
    }
  }
  return size > MAX_SIZE ? undefined : Buffer.concat(chunks);
};

const upload = async (req, res) => {
  const body = await readBody(req);
  if (!body) {
    return send(res, 413, { error: `File too large (max ${MAX_SIZE} bytes)` });
  }

  const request = new Request('http://localhost', {
    method: 'POST',
    headers: { 'Content-Type': req.headers['content-type'] ?? '' },
    body,
  });
  const file = (await request.formData()).get('file');
  if (!(file instanceof File)) {
    return send(res, 400, { error: 'Missing "file" field' });
  }
  if (file.name.includes('fail') || Math.random() < FAIL_RATE) {
    return send(res, 500, { error: 'Simulated server error' });
  }

  // Timestamp prefix: uploading the same name twice keeps both files.
  await writeFile(
    join(DIR, `${Date.now()}-${basename(file.name)}`),
    Buffer.from(await file.arrayBuffer()),
  );
  console.log(`Received ${file.name} (${file.size} bytes)`);
  send(res, 201, { name: file.name, size: file.size, type: file.type });
};

const list = async (res) => {
  const names = await readdir(DIR);
  const files = await Promise.all(
    names.map(async (name) => ({
      name: name.replace(/^\d+-/, ''),
      size: (await stat(join(DIR, name))).size,
    })),
  );
  send(res, 200, files);
};

await mkdir(DIR, { recursive: true });

createServer(async (req, res) => {
  try {
    const { pathname } = new URL(req.url ?? '/', 'http://localhost');
    if (req.method === 'OPTIONS') {
      res.writeHead(204, CORS_HEADERS);
      return res.end();
    }
    if (pathname === '/api/files' && req.method === 'POST') {
      return await upload(req, res);
    }
    if (pathname === '/api/files' && req.method === 'GET') {
      return await list(res);
    }
    send(res, 404, { error: 'Not found' });
  } catch (error) {
    // Includes uploads aborted by the client: the response can't be sent anymore.
    console.error(error.message);
    if (!res.headersSent && !res.destroyed) {
      send(res, 500, { error: error.message });
    }
  }
}).listen(PORT, () => {
  console.log(`Upload server on http://localhost:${PORT}/api/files`);
  console.log(`Files stored in ${DIR}`);
});
