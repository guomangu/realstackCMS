import { Linking, Platform, Pressable, View } from 'react-native';
import { interpolateVars } from '@/cms/renderer/site-vars-context';
import { ThemedText } from '@/components/themed-text';
import type { SiteThemeConfig } from '@/cms/types-base';
const swatches=['background','surface','text','border','accent'] as const;
const labels={background:'Fond',surface:'Surface',text:'Texte',border:'Bordure',accent:'Accent'};
export function ThemeLivePreviewCard({ config, siteSlug }: { config: SiteThemeConfig; siteSlug: string }) {
 const mode=config.mode==='dark'?'Sombre':config.mode==='dim'?'Mi-sombre':'Clair',vars=config.variables.customVars,preview=Object.keys(vars).map(key=>`{{var.${key}}}`).join(' · ');
 const backdrop=config.variables.backgroundVideoUrl?'Vidéo de fond active':config.variables.backgroundImageUrl?'Image de fond active':'Aucun média de fond';
 const manifestPath=`/api/v1/render/${siteSlug}/manifest.json`;
 const openManifest=()=>Platform.OS==='web'?(typeof window!=='undefined'&&window.open(manifestPath,'_blank','noopener,noreferrer')):void Linking.openURL(manifestPath);
 return <View testID="theme-live-preview" style={{gap:10,padding:14,borderWidth:1,borderRadius:12,backgroundColor:config.colors.surface,borderColor:config.colors.border}}><ThemedText type="subtitle">Aperçu du thème · {siteSlug}</ThemedText><ThemedText>{mode}</ThemedText><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{swatches.map(key=><View key={key} style={{padding:8,borderWidth:1,borderColor:config.colors.border,borderRadius:8}}><View style={{width:28,height:18,backgroundColor:config.colors[key]}}/><ThemedText>{labels[key]} · {config.colors[key]}</ThemedText></View>)}</View><ThemedText>{backdrop}</ThemedText><ThemedText>{interpolateVars(preview,vars)||'Aucune variable personnalisée'}</ThemedText><Pressable testID="theme-manifest-link" accessibilityRole="link" onPress={openManifest}><ThemedText>{manifestPath}</ThemedText></Pressable></View>;
}
