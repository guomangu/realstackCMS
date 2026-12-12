export interface EndUserRole { id: string; siteId: string; slug: string; name: string; description: string; permissions: string[]; isSystem: boolean }
export interface EndUser { id: string; siteId: string; email: string; username: string | null; roleSlug: string; confirmed: boolean; blocked: boolean; createdAt: Date }
export interface EndUserInput { email: string; username?: string | null; passwordHash: string; roleSlug?: string; confirmed?: boolean; blocked?: boolean }
export interface EndUserRoleInput { slug: string; name: string; description?: string; permissions?: string[]; isSystem?: boolean }
export interface EndUserStore {
  listRoles(siteId: string): Promise<EndUserRole[]>; createRole(siteId: string, input: EndUserRoleInput): Promise<EndUserRole>; updateRole(siteId: string, id: string, input: Partial<EndUserRoleInput>): Promise<EndUserRole | null>; deleteRole(siteId: string, id: string): Promise<boolean>
  listUsers(siteId: string): Promise<EndUser[]>; findById(siteId: string, userId: string): Promise<EndUser | null>; findPasswordHashById(siteId: string, userId: string): Promise<string | null>; findByEmail(siteId: string, email: string): Promise<(EndUser & { passwordHash: string }) | null>; createUser(siteId: string, input: EndUserInput): Promise<EndUser>; updateUser(siteId: string, id: string, input: Partial<EndUserInput>): Promise<EndUser | null>; deleteUser(siteId: string, id: string): Promise<boolean>
}
