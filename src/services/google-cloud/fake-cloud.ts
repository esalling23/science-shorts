import path from 'node:path';

export interface FakeCall {
  method: string;
  url: string;
  headers: Headers;
  body?: string;
}

/**
 * A fake Google Cloud for tests. It accepts uploads, answers a job run with an operation that finishes on the second poll,
 * and serves `outputs[name]` for a download of any object whose file name without extension is `name`.
 */
export function fakeCloud(outputs: Record<string, Buffer>, execution: Record<string, unknown>) {
  const calls: FakeCall[] = [];
  let polls = 0;
  const fetchImpl = (async (url: string, init: RequestInit = {}) => {
    calls.push({ method: init.method ?? 'GET', url, headers: new Headers(init.headers), body: init.body as string | undefined });
    if (url.startsWith('https://storage.googleapis.com/upload/')) return Response.json({});
    if (url.endsWith(':run')) return Response.json({ name: 'projects/proj/locations/us-central1/operations/op-1' });
    if (url.includes('/operations/')) {
      polls += 1;
      return Response.json(polls < 2 ? { name: 'op-1' } : { name: 'op-1', done: true, response: execution });
    }
    const object = decodeURIComponent(new URL(url).pathname.split('/o/')[1] ?? '');
    const name = path.basename(object, path.extname(object));
    if (outputs[name]) return new Response(new Uint8Array(outputs[name]));
    return new Response('not found', { status: 404 });
  }) as unknown as typeof fetch;
  return { calls, fetchImpl };
}
