export const normalizeFlowRuns=value=>Array.isArray(value)?value.filter(Boolean):value&&Array.isArray(value.runs)?value.runs:[]
