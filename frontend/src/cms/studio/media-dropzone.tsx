import { createElement, useId, useState, type ChangeEvent } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { cmsCraftProOps } from '@/cms/api/cms-craft-pro-ops-client';
import { ThemedText } from '@/components/themed-text';
export function MediaDropzone({siteSlug,onUploaded}:{siteSlug:string;onUploaded:()=>void}) {
 const [dragging,setDragging]=useState(false),[busy,setBusy]=useState(false);
 const inputId=`media-dropzone-${useId().replace(/:/g,'')}`;
 const upload=(files:File[])=>{if(!files.length)return;setBusy(true);void cmsCraftProOps.uploadAssets(siteSlug,files).then(onUploaded).catch(()=>undefined).finally(()=>setBusy(false))};
 const onFilesSelected=(event:ChangeEvent<HTMLInputElement>)=>{const files=Array.from(event.currentTarget.files??[]);event.currentTarget.value='';upload(files)};
 const pick=()=>{if(typeof document==='undefined')return;(document.getElementById(inputId) as HTMLInputElement|null)?.click()};
 const contents=<View style={{padding:14,borderWidth:2,borderStyle:'dashed',borderColor:dragging?'#e5422b':'#ccd2dc',backgroundColor:dragging?'#e5422b12':'transparent'}}><Pressable accessibilityRole="button" accessibilityLabel="Importer des fichiers" onPress={pick}><ThemedText>{busy?'Importation…':'Déposez plusieurs fichiers ou cliquez pour importer'}</ThemedText></Pressable></View>;
 if(Platform.OS!=='web')return contents;
 const input=createElement('input',{id:inputId,type:'file',multiple:true,accept:'image/*,application/pdf',onChange:onFilesSelected,'aria-label':'Fichiers à importer',style:{display:'none'}});
 return createElement('div',{onDragEnter:(e:DragEvent)=>{e.preventDefault();setDragging(true)},onDragOver:(e:DragEvent)=>e.preventDefault(),onDragLeave:()=>setDragging(false),onDrop:(e:DragEvent)=>{e.preventDefault();setDragging(false);upload(Array.from(e.dataTransfer?.files??[]))}},contents,input);
}
