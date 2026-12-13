import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { CraftLauncher } from '../src/cms/studio/craft-launcher';

afterEach(cleanup);
describe('Craft launcher Escape behavior', () => {
  it('closes on Escape while visible and ignores Escape while hidden', () => {
    const onClose = vi.fn(), onSelect = vi.fn();
    const view = render(<CraftLauncher visible slug="demo" onClose={onClose} onSelect={onSelect} />);
    expect(screen.getByRole('dialog')).toBeTruthy();
    const search = screen.getByRole('textbox', { name: 'Search Studio features' });
    search.addEventListener('keydown', event => event.stopPropagation());
    fireEvent.keyDown(search, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(1); expect(onSelect).not.toHaveBeenCalled();
    view.rerender(<CraftLauncher visible={false} slug="demo" onClose={onClose} onSelect={onSelect} />);
    onClose.mockClear(); fireEvent.keyDown(search, { key: 'Escape' });
    expect(onClose).not.toHaveBeenCalled();
  });
});
