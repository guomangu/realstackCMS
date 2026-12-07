export const normalizeClientPortalNode=(n={})=>({...n,type:'ui.client_portal',props:{...(n.props||{})}})
export const normalizeMilestoneStatus=(s)=>['pending','in_progress','approved','completed'].includes(s)?s:'pending'
