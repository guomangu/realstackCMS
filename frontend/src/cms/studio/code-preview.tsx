import { Platform, View } from 'react-native';
import { StudioBtn } from './studio-btn';
import { FormField } from './form-field';
import { ThemedText } from '@/components/themed-text';
export function CodePreview({ code, onCode, onPublish }: { code: string; onCode: (code: string) => void; onPublish: () => void }) {
  const safeCode = code.replace(/<\/script/gi, '<\\/script');
  const srcDoc = `<!doctype html><meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'"><div id="root"></div><script>try{${safeCode}}catch(e){document.body.textContent=e.message}</script>`;
  return <View style={{ gap: 8 }}><ThemedText>Code TSX/HTML + CSS (atelier avancé)</ThemedText><FormField label="Composant sandbox" value={code} onChangeText={onCode} multiline /><StudioBtn variant="primary" onPress={onPublish}><ThemedText>Publier dans la palette</ThemedText></StudioBtn>{Platform.OS === 'web' ? <iframe title="Aperçu isolé" sandbox="allow-scripts" srcDoc={srcDoc} style={{ width: '100%', minHeight: 180, border: 0 }} /> : <ThemedText>Aperçu disponible sur le Web.</ThemedText>}</View>;
}
