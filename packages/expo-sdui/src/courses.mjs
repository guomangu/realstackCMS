export const normalizeCourseCatalogNode=(n={})=>({...n,type:'ui.course_catalog',props:{...(n.props||{}),limit:Math.max(1,Number(n.props?.limit)||10)}})
export const normalizeCourseProgress=(value)=>Math.max(0,Math.min(100,Number(value)||0))
