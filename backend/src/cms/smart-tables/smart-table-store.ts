export class SmartTableStore {
 private tables:any[]=[];private rows=new Map<string,Map<string,any>>()
 async listTables(siteId:string){return this.tables.filter(x=>x.siteId===siteId)}
 async createTable(input:any){const t={...input,id:input.id||crypto.randomUUID()};this.tables.push(t);this.rows.set(t.id,new Map());return t}
 async deleteTable(id:string){const n=this.tables.length;this.tables=this.tables.filter(x=>x.id!==id);this.rows.delete(id);return n!==this.tables.length}
 async listRows(tableId:string){return [...(this.rows.get(tableId)?.values()||[])]}
 async upsertRow(tableId:string,key:string,data:any){if(!this.rows.has(tableId))this.rows.set(tableId,new Map());const row={key,data};this.rows.get(tableId)!.set(key,row);return row}
 async deleteRow(tableId:string,key:string){return this.rows.get(tableId)?.delete(key)||false}
 async exportCsv(tableId:string){const rows=await this.listRows(tableId),keys=[...new Set(rows.flatMap(r=>Object.keys(r.data)))];const safe=(v:any)=>{let s=String(v??'');if(/^[=+@\-\t\r]/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"'};return [keys.map(safe).join(','),...rows.map(r=>keys.map(k=>safe(r.data[k])).join(','))].join('\n')}
}
