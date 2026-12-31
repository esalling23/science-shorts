import { expect, it } from 'bun:test';

// This file must not import `../collect` before `./rss`, so that it checks `./rss` as the first import.
it('loads the rss reader when it is the first discovery module imported', async () => {
  const { readRss } = await import('./rss');
  expect(typeof readRss).toBe('function');
});
