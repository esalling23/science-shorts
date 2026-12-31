import { describe, expect, test } from 'bun:test';
import type { ReviewChoices } from '../create-review-step';
import { buildResumeData, renderChoices } from '../review-routes';

const choices: ReviewChoices = {
  field: 'rejections',
  groupField: 'rejectedGroups',
  groups: [
    { key: '0', title: 'Beat 1', items: [{ id: '0:a', title: 'a' }, { id: '0:b', title: 'b' }] },
    { key: '1', title: 'Beat 2', items: [{ id: '1:c', title: 'c' }, { id: '1:d', title: 'd' }] },
    { key: '2', title: 'Beat 3', items: [] },
  ],
};
const field = (name: string, id: string) => `${name}:${encodeURIComponent(id)}`;

describe('buildResumeData', () => {
  test('leaves out edit fields that equal their current value', () => {
    const body = { decision: 'approve', fields: JSON.stringify({ title: 'Same', body: 'New' }) };
    expect(buildResumeData(body, { editableValues: { title: 'Same', body: 'Old' } })).toEqual({ body: 'New', approved: true });
  });

  test('sends checked items and whole groups as rejections with their reasons', () => {
    const body = {
      decision: 'reject',
      notes: 'Wrong fish',
      [field('choice-reject', '0:a')]: '1',
      [field('choice-reason', '0:a')]: 'Not a clownfish',
      [field('choice-actual', '0:a')]: 'damselfish',
      [field('choice-reason', '0:b')]: 'ignored, because b is not checked',
      [field('group-reject', '1')]: '1',
      [field('group-reason', '1')]: 'No reef',
      [field('choice-reason', '1:d')]: 'Blurry',
    };
    expect(buildResumeData(body, { choices })).toEqual({
      rejections: [
        { id: '0:a', reason: 'Not a clownfish', actual: 'damselfish' },
        { id: '1:c', reason: 'No reef' },
        { id: '1:d', reason: 'Blurry' },
      ],
      rejectedGroups: [{ key: '1', reason: 'No reef' }],
      approved: false,
      notes: 'Wrong fish',
    });
  });

  test('sends no rejections field when nothing is checked', () => {
    expect(buildResumeData({ decision: 'approve' }, { choices })).toEqual({ approved: true });
  });

  test('sends a rejected group without items, and requires its reason', () => {
    const body = { decision: 'reject', [field('group-reject', '2')]: '1', [field('group-reason', '2')]: 'Show an okapi' };
    expect(buildResumeData(body, { choices })).toEqual({ rejectedGroups: [{ key: '2', reason: 'Show an okapi' }], approved: false });
    expect(() => buildResumeData({ decision: 'reject', [field('group-reject', '2')]: '1' }, { choices })).toThrow('Missing: Beat 3');
  });

  test('sends each item kind, uses the group kind for items without one, and requires a kind when the choices have kinds', () => {
    const withKinds: ReviewChoices = { ...choices, kinds: [{ value: 'unusable', label: 'Unusable' }, { value: 'not-here', label: 'Not here' }] };
    const body = {
      decision: 'reject',
      [field('group-reject', '1')]: '1',
      [field('group-reason', '1')]: 'Not for this video',
      [field('group-kind', '1')]: 'not-here',
      [field('choice-kind', '1:d')]: 'unusable',
    };
    expect(buildResumeData(body, { choices: withKinds })).toEqual({
      rejections: [
        { id: '1:c', reason: 'Not for this video', kind: 'not-here' },
        { id: '1:d', reason: 'Not for this video', kind: 'unusable' },
      ],
      rejectedGroups: [{ key: '1', reason: 'Not for this video', kind: 'not-here' }],
      approved: false,
    });
    const noKind = { decision: 'reject', [field('choice-reject', '0:a')]: '1', [field('choice-reason', '0:a')]: 'Blurry' };
    expect(() => buildResumeData(noKind, { choices: withKinds })).toThrow('type of rejection');
  });

  test('requires a reason for every rejected item', () => {
    expect(() => buildResumeData({ decision: 'approve', [field('choice-reject', '0:b')]: '1' }, { choices })).toThrow('Missing: b');
  });
});

describe('renderChoices', () => {
  const choices = (item: ReviewChoices['groups'][number]['items'][number]): ReviewChoices => ({
    field: 'rejections',
    groups: [{ key: 'g', title: 'Group', items: [item] }],
  });

  test('shows a video preview image from the run file route, with the video player folded away', () => {
    const html = renderChoices('run-1', choices({ id: 'v', title: 'v', videoUrl: 'https://example.com/v.mp4', previewPath: '/tmp/previews/v-sheet.jpg' }));
    expect(html).toContain(`<img src="/reviews/run-1/file?path=${encodeURIComponent('/tmp/previews/v-sheet.jpg')}"`);
    expect(html).toContain('<details><summary>Play video</summary><video src="https://example.com/v.mp4"');
  });

  test('shows the plain video player when there is no preview', () => {
    const html = renderChoices('run-1', choices({ id: 'v', title: 'v', videoUrl: 'https://example.com/v.mp4' }));
    expect(html).not.toContain('<details>');
    expect(html).toContain('<video src="https://example.com/v.mp4"');
  });
});

describe('item marks, videos and files', () => {
  const marked: ReviewChoices = {
    field: 'rejections',
    marks: [{ field: 'stickerMarks', label: 'Good sticker' }],
    groups: [
      {
        key: '0',
        title: 'Beat 1',
        items: [
          { id: '0:a', title: 'a', marks: { stickerMarks: true } },
          { id: '0:b', title: 'b', marks: { stickerMarks: false } },
          { id: '0:v', title: 'video without a mark' },
        ],
      },
    ],
  };
  const mark = (id: string) => `mark:stickerMarks:${encodeURIComponent(id)}`;

  test('a mark box starts checked from the item, and items without the mark have no box', () => {
    const html = renderChoices('run-1', marked);
    expect(html).toContain(`name="${mark('0:a')}" value="1" checked`);
    expect(html).toContain(`name="${mark('0:b')}" value="1">`);
    expect(html).not.toContain(mark('0:v'));
  });

  test('only the changed marks are sent', () => {
    const body = { decision: 'approve', [mark('0:b')]: '1' };
    expect(buildResumeData(body, { choices: marked })).toEqual({
      approved: true,
      stickerMarks: [
        { id: '0:a', marked: false },
        { id: '0:b', marked: true },
      ],
    });
    expect(buildResumeData({ decision: 'approve', [mark('0:a')]: '1' }, { choices: marked })).toEqual({ approved: true });
  });

  test('a local video plays with its preview as the poster, and files get download links', () => {
    const html = renderChoices('run-1', {
      field: 'rejectedScenes',
      groups: [{ key: 's', title: 's', items: [{ id: 's', title: 's', videoPath: '/run/s.mp4', previewPath: '/run/s.jpg', files: [{ label: 'Project (MLT)', path: '/run/s.mlt' }] }] }],
    });
    expect(html).toContain('<video');
    expect(html).toContain('poster=');
    expect(html).toContain('download');
    expect(html).toContain('Project (MLT)');
  });

  test('a transparent image is drawn over a checkerboard', () => {
    const html = renderChoices('run-1', { field: 'r', groups: [{ key: 'g', title: 'g', items: [{ id: 'x', title: 'x', previewPath: '/run/x.png', transparent: true }] }] });
    expect(html).toContain('class="checker"');
  });
});
