import { afterEach, describe, it, expect, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { FieldLayoutDesigner } from '../src/cms/studio/field-layout-designer';
afterEach(cleanup);
describe('Field layout', () => { it('allows tabs and widths', () => { const change = vi.fn(); render(<FieldLayoutDesigner fields={[{ name: 'Title', tabName: 'Contenu', widthPct: 100 }]} onChange={change}/>); fireEvent.click(screen.getByText('25%')); expect(change).toHaveBeenCalledWith([{ name: 'Title', tabName: 'Contenu', widthPct: 25 }]); expect(screen.getByText('SEO & Partage')).toBeTruthy(); }); });
