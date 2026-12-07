export const normalizeShortlinkQrNode=(n={})=>({...n,type:'ui.shortlink_qr',props:{...(n.props||{})}})
export const buildShortlinkUrl=(base,code)=>`${String(base).replace(/\/$/,'')}/${encodeURIComponent(code)}`
