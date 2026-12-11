import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ErrorBoundaryView } from '../src/components/ErrorBoundaryView';
import { CodePreview } from '../src/cms/studio/code-preview';
const chat = vi.hoisted(() => ({
  load: vi.fn().mockRejectedValue(new Error('Chat indisponible')),
  send: vi.fn(),
  resolveSend: undefined as undefined | (() => void),
}));
vi.mock('../src/cms/api/cms-chat-client', () => ({ listPublicChatMessages: chat.load, sendPublicChatMessage: chat.send }));
vi.mock('expo-router/html', () => ({
  ScrollViewStyleReset: () => null,
  useServerDocumentContext: () => ({ htmlAttributes: {}, bodyAttributes: {}, headNodes: null, bodyNodes: null }),
}));
import { LiveChatWidget } from '../src/cms/renderer/live-chat-widget';
import RootHtml from '../src/app/+html';
afterEach(cleanup);

describe('frontend hardening UI', () => {
  it('shows a French error with a working retry action', () => {
    const retry = vi.fn(); render(<ErrorBoundaryView error={new Error('failure')} retry={retry} />);
    fireEvent.click(screen.getByText('Réessayer')); expect(retry).toHaveBeenCalledOnce();
  });
  it('escapes a script closing sequence in the sandbox preview', () => {
    render(<CodePreview code={'document.body.textContent="</script><img src=x>"'} onCode={() => {}} onPublish={() => {}} />);
    const frame = screen.getByTitle('Aperçu isolé');
    expect(frame.getAttribute('srcdoc')).toContain('<\\/script>');
  });
  it('reports polling errors and prevents duplicate chat submissions', async () => {
    chat.send.mockImplementation(() => new Promise<void>(resolve => { chat.resolveSend = resolve; }));
    render(<LiveChatWidget siteSlug="demo" />);
    await waitFor(() => expect(screen.getByText('Chat indisponible')).toBeTruthy());
    fireEvent.change(screen.getByPlaceholderText('Votre message'), { target: { value: 'Hello' } });
    fireEvent.click(screen.getByText('Envoyer'));
    expect(screen.getByText('Envoi…')).toBeTruthy();
    fireEvent.click(screen.getByText('Envoi…'));
    expect(chat.send).toHaveBeenCalledOnce();
    await act(async () => { chat.resolveSend?.(); });
    await waitFor(() => expect(screen.getByText('Envoyer')).toBeTruthy());
  });
  it('provides a French HTML document shell', () => {
    const html = RootHtml({ children: null });
    expect(html.props.lang).toBe('fr');
    expect(html.props.children[0].props.children[1].props.name).toBe('description');
  });
});
