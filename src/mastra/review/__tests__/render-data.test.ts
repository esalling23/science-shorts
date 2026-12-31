import { describe, expect, test } from 'bun:test';
import { mediaTypeOf, renderJsonTree, renderMarkdown } from '../render-data';

describe('renderMarkdown', () => {
  test('renders markdown tables and images, and escapes raw HTML', () => {
    const html = renderMarkdown('# Title\n\n| a | b |\n|---|---|\n| 1 | 2 |\n\n![cat](https://example.com/cat.jpg)\n\n<script>alert(1)</script>');
    expect(html).toContain('<h1>Title</h1>');
    expect(html).toContain('<table>');
    expect(html).toContain('<img src="https://example.com/cat.jpg" alt="cat"');
    expect(html).not.toContain('<script>');
  });
});

describe('mediaTypeOf', () => {
  test('reads the media type from the extension and ignores the query', () => {
    expect(mediaTypeOf('https://x.org/a.JPG?w=200')).toBe('image');
    expect(mediaTypeOf('/tmp/run/final.mp4')).toBe('video');
    expect(mediaTypeOf('/tmp/run/narration.mp3')).toBe('audio');
    expect(mediaTypeOf('/tmp/run/notes.md')).toBeUndefined();
  });
});

describe('renderJsonTree', () => {
  test('links URLs and allowed local files, with previews', () => {
    const html = renderJsonTree(
      { image: 'https://x.org/a.png', video: '/run/final.mp4', secret: '/etc/passwd' },
      { fileHref: (value) => (value.startsWith('/run/') ? `/file?path=${value}` : undefined) },
    );
    expect(html).toContain('<img class="thumb" loading="lazy" src="https://x.org/a.png"');
    expect(html).toContain('<video class="thumb" controls preload="metadata" src="/file?path=/run/final.mp4"');
    expect(html).not.toContain('href="/etc/passwd"');
  });

  test('escapes keys and values, and opens only the first levels', () => {
    const html = renderJsonTree({ '<b>': '<i>x</i>', nested: { deeper: { n: 1 } } }, { openDepth: 1 });
    expect(html).toContain('&lt;b&gt;');
    expect(html).not.toContain('<i>x</i>');
    expect(html.match(/<details open>/g)?.length).toBe(1);
  });
});
