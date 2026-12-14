import { afterEach, describe, it, expect } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PresenceIndicator } from '../src/cms/studio/presence-indicator';
import { DraftsRevisionsBar } from '../src/cms/studio/drafts-revisions-bar';
afterEach(cleanup);
describe('drafts and index UI', () => { it('shows editing presence and revision actions', () => { render(<><PresenceIndicator /><DraftsRevisionsBar onDraft={() => { }} onRevisions={() => { }}/></>); expect(screen.getByText(/editing/)).toBeTruthy(); expect(screen.getByText('Revision history · Restore')).toBeTruthy(); }); });
describe('named draft accessibility', () => { it('exposes save, history, and cancel actions as buttons', () => { render(<DraftsRevisionsBar onDraft={() => { }} onRevisions={() => {}} />); expect(screen.getByRole('button', { name: 'Save named draft' })).toBeTruthy(); expect(screen.getByRole('button', { name: 'Revision history · Restore' })).toBeTruthy(); fireEvent.click(screen.getByRole('button', { name: 'Save named draft' })); expect(screen.getAllByRole('button', { name: 'Save named draft' })).toHaveLength(2); expect(screen.getByRole('button', { name: 'Cancel' })).toBeTruthy(); }); });
