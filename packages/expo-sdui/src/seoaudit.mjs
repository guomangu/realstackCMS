export const normalizeSeoAuditNode=(n={})=>({...n,score:Math.max(0,Math.min(100,Number(n.score)||0)),issues:Array.isArray(n.issues)?n.issues:[]})
export const formatAuditIssue=(issue)=>String(issue||'').replaceAll('_',' ')
