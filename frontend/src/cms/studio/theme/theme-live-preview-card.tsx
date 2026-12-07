import { Linking, Platform, Pressable, View } from 'react-native';
import { interpolateVars } from '@/cms/renderer/site-vars-context';
import { ThemedText } from '@/components/themed-text';
import type { SiteThemeConfig } from '@/cms/types-base';
const swatches=['background','surface','text','border','accent'] as const;
const labels={background:'Fond',surface:'Surface',text:'Texte',border:'Bordure',accent:'Accent'};
export function wcagContrastRatio(hexA: string, hexB: string): number {
 const luminance=(hex:string)=>{let value=hex.replace('#','');if(value.length===3)value=[...value].map(char=>char+char).join('');const rgb=[0,2,4].map(index=>parseInt(value.slice(index,index+2),16)/255).map(channel=>channel<=0.04045?channel/12.92:((channel+0.055)/1.055)**2);return 0.2126*rgb[0]+0.7152*rgb[1]+0.0722*rgb[2];};
 const [a,b]=[luminance(hexA),luminance(hexB)];return (Math.max(a,b)+0.05)/(Math.min(a,b)+0.05);
}
export function ThemeLivePreviewCard({ config, siteSlug }: { config: SiteThemeConfig; siteSlug: string }) {
 const mode=config.mode==='dark'?'Sombre':config.mode==='dim'?'Mi-sombre':'Clair',vars=config.variables.customVars,preview=Object.keys(vars).map(key=>`{{var.${key}}}`).join(' · ');
 const backdrop=config.variables.backgroundVideoUrl?'Vidéo de fond active':config.variables.backgroundImageUrl?'Image de fond active':'Aucun média de fond';
 const manifestPath=`/api/v1/render/${siteSlug}/manifest.json`;
 const openManifest=()=>Platform.OS==='web'?(typeof window!=='undefined'&&window.open(manifestPath,'_blank','noopener,noreferrer')):void Linking.openURL(manifestPath);
 const ratio=wcagContrastRatio(config.colors.text,config.colors.background);
 return <View testID="theme-live-preview" style={{gap:10,padding:14,borderWidth:1,borderRadius:12,backgroundColor:config.colors.surface,borderColor:config.colors.border}}><ThemedText type="subtitle">Aperçu du thème · {siteSlug}</ThemedText><ThemedText>{mode}</ThemedText><ThemedText testID="theme-contrast-badge">Contraste texte/fond : {ratio.toFixed(2)}:1 {ratio>=4.5?'✓ AA':'⚠ Faible'}</ThemedText><View style={{flexDirection:'row',flexWrap:'wrap',gap:8}}>{swatches.map(key=><View key={key} style={{padding:8,borderWidth:1,borderColor:config.colors.border,borderRadius:8}}><View style={{width:28,height:18,backgroundColor:config.colors[key]}}/><ThemedText>{labels[key]} · {config.colors[key]}</ThemedText></View>)}</View><ThemedText>{backdrop}</ThemedText><ThemedText>{interpolateVars(preview,vars)||'Aucune variable personnalisée'}</ThemedText><Pressable testID="theme-manifest-link" accessibilityRole="link" onPress={openManifest}><ThemedText>{manifestPath}</ThemedText></Pressable></View>;
}
