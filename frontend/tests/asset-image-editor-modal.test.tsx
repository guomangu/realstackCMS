import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { AssetImageEditorModal } from '../src/cms/studio/asset-image-editor-modal';
import { ThemeOverrideContext } from '../src/hooks/theme-override-context';

const darkTheme = { background: '#17191e', backgroundElement: '#22252c', surface: '#22252c', border: '#383d47', glassBorder: '#383d47', text: '#f3f5f8', textSecondary: '#a5adba', accent: '#e5422b' };
afterEach(cleanup);

describe('Asset image editor theme', () => {
  it('keeps the panel, actions, and text legible in dark mode', () => {
    render(<ThemeOverrideContext.Provider value={darkTheme}><AssetImageEditorModal visible url="/image.png" altText="Photo" onClose={() => {}} onSave={() => {}} /></ThemeOverrideContext.Provider>);
    const panel = screen.getByTestId('asset-image-editor-panel');
    expect(panel.style.backgroundColor).toBe('rgb(34, 37, 44)');
    expect(panel.style.borderColor).toBe('rgb(56, 61, 71)');
    expect(screen.getByText('Éditeur d’image').style.color).toBe('rgb(243, 245, 248)');
    const apply = screen.getByRole('button', { name: 'Appliquer les modifications' });
    expect(apply.style.backgroundColor).toBe('rgb(23, 25, 30)');
    expect(screen.getByText('Appliquer les modifications').style.color).toBe('rgb(243, 245, 248)');
    expect(screen.getByRole('textbox', { name: 'Texte alternatif' }).style.color).toBe('rgb(243, 245, 248)');
  });
});
