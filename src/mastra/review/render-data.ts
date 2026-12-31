import { micromark } from 'micromark';
import { gfm, gfmHtml } from 'micromark-extension-gfm';

export function escapeHtml(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/** Renders GitHub-flavored markdown. Raw HTML in the markdown is escaped, not rendered. */
export function renderMarkdown(markdown: string): string {
  return `<div class="markdown">${micromark(markdown, { extensions: [gfm()], htmlExtensions: [gfmHtml()] })}</div>`;
}

const IMAGE_EXTENSIONS = /\.(jpe?g|png|gif|webp|avif|svg)$/i;
const VIDEO_EXTENSIONS = /\.(mp4|webm|mov|m4v)$/i;
const AUDIO_EXTENSIONS = /\.(mp3|wav|m4a|ogg)$/i;

function extensionOf(value: string): string {
  try {
    return new URL(value).pathname;
  } catch {
    return value;
  }
}

export type MediaType = 'image' | 'video' | 'audio' | undefined;

export function mediaTypeOf(value: string): MediaType {
  const pathname = extensionOf(value);
  if (IMAGE_EXTENSIONS.test(pathname)) return 'image';
  if (VIDEO_EXTENSIONS.test(pathname)) return 'video';
  if (AUDIO_EXTENSIONS.test(pathname)) return 'audio';
  return undefined;
}

export interface TreeOptions {
  /** Returns a link for a string that names a local file the viewer may open, or undefined. */
  fileHref?: (value: string) => string | undefined;
  /** Objects and arrays at a depth below this value start expanded. */
  openDepth?: number;
}

function renderMediaPreview(href: string, type: MediaType): string {
  if (type === 'image') return `<a href="${escapeHtml(href)}"><img class="thumb" loading="lazy" src="${escapeHtml(href)}" alt=""></a>`;
  if (type === 'video') return `<video class="thumb" controls preload="metadata" src="${escapeHtml(href)}"></video>`;
  if (type === 'audio') return `<audio controls preload="none" src="${escapeHtml(href)}"></audio>`;
  return '';
}

function renderString(value: string, options: TreeOptions): string {
  const fileHref = value.startsWith('/') ? options.fileHref?.(value) : undefined;
  const href = fileHref ?? (/^https?:\/\//.test(value) ? value : undefined);
  if (href) {
    const preview = renderMediaPreview(href, mediaTypeOf(value));
    return `<span class="str"><a href="${escapeHtml(href)}">${escapeHtml(value)}</a></span>${preview ? `<div>${preview}</div>` : ''}`;
  }
  if (value.length > 120 || value.includes('\n')) return `<pre class="str">${escapeHtml(value)}</pre>`;
  return `<span class="str">${escapeHtml(JSON.stringify(value))}</span>`;
}

function renderNode(key: string | undefined, value: unknown, depth: number, options: TreeOptions): string {
  const label = key === undefined ? '' : `<span class="key">${escapeHtml(key)}</span>: `;
  if (value === null || value === undefined) return `<div class="leaf">${label}<span class="null">${String(value)}</span></div>`;
  if (typeof value === 'string') return `<div class="leaf">${label}${renderString(value, options)}</div>`;
  if (typeof value !== 'object') return `<div class="leaf">${label}<span class="${typeof value}">${escapeHtml(String(value))}</span></div>`;

  const entries = Array.isArray(value) ? value.map((v, i) => [String(i), v] as const) : Object.entries(value);
  const size = Array.isArray(value) ? `[${entries.length}]` : `{${entries.length}}`;
  if (entries.length === 0) return `<div class="leaf">${label}<span class="meta">${size}</span></div>`;
  const open = depth < (options.openDepth ?? 1) ? ' open' : '';
  const children = entries.map(([k, v]) => renderNode(k, v, depth + 1, options)).join('');
  return `<details${open}><summary>${label}<span class="meta">${size}</span></summary><div class="children">${children}</div></details>`;
}

/** Renders any JSON value as a tree of collapsible sections, with links and previews for URLs and local files. */
export function renderJsonTree(value: unknown, options: TreeOptions = {}): string {
  return `<div class="tree">${renderNode(undefined, value, 0, options)}</div>`;
}

const STYLE = `
:root { color-scheme: light dark; --muted: #888; --border: #8884; --accent: #2a7ae2; }
body { font: 15px/1.5 system-ui, sans-serif; max-width: 1100px; margin: 0 auto; padding: 24px; }
a { color: var(--accent); }
h1 { font-size: 1.4rem; margin: 0 0 4px; }
.meta, .muted { color: var(--muted); font-size: 0.85em; }
nav { margin-bottom: 16px; }
section { border: 1px solid var(--border); border-radius: 8px; padding: 16px; margin: 16px 0; }
table { border-collapse: collapse; width: 100%; }
th, td { text-align: left; padding: 6px 8px; border-bottom: 1px solid var(--border); vertical-align: top; }
.status { font-weight: 600; }
.status-suspended { color: #d98a00; } .status-success { color: #2e9b4f; } .status-failed { color: #d33; }
.markdown img { max-width: 100%; max-height: 420px; border-radius: 6px; display: block; margin: 6px 0; }
.markdown code { background: #8882; padding: 1px 4px; border-radius: 4px; }
.tree { font: 13px/1.6 ui-monospace, monospace; }
.tree details > summary { cursor: pointer; }
.tree .children { margin-left: 18px; border-left: 1px dotted var(--border); padding-left: 8px; }
.tree .key { color: #a052c8; } .tree .str { color: #2e9b4f; word-break: break-all; } .tree .number { color: #2a7ae2; }
.tree .boolean, .tree .null { color: #d98a00; }
.tree pre { white-space: pre-wrap; margin: 2px 0; }
.thumb { max-width: 240px; max-height: 160px; border-radius: 4px; margin: 4px 0; }
textarea { width: 100%; font: 13px ui-monospace, monospace; box-sizing: border-box; }
button { font: inherit; padding: 6px 14px; margin-right: 8px; cursor: pointer; }
.toolbar { margin: 8px 0; }
.notice { background: #2e9b4f22; border: 1px solid #2e9b4f66; padding: 8px 12px; border-radius: 6px; }
.error { background: #d3333322; border: 1px solid #d3333366; padding: 8px 12px; border-radius: 6px; }
`;

const SCRIPT = `
document.querySelectorAll('.markdown a, .tree a').forEach((a) => { a.target = '_blank'; a.rel = 'noopener'; });
document.querySelectorAll('[data-tree-toggle]').forEach((button) => button.addEventListener('click', () => {
  const open = button.dataset.treeToggle === 'open';
  button.closest('section').querySelectorAll('.tree details').forEach((d) => { d.open = open; });
}));
`;

/** Toolbar with buttons that expand or collapse every tree in the same section. */
export const TREE_TOOLBAR = `<div class="toolbar"><button type="button" data-tree-toggle="open">Expand all</button><button type="button" data-tree-toggle="close">Collapse all</button></div>`;

export function renderPage(title: string, body: string): string {
  return `<!doctype html><html><head><meta charset="utf-8"><title>${escapeHtml(title)}</title><style>${STYLE}</style></head><body>${body}<script>${SCRIPT}</script></body></html>`;
}
