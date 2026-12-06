export interface EntityGroup { id: string; uid: string; name: string; description?: string | null; }
export interface WorkflowStage { id: string; name: string; color: string; position: number; roles?: string[]; }
export interface WorkflowDef { id: string; name: string; stages: WorkflowStage[]; }
export interface MediaFolder { id: string; name: string; parentId?: string | null; }
export interface AuditLogEntry { id: string; action: string; actor?: string; createdAt: string; metadata?: Record<string, unknown>; }
export interface AdminRole { id: string; name: string; permissions: string[]; }
export interface EndUser { id: string; email: string; roleId?: string; status?: string; confirmed?: boolean; blocked?: boolean; }
export interface EndUserRole { id: string; name: string; permissions: string[]; }
export interface EmailConfig { provider: string; from: string; enabled: boolean; }
export interface TransferBundle { version: number; exportedAt: string; data: Record<string, unknown>; }
