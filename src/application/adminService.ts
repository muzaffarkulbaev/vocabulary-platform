import type { Prisma, PrismaClient } from '../generated/prisma/client.js';
import { notFound } from '../shared/errors.js';
import { paginationMeta, type Pagination } from '../shared/pagination.js';
import { publicUser, publicWord, publicWorkspace } from './serializers.js';

export class AdminService {
  constructor(private readonly db: PrismaClient) {}

  async listUsers(actorUserId: string, requestId: string, query: Pagination & { search?: string }) {
    const where: Prisma.UserWhereInput = query.search
      ? {
          OR: [
            { fullName: { contains: query.search, mode: 'insensitive' } },
            { email: { contains: query.search, mode: 'insensitive' } }
          ]
        }
      : {};
    const [total, users] = await Promise.all([
      this.db.user.count({ where }),
      this.db.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: query.offset,
        take: query.limit
      })
    ]);
    await this.audit(actorUserId, 'admin.users.list', 'User', null, requestId);
    return { data: users.map(publicUser), meta: paginationMeta(query, total) };
  }

  async getUser(actorUserId: string, requestId: string, userId: string) {
    const user = await this.db.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw notFound('USER_NOT_FOUND', 'User not found');
    }
    await this.audit(actorUserId, 'admin.users.read', 'User', userId, requestId);
    return publicUser(user);
  }

  async userWorkspaces(actorUserId: string, requestId: string, userId: string) {
    await this.ensureUser(userId);
    const workspaces = await this.db.workspace.findMany({
      where: { userId, deletedAt: null },
      orderBy: { createdAt: 'desc' }
    });
    await this.audit(actorUserId, 'admin.workspaces.read', 'Workspace', userId, requestId);
    return workspaces.map(publicWorkspace);
  }

  async userWorkspaceWords(
    actorUserId: string,
    requestId: string,
    userId: string,
    workspaceId: string,
    query: Pagination
  ) {
    await this.ensureUser(userId);
    const workspace = await this.db.workspace.findFirst({
      where: { id: workspaceId, userId, deletedAt: null }
    });
    if (!workspace) {
      throw notFound('WORKSPACE_NOT_FOUND', 'Workspace not found');
    }
    const where: Prisma.VocabularyEntryWhereInput = {
      scope: 'USER',
      ownerUserId: userId,
      workspaceId,
      deletedAt: null
    };
    const [total, words] = await Promise.all([
      this.db.vocabularyEntry.count({ where }),
      this.db.vocabularyEntry.findMany({
        where,
        include: { topic: true, progress: { where: { userId, workspaceId }, take: 1 } },
        orderBy: { createdAt: 'desc' },
        skip: query.offset,
        take: query.limit
      })
    ]);
    await this.audit(actorUserId, 'admin.vocabulary.read', 'Workspace', workspaceId, requestId);
    return {
      data: words.map((word) => publicWord({ ...word, progress: word.progress[0] ?? null })),
      meta: paginationMeta(query, total)
    };
  }

  private async ensureUser(userId: string): Promise<void> {
    const exists = await this.db.user.count({ where: { id: userId } });
    if (!exists) {
      throw notFound('USER_NOT_FOUND', 'User not found');
    }
  }

  private async audit(
    actorUserId: string,
    action: string,
    targetType: string,
    targetId: string | null,
    requestId: string
  ): Promise<void> {
    await this.db.auditLog.create({
      data: {
        actorUserId,
        action,
        targetType,
        targetId,
        requestId
      }
    });
  }
}
