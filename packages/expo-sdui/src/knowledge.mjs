export const normalizeGlossaryIndexNode=(n={})=>({...n,type:'ui.glossary_index',props:{...(n.props||{})}})
export const normalizeFaqHelpfulCount=(n)=>Math.max(0,Number(n)||0)
