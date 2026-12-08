import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { ChatPanel } from '@/cms/studio/chat-panel';
export default function ChatScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Chat en direct"><ChatPanel siteSlug={siteSlug} /></ScreenShell>; }
