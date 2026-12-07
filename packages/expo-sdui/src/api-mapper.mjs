export const inspectApiMapping=(mapping,payload)=>Object.entries(mapping||{}).map(([target,path])=>({target,value:String(path).split('.').reduce((v,k)=>v?.[k],payload)}))
