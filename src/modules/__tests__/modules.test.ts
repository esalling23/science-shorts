import { describe, expect, test } from 'bun:test';
import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { Registry } from '@eeeron/core';
import { findBrokenModules, isModulesFileCurrent } from '@eeeron/core/testing';
import { ALL_MODULES } from '../modules';

describe('modules', () => {
  test('every module loads', () => {
    expect(findBrokenModules(ALL_MODULES)).toEqual([]);
  });

  test('modules.ts lists every module folder', async () => {
    const modulesDir = path.join(import.meta.dir, '..');
    expect(await isModulesFileCurrent(modulesDir, path.join(modulesDir, 'modules.ts'))).toBe(true);
  });

  test('the captions build action returns the subtitle file through the registry', async () => {
    const outcome = await new Registry(ALL_MODULES).runAction('captions', 'build', {
      shots: [{ beatIndex: 0, candidateId: 'a', durationSeconds: 1.5, motion: 'none', caption: 'Blue blood' }],
      size: { width: 1080, height: 1920 },
      fontSize: 72,
    });
    expect(outcome.ok).toBe(true);
    if (outcome.ok) expect(outcome.result).toContain('Dialogue: 0,0:00:00.00,0:00:01.50,Caption,,0,0,0,,Blue blood');
  });

  test('the discovery collect action returns items through the registry', async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), 'discovery-module-'));
    try {
      const registry = new Registry(ALL_MODULES);
      const seenPath = path.join(dir, 'discovery-seen.json');
      const seen = await registry.runAction('discovery', 'seen', { seenPath });
      expect(seen.ok).toBe(true);
      if (seen.ok) expect((seen.result as { count: number }).count).toBe(0);

      const collected = await registry.runAction('discovery', 'collect', { sources: [], maxAgeDays: 7, seenPath });
      expect(collected.ok).toBe(true);
      if (collected.ok) expect(collected.result).toEqual({ items: [], errors: [] });
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
