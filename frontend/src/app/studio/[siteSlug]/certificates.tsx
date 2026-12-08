import { useLocalSearchParams } from 'expo-router';
import { ScreenShell } from '@/cms/studio/screen-shell';
import { CertificatesPanel } from '@/cms/studio/certificates-panel';
export default function CertificatesScreen() { const { siteSlug } = useLocalSearchParams<{ siteSlug: string }>(); return <ScreenShell title="Certificats"><CertificatesPanel siteSlug={siteSlug} /></ScreenShell>; }
