import type { Prisma, PrismaClient, User } from '../generated/prisma/client.js';
import { forbidden, unauthorized } from '../shared/errors.js';

export const permissions = [
  'profile.read.own',
  'workspaces.manage.own',
  'vocabulary.manage.own',
  'training.use.own',
  'statistics.read.own',
  'admin.users.read.any',
  'admin.workspaces.read.any',
  'admin.vocabulary.read.any'
] as const;

export const userPermissions = [
  'profile.read.own',
  'workspaces.manage.own',
  'vocabulary.manage.own',
  'training.use.own',
  'statistics.read.own'
] as const;

export const adminPermissions = [
  ...userPermissions,
  'admin.users.read.any',
  'admin.workspaces.read.any',
  'admin.vocabulary.read.any'
] as const;

export type PermissionCode = (typeof permissions)[number];
type Db = PrismaClient | Prisma.TransactionClient;

export async function ensureBaseRbac(db: Db): Promise<void> {
  for (const code of permissions) {
    await db.permission.upsert({
      where: { code },
      update: {},
      create: { code }
    });
  }
  await upsertRole(db, 'USER', 'Default authenticated user', userPermissions);
  await upsertRole(db, 'ADMIN', 'Read-only administrator', adminPermissions);
}

async function upsertRole(
  db: Db,
  code: string,
  description: string,
  permissionCodes: readonly PermissionCode[]
) {
  const role = await db.role.upsert({
    where: { code },
    update: { description },
    create: { code, description }
  });
  const found = await db.permission.findMany({ where: { code: { in: [...permissionCodes] } } });
  await db.rolePermission.deleteMany({ where: { roleId: role.id } });
  await db.rolePermission.createMany({
    data: found.map((permission) => ({ roleId: role.id, permissionId: permission.id })),
    skipDuplicates: true
  });
}

export class RbacService {
  constructor(private readonly db: Db) {}

  async getUserPermissions(userId: string): Promise<Set<string>> {
    const roles = await this.db.userRole.findMany({
      where: { userId },
      include: { role: { include: { permissions: { include: { permission: true } } } } }
    });
    return new Set(
      roles.flatMap((userRole) =>
        userRole.role.permissions.map((rolePermission) => rolePermission.permission.code)
      )
    );
  }

  async getActiveUser(userId: string): Promise<User> {
    const user = await this.db.user.findFirst({ where: { id: userId, status: 'ACTIVE' } });
    if (!user) {
      throw unauthorized();
    }
    return user;
  }

  async requirePermission(userId: string, permission: PermissionCode): Promise<void> {
    const granted = await this.getUserPermissions(userId);
    if (!granted.has(permission)) {
      throw forbidden(`Missing permission ${permission}`, 'PERMISSION_DENIED');
    }
  }
}
