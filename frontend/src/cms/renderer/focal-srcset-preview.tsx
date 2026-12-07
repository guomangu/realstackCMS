import { createElement } from 'react';
import { Platform,View } from 'react-native';
import { ThemedText } from '@/components/themed-text';
export function FocalSrcsetPreview({url,focalX=.5,focalY=.5}:{url:string;focalX:number;focalY:number}){
 const variants=[320,640,1280].map(width=>`${url}${url.includes('?')?'&':'?'}w=${width}&fit=crop&focal=${focalX},${focalY} ${width}w`);
 const picture=Platform.OS==='web'?createElement('picture',null,createElement('img',{src:variants[1].split(' ')[0],srcSet:variants.join(', '),sizes:'(max-width: 640px) 100vw, 1280px',alt:'Responsive focal preview',style:{maxWidth:'100%',height:'auto'}})):null;
 return <View>{picture}<ThemedText>{variants.join('\n')}</ThemedText></View>;
}
