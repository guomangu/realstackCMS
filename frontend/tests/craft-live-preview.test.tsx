import { afterEach, describe, it, expect } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { LivePreviewToolbar } from '../src/cms/studio/live-preview-toolbar';
afterEach(cleanup);
describe('Live preview toolbar', () => { it('exposes targets and device choices', () => { render(<LivePreviewToolbar device="desktop" target="page" onDevice={() => { }} onTarget={() => { }}/>); expect(screen.getByText('Mobile')).toBeTruthy(); expect(screen.getByText('Aperçu Social OG')).toBeTruthy(); }); });
