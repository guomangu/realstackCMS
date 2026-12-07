export const normalizeQaForumNode=(n={})=>({...n,type:'ui.qa_forum',props:{...(n.props||{}),limit:Math.max(1,Number(n.props?.limit)||20)}})
export const buildQaVotePayload=(delta)=>({delta:Number(delta)<0?-1:1})
