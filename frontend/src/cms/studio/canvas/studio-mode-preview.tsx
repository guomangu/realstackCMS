import type { ReactNode } from 'react';
import { View, type ViewStyle } from 'react-native';
import { StudioBtn } from '@/cms/studio/studio-btn';
import { ThemedText } from '@/components/themed-text';
import { ThemeOverrideContext } from '@/hooks/theme-override-context';
export type StudioPreviewMode='Site actif'|'Sombre'|'Mi-sombre'|'Clair';
type PreviewStyle=ViewStyle & {color:string};
const surfaces:Record<Exclude<StudioPreviewMode,'Site actif'>,PreviewStyle>={
 Sombre:{backgroundColor:'#0B0F17',color:'#F1F5F9'},
 'Mi-sombre':{backgroundColor:'#1E2533',color:'#E2E8F0'},
 Clair:{backgroundColor:'#FFFFFF',color:'#0F172A'},
};
export function modePreviewSurfaceStyle(mode:StudioPreviewMode):PreviewStyle|undefined{return mode==='Site actif'?undefined:surfaces[mode];}
export function StudioPreviewSurface({mode,children}:{mode:StudioPreviewMode;children:ReactNode}){const surface=modePreviewSurfaceStyle(mode);return <ThemeOverrideContext.Provider value={surface?{text:surface.color,textSecondary:surface.color,background:String(surface.backgroundColor),backgroundElement:String(surface.backgroundColor)}:null}>{children}</ThemeOverrideContext.Provider>;}
export function StudioModePreviewBar({mode,onChange}:{mode:StudioPreviewMode;onChange:(mode:StudioPreviewMode)=>void}) {
 const options:StudioPreviewMode[]=['Site actif','Sombre','Mi-sombre','Clair'];
 return <View style={{gap:6}}><ThemedText type="smallBold">Aperçu du thème</ThemedText><View style={{flexDirection:'row',flexWrap:'wrap'}}>{options.map(option=><StudioBtn key={option} accessibilityState={{selected:mode===option}} onPress={()=>onChange(option)}><ThemedText>{mode===option?'✓ ':''}{option}</ThemedText></StudioBtn>)}</View></View>;
}
