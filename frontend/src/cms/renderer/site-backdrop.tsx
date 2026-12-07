import { createElement } from 'react';
import { ImageBackground, Platform, View } from 'react-native';
import type { SiteThemeConfig } from '../types-base';
export function SiteBackdrop({ theme }: { theme: Partial<SiteThemeConfig> }) {
 const vars=theme.variables, video=vars?.backgroundVideoUrl, image=vars?.backgroundImageUrl;
 const safeVideo=safeUrl(video), safeImage=safeUrl(image);
 if (!safeVideo && !safeImage) return null;
 const layer={position:'absolute' as const,top:0,right:0,bottom:0,left:0,zIndex:-1,opacity:0.35};
 return <View pointerEvents="none" style={layer}>{Platform.OS==='web' && safeVideo ? createElement('video',{src:safeVideo,autoPlay:true,muted:true,loop:true,playsInline:true,style:{width:'100%',height:'100%',objectFit:'cover'}}) : safeImage ? <ImageBackground source={{uri:safeImage}} resizeMode="cover" style={{width:'100%',height:'100%'}}/> : null}</View>;
}
function safeUrl(value?: string) { return value && (/^https?:\/\/[^\s"'<>]+$/i.test(value) || /^\/api\/v1\/media\/[A-Za-z0-9_./-]+$/.test(value)) && !value.includes('..') ? value : undefined; }
