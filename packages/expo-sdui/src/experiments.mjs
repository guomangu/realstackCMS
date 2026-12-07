export const normalizeExperimentVariant=(v)=>String(v||'control')
export const buildExperimentEventPayload=(variant,eventType='exposure')=>({variant:normalizeExperimentVariant(variant),eventType:String(eventType)})
