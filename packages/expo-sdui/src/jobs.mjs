export const normalizeJobBoardNode=(n={})=>({...n,type:'ui.job_board',props:{...(n.props||{}),limit:Math.max(1,Number(n.props?.limit)||20)}})
export const buildJobApplicationPayload=(name,email,resumeUrl)=>({applicantName:String(name||'').trim(),applicantEmail:String(email||'').trim().toLowerCase(),...(resumeUrl?{resumeUrl:String(resumeUrl)}:{})})
