import { describe, expect, it } from 'vitest';
import { resolveCanvasPageSelection } from '../src/cms/studio/canvas-page-selection';

describe('resolveCanvasPageSelection', () => {
  const pages = [{ id: 'first' }, { id: 'second' }];

  it('preserves a valid explicit or user-selected page', () => {
    expect(resolveCanvasPageSelection(pages, 'second')).toBe('second');
  });

  it('defaults to the first page when no valid selection exists', () => {
    expect(resolveCanvasPageSelection(pages, '')).toBe('first');
    expect(resolveCanvasPageSelection(pages, 'missing')).toBe('first');
  });

  it('returns an empty selection when no pages are available', () => {
    expect(resolveCanvasPageSelection([], 'missing')).toBe('');
  });
});
