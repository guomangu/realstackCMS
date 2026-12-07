import{z}from'zod'
export const FieldLayoutInputSchema=z.object({fields:z.array(z.object({name:z.string().min(1),tabName:z.string().nullable().optional(),widthPct:z.union([z.literal(25),z.literal(50),z.literal(75),z.literal(100)]).optional(),conditionJson:z.unknown().optional(),helpText:z.string().nullable().optional(),reusableFieldId:z.string().uuid().nullable().optional()}))})
export const ReusableFieldSchema=z.object({name:z.string().min(1),label:z.string().min(1),fieldType:z.string(),config:z.record(z.string(),z.unknown()).default({})})
