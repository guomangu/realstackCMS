export const normalizeOnboardingTour=value=>Array.isArray(value)?value.filter(Boolean):value&&typeof value==='object'?(value.items||value.runs||value.jobs||value.steps||[]):[]
