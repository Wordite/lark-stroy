export enum ProjectPermission {
  CREATE = 'create',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
}

export enum LeadPermission {
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
  ASSIGN = 'assign',
}

export enum ContentPermission {
  READ = 'read',
  UPDATE = 'update',
}

export enum UserPermission {
  LIST = 'list',
  READ = 'read',
  UPDATE = 'update',
  DELETE = 'delete',
  BAN = 'ban',
}

export const PERMISSIONS = {
  project: Object.values(ProjectPermission),
  lead: Object.values(LeadPermission),
  content: Object.values(ContentPermission),
  user: Object.values(UserPermission),
} as const

export const USER_PERMISSIONS = {}

export const MANAGER_PERMISSIONS = {
  project: [ProjectPermission.READ, ProjectPermission.UPDATE, ProjectPermission.CREATE],
  lead: [LeadPermission.READ, LeadPermission.UPDATE, LeadPermission.ASSIGN],
  content: [ContentPermission.READ, ContentPermission.UPDATE],
  user: [UserPermission.LIST, UserPermission.READ],
}

export const ADMIN_PERMISSIONS = {
  project: [
    ProjectPermission.CREATE,
    ProjectPermission.READ,
    ProjectPermission.UPDATE,
    ProjectPermission.DELETE,
  ],
  lead: [
    LeadPermission.READ,
    LeadPermission.UPDATE,
    LeadPermission.DELETE,
    LeadPermission.ASSIGN,
  ],
  content: [ContentPermission.READ, ContentPermission.UPDATE],
  user: [
    UserPermission.LIST,
    UserPermission.READ,
    UserPermission.UPDATE,
    UserPermission.DELETE,
    UserPermission.BAN,
  ],
}
