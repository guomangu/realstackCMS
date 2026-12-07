export const normalizeNpsSurveyNode=(n={})=>({...n,type:'ui.nps_survey',props:{...(n.props||{})}})
export const buildSurveyResponsePayload=(score,answers={})=>({npsScore:Math.max(0,Math.min(10,Math.round(Number(score)||0))),answers:answers&&typeof answers==='object'?answers:{}})
