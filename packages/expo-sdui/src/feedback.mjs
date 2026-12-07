export const normalizeFeedbackPosts=(value)=>{if(!value||typeof value!=='object')return [];return Array.isArray(value)?value.filter(Boolean):value.items||value.posts||value.rows||[]}
