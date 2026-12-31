import { expect, test } from 'bun:test';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dir, '../../..');
const guidesDir = join(root, 'src/mastra/public/agents');
const knowledgeDir = join(root, 'context/knowledge');

const HEADINGS = ['Role', 'Input', 'Read first', 'Rules', 'Output', 'When it fails', 'Example'];

const guideFiles = readdirSync(guidesDir)
  .filter((file) => file.endsWith('.md'))
  .sort();

function readGuide(file: string): string {
  return readFileSync(join(guidesDir, file), 'utf8');
}

function levelTwoHeadings(text: string): string[] {
  return text
    .split('\n')
    .filter((line) => line.startsWith('## '))
    .map((line) => line.slice(3).trim());
}

function readFirstLinks(text: string): string[] {
  const lines = text.split('\n');
  const start = lines.findIndex((line) => line.trim() === '## Read first');
  if (start === -1) return [];
  const links: string[] = [];
  for (const line of lines.slice(start + 1)) {
    if (line.startsWith('## ')) break;
    for (const match of line.matchAll(/\[\[([^\]]+)\]\]/g)) links.push(match[1] ?? '');
  }
  return links;
}

/** Importing the context module runs the context sync, so the agent ids are read from the source text. */
function agentIdsInFile(path: string): string[] {
  const text = readFileSync(path, 'utf8');
  return [...new Set([...text.matchAll(/["']([a-z-]+-agent)["']/g)].map((match) => match[1] ?? ''))].sort();
}

function markdownFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) files.push(...markdownFiles(path));
    else if (entry.endsWith('.md')) files.push(path);
  }
  return files;
}

test('every guide has the seven headings in order', () => {
  expect(guideFiles.length).toBeGreaterThan(0);
  for (const file of guideFiles) {
    expect({ file, headings: levelTwoHeadings(readGuide(file)) }).toEqual({ file, headings: HEADINGS });
  }
});

test('every page named in Read first exists', () => {
  for (const file of guideFiles) {
    for (const link of readFirstLinks(readGuide(file))) {
      expect({ file, link, exists: existsSync(join(knowledgeDir, `${link}.md`)) }).toEqual({
        file,
        link,
        exists: true,
      });
    }
  }
});

test('pipeline is the first page of every guide', () => {
  for (const file of guideFiles) {
    expect({ file, first: readFirstLinks(readGuide(file))[0] }).toEqual({ file, first: 'pipeline' });
  }
});

test('every guide matches an agent id', () => {
  const guideIds = guideFiles.map((file) => file.replace(/\.md$/, ''));
  const profileIds = agentIdsInFile(join(root, 'src/mastra/context/index.ts'));
  const agentIds = agentIdsInFile(join(root, 'src/mastra/agents/index.ts'));
  expect(profileIds.length).toBeGreaterThan(0);
  expect(guideIds).toEqual(profileIds);
  expect(guideIds).toEqual(agentIds);
});

test('every knowledge page has a title and a description on one line', () => {
  const files = markdownFiles(knowledgeDir);
  expect(files.length).toBeGreaterThan(0);
  for (const file of files) {
    const lines = readFileSync(file, 'utf8').split('\n');
    expect({ file, opens: lines[0]?.trim() }).toEqual({ file, opens: '---' });
    const end = lines.findIndex((line, index) => index > 0 && line.trim() === '---');
    expect({ file, closes: end > 0 }).toEqual({ file, closes: true });
    const frontmatter = lines.slice(1, end);
    for (const key of ['title', 'description']) {
      const line = frontmatter.find((candidate) => candidate.startsWith(`${key}:`));
      expect({ file, key, present: line !== undefined }).toEqual({ file, key, present: true });
      const value = (line ?? '').slice(key.length + 1).trim();
      expect({ file, key, value: value.length > 0 && value !== '>' && value !== '|' }).toEqual({
        file,
        key,
        value: true,
      });
    }
  }
});
