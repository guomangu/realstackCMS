export const normalizeLeaderboardNode=(n={})=>({...n,type:'ui.leaderboard',props:{...(n.props||{}),limit:Math.max(1,Number(n.props?.limit)||10)}})
export const normalizeLeaderboard=(rows=[])=>rows.map(r=>({...r,points:Math.max(0,Number(r.points)||0)}))
