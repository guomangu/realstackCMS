import { afterEach, describe, it, expect } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { PresenceIndicator } from '../src/cms/studio/presence-indicator';
import { DraftsRevisionsBar } from '../src/cms/studio/drafts-revisions-bar';
afterEach(cleanup);
describe('drafts and index UI', () => { it('shows editing presence and revision actions', () => { render(<><PresenceIndicator /><DraftsRevisionsBar onDraft={() => { }} onRevisions={() => { }}/></>); expect(screen.getByText(/editing/)).toBeTruthy(); expect(screen.getByText('Revision history · Restore')).toBeTruthy(); }); });
