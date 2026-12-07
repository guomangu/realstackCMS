export const normalizeStatusBoardNode=(n={})=>({...n,type:'ui.status_board',props:{...(n.props||{})}})
export const getOverallStatus=(components=[])=>components.some(c=>c.status!=='operational')?'degraded':'operational'
