export interface FormFieldDef {
  name: string
  label: string
  type: 'text' | 'textarea' | 'number' | 'email' | 'date' | 'select' | 'checkbox' | 'repeater' | 'computed'
  required?: boolean
  stepId?: string
  options?: unknown[]
  formula?: string
  subFields?: FormFieldDef[]
  minItems?: number
  maxItems?: number
  showIf?: { field: string; op: string; value?: unknown }
  requiredIf?: { field: string; op: string; value?: unknown }
}

export interface FormDef {
  id: string
  siteId: string
  uid: string
  name: string
  entityUid: string | null
  fields: FormFieldDef[]
  honeypot: string
  status: string
  createdAt: string
  steps?: unknown[]
  contentMapping?: unknown
  accessPolicy?: unknown
  moderationEnabled?: boolean
  updatedAt?: string
}

export type SubmissionStatus = 'received' | 'spam'

export interface Submission {
  id: string
  siteId: string
  formId: string
  data: Record<string, unknown>
  ip: string | null
  status: SubmissionStatus
  createdAt: string
  computed?: Record<string, unknown>
  targetDocumentId?: string | null
  moderationStatus?: string
  ownerUserId?: string | null
  editTokenHash?: string | null
  updatedAt?: string
}

export interface FormInput {
  siteId: string
  uid: string
  name: string
  entityUid?: string | null
  fields?: FormFieldDef[]
  honeypot?: string
  status?: string
  steps?: unknown[]
  contentMapping?: unknown
  accessPolicy?: unknown
  moderationEnabled?: boolean
}

export interface SubmissionInput {
  siteId: string
  formId: string
  data: Record<string, unknown>
  ip?: string | null
  status?: SubmissionStatus
  computed?: Record<string, unknown>
  targetDocumentId?: string | null
  moderationStatus?: string
  ownerUserId?: string | null
  editTokenHash?: string | null
}
export interface FormStore {
  upsertForm: (input: FormInput) => Promise<FormDef>
  findFormByUid: (siteId: string, uid: string) => Promise<FormDef | null>
  listForms: (siteId: string) => Promise<FormDef[]>
  deleteForm: (siteId: string, uid: string) => Promise<boolean>
  createSubmission: (input: SubmissionInput) => Promise<Submission>
  updateSubmission: (id: string, patch: Partial<Submission>) => Promise<Submission | null>
  findSubmissionById: (id: string) => Promise<Submission | null>
  listSubmissions: (siteId: string, formId?: string, limit?: number) => Promise<Submission[]>
  listSubmissionsByOwner: (siteId: string, ownerUserId: string, limit?: number) => Promise<Array<Submission & { formUid?: string }>>
  deleteSubmission: (id: string) => Promise<boolean>
}
