import { afterEach, describe, it, expect, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { fireEvent } from '@testing-library/react';
import { MatrixFieldEditor } from '../src/cms/studio/matrix-field-editor';
afterEach(cleanup);
describe('Matrix editor', () => { it('offers typed matrix blocks and reports edits', () => { const change = vi.fn(); render(<MatrixFieldEditor value={[]} onChange={change}/>); fireEvent.click(screen.getByText('+ heading_text')); expect(change).toHaveBeenCalledWith([expect.objectContaining({ type: 'heading_text' })]); expect(screen.getByText('+ rich_embed')).toBeTruthy(); }); });
