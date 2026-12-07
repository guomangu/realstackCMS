import { createContext, useContext } from 'react';
export const SiteVarsContext = createContext<Record<string, unknown>>({});
const blocked = new Set(['__proto__','prototype','constructor']);
export function interpolateVars(text: unknown, vars: Record<string, unknown>): string {
 return String(text??'').replace(/\{\{\s*var\.([\w$.-]+)\s*\}\}/g,(_token,path:string)=>{
  const keys=path.split('.');if(keys.some(key=>!key||blocked.has(key)))return '';
  let value:unknown=vars;for(const key of keys){if(!value||typeof value!=='object'||!Object.prototype.hasOwnProperty.call(value,key))return '';value=(value as Record<string,unknown>)[key];}
  return value===null||value===undefined||typeof value==='object'?'':String(value);
 });
}
export function useInterpolatedText(value: unknown): string { return interpolateVars(value,useContext(SiteVarsContext)); }
