export const normalizeApiKey=(key={})=>{const{keyHash,...safe}=key;return safe}
export const normalizeUsageSummary=(usage={})=>Object.fromEntries(Object.entries(usage).map(([k,v])=>[k,Math.max(0,Number(v)||0)]))
