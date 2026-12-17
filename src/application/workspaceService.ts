import type { Prisma, PrismaClient, Workspace } from '../generated/prisma/client.js';
import { conflict, notFound, unprocessable } from '../shared/errors.js';
import { normalizeText } from '../shared/normalize.js';
import { publicLanguage, publicWorkspace } from './serializers.js';

type Db = PrismaClient | Prisma.TransactionClient;

export class LanguageService {
  constructor(private readonly db: Db) {}

  async list() {
    const languages = await this.db.language.findMany({
      where: { active: true },
      orderBy: { englishName: 'asc' }
    });
    return languages.map(publicLanguage);
  }
}

export class WorkspaceService {
  constructor(private readonly db: PrismaClient) {}

  async list(userId: string) {
    const workspaces = await this.db.workspace.findMany({
      where: { userId, deletedAt: null },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'asc' }]
    });
    return workspaces.map(publicWorkspace);
  }

  async create(
    userId: string,
    input: {
      learningLanguageCode: string;
      baseLanguageCode: string;
      name?: string;
      isDefault?: boolean;
    }
  ) {
    if (input.learningLanguageCode === input.baseLanguageCode) {
      throw unprocessable(
        'WORKSPACE_LANGUAGES_MUST_DIFFER',
        'Learning and base languages must differ'
      );
    }
    await this.assertLanguages(input.learningLanguageCode, input.baseLanguageCode);
    const existing = await this.db.workspace.findUnique({
      where: {
        userId_learningLanguageCode_baseLanguageCode: {
          userId,
          learningLanguageCode: input.learningLanguageCode,
          baseLanguageCode: input.baseLanguageCode
        }
      }
    });
    if (existing && !existing.deletedAt) {
      throw conflict('WORKSPACE_PAIR_EXISTS', 'Workspace language pair already exists');
    }
    if (existing?.deletedAt) {
      const restored = await this.db.$transaction(async (tx) => {
        if (input.isDefault) {
          await tx.workspace.updateMany({ where: { userId }, data: { isDefault: false } });
        }
        return tx.workspace.update({
          where: { id: existing.id },
          data: {
            deletedAt: null,
            name: input.name ? normalizeText(input.name) : existing.name,
            isDefault: input.isDefault ?? existing.isDefault
          }
        });
      });
      return publicWorkspace(restored);
    }
    const workspace = await this.db.$transaction(async (tx) => {
      const shouldDefault =
        input.isDefault ?? (await tx.workspace.count({ where: { userId, deletedAt: null } })) === 0;
      if (shouldDefault) {
        await tx.workspace.updateMany({ where: { userId }, data: { isDefault: false } });
      }
      return tx.workspace.create({
        data: {
          userId,
          learningLanguageCode: input.learningLanguageCode,
          baseLanguageCode: input.baseLanguageCode,
          name: input.name ? normalizeText(input.name) : null,
          isDefault: shouldDefault
        }
      });
    });
    return publicWorkspace(workspace);
  }

  async get(userId: string, workspaceId: string) {
    return publicWorkspace(await assertWorkspace(this.db, userId, workspaceId));
  }

  async update(userId: string, workspaceId: string, input: { name?: string | null }) {
    await assertWorkspace(this.db, userId, workspaceId);
    const workspace = await this.db.workspace.update({
      where: { id: workspaceId },
      data: {
        name: input.name === null ? null : input.name ? normalizeText(input.name) : undefined
      }
    });
    return publicWorkspace(workspace);
  }

  async remove(userId: string, workspaceId: string): Promise<void> {
    await assertWorkspace(this.db, userId, workspaceId);
    await this.db.workspace.update({
      where: { id: workspaceId },
      data: { deletedAt: new Date(), isDefault: false }
    });
  }

  async setDefault(userId: string, workspaceId: string) {
    await assertWorkspace(this.db, userId, workspaceId);
    const workspace = await this.db.$transaction(async (tx) => {
      await tx.workspace.updateMany({ where: { userId }, data: { isDefault: false } });
      return tx.workspace.update({ where: { id: workspaceId }, data: { isDefault: true } });
    });
    return publicWorkspace(workspace);
  }

  private async assertLanguages(
    learningLanguageCode: string,
    baseLanguageCode: string
  ): Promise<void> {
    const count = await this.db.language.count({
      where: { code: { in: [learningLanguageCode, baseLanguageCode] }, active: true }
    });
    if (count !== 2) {
      throw unprocessable('LANGUAGE_NOT_FOUND', 'One or more languages are not available');
    }
  }
}

export async function assertWorkspace(
  db: Db,
  userId: string,
  workspaceId: string
): Promise<Workspace> {
  const workspace = await db.workspace.findFirst({
    where: { id: workspaceId, userId, deletedAt: null }
  });
  if (!workspace) {
    throw notFound('WORKSPACE_NOT_FOUND', 'Workspace not found');
  }
  return workspace;
}
