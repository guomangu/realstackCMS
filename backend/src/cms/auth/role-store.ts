export interface CmsRole { id: string; slug: string; name: string; permissions: string[]; isSystem: boolean }
export interface RoleStore {
  list(): Promise<CmsRole[]>
  create(input: Omit<CmsRole, 'id'>): Promise<CmsRole>
  update(id: string, patch: Partial<Pick<CmsRole, 'name' | 'permissions'>>): Promise<CmsRole | null>
  delete(id: string): Promise<boolean>
}
