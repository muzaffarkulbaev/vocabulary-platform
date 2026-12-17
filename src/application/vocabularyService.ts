import type { Prisma, PrismaClient } from '../generated/prisma/client.js';
import { conflict, notFound, unprocessable } from '../shared/errors.js';
import { normalizeTerm, normalizeText, sanitizeMetadata } from '../shared/normalize.js';
import { paginationMeta, type Pagination } from '../shared/pagination.js';
import { assertWorkspace } from './workspaceService.js';
import { publicTopic, publicWord } from './serializers.js';

type WordInput = {
  term: string;
  baseMeaning: string;
  targetDefinition?: string;
  exampleTarget?: string;
  exampleBase?: string;
  partOfSpeech?: string;
  pronunciation?: string;
  notes?: string;
  metadata?: unknown;
  topicId?: string | null;
};

export class VocabularyService {
  constructor(private readonly db: PrismaClient) {}

  async list(
    userId: string,
    workspaceId: string,
    query: Pagination & {
      search?: string;
      topicId?: string;
      partOfSpeech?: string;
      state?: string;
      sort?: 'createdAt' | 'term' | 'progress';
    }
  ) {
    await assertWorkspace(this.db, userId, workspaceId);
    const where: Prisma.VocabularyEntryWhereInput = {
      scope: 'USER',
      ownerUserId: userId,
      workspaceId,
      deletedAt: null,
      ...(query.topicId ? { topicId: query.topicId } : {}),
      ...(query.partOfSpeech ? { partOfSpeech: query.partOfSpeech } : {})
    };
    if (query.search) {
      const search = normalizeText(query.search);
      where.OR = [
        { term: { contains: search, mode: 'insensitive' } },
        { targetDefinition: { contains: search, mode: 'insensitive' } },
        { baseMeaning: { contains: search, mode: 'insensitive' } }
      ];
    }
    if (query.state) {
      where.progress = { some: { userId, workspaceId, state: query.state as never } };
    }
    const orderBy: Prisma.VocabularyEntryOrderByWithRelationInput[] =
      query.sort === 'term'
        ? [{ normalizedTerm: 'asc' }]
        : query.sort === 'progress'
          ? [{ progress: { _count: 'desc' } }, { createdAt: 'desc' }]
          : [{ createdAt: 'desc' }];
    const [total, words] = await Promise.all([
      this.db.vocabularyEntry.count({ where }),
      this.db.vocabularyEntry.findMany({
        where,
        include: { topic: true, progress: { where: { userId, workspaceId }, take: 1 } },
        orderBy,
        skip: query.offset,
        take: query.limit
      })
    ]);
    return {
      data: words.map((word) => publicWord({ ...word, progress: word.progress[0] ?? null })),
      meta: paginationMeta(query, total)
    };
  }

  async create(userId: string, workspaceId: string, input: WordInput) {
    const workspace = await assertWorkspace(this.db, userId, workspaceId);
    const normalized = normalizeTerm(input.term);
    const existing = await this.db.vocabularyEntry.findFirst({
      where: { scope: 'USER', workspaceId, normalizedTerm: normalized }
    });
    if (existing && !existing.deletedAt) {
      throw conflict('WORD_ALREADY_EXISTS', 'Word already exists in this workspace');
    }
    const data = await this.inputToData(input, normalized);
    const word = await this.db.$transaction(async (tx) => {
      const saved = existing
        ? await tx.vocabularyEntry.update({
            where: { id: existing.id },
            data: {
              ...data,
              deletedAt: null,
              ownerUserId: userId,
              workspaceId,
              learningLanguageCode: workspace.learningLanguageCode,
              baseLanguageCode: workspace.baseLanguageCode
            }
          })
        : await tx.vocabularyEntry.create({
            data: {
              ...data,
              scope: 'USER',
              ownerUserId: userId,
              workspaceId,
              learningLanguageCode: workspace.learningLanguageCode,
              baseLanguageCode: workspace.baseLanguageCode
            }
          });
      await tx.userWordProgress.upsert({
        where: {
          userId_workspaceId_vocabularyEntryId: {
            userId,
            workspaceId,
            vocabularyEntryId: saved.id
          }
        },
        update: {},
        create: {
          userId,
          workspaceId,
          vocabularyEntryId: saved.id
        }
      });
      return tx.vocabularyEntry.findUniqueOrThrow({
        where: { id: saved.id },
        include: { topic: true, progress: { where: { userId, workspaceId }, take: 1 } }
      });
    });
    return publicWord({ ...word, progress: word.progress[0] ?? null });
  }

  async get(userId: string, workspaceId: string, wordId: string) {
    await assertWorkspace(this.db, userId, workspaceId);
    const word = await this.db.vocabularyEntry.findFirst({
      where: { id: wordId, scope: 'USER', ownerUserId: userId, workspaceId, deletedAt: null },
      include: { topic: true, progress: { where: { userId, workspaceId }, take: 1 } }
    });
    if (!word) {
      throw notFound('WORD_NOT_FOUND', 'Word not found');
    }
    return publicWord({ ...word, progress: word.progress[0] ?? null });
  }

  async update(userId: string, workspaceId: string, wordId: string, input: Partial<WordInput>) {
    const current = await this.db.vocabularyEntry.findFirst({
      where: { id: wordId, scope: 'USER', ownerUserId: userId, workspaceId, deletedAt: null }
    });
    if (!current) {
      throw notFound('WORD_NOT_FOUND', 'Word not found');
    }
    if (input.term) {
      const normalized = normalizeTerm(input.term);
      const duplicate = await this.db.vocabularyEntry.findFirst({
        where: { workspaceId, normalizedTerm: normalized, deletedAt: null, NOT: { id: wordId } }
      });
      if (duplicate) {
        throw conflict('WORD_ALREADY_EXISTS', 'Word already exists in this workspace');
      }
    }
    const merged = {
      term: input.term ?? current.term,
      baseMeaning: input.baseMeaning ?? current.baseMeaning,
      targetDefinition: input.targetDefinition ?? current.targetDefinition ?? undefined,
      exampleTarget: input.exampleTarget ?? current.exampleTarget ?? undefined,
      exampleBase: input.exampleBase ?? current.exampleBase ?? undefined,
      partOfSpeech: input.partOfSpeech ?? current.partOfSpeech ?? undefined,
      pronunciation: input.pronunciation ?? current.pronunciation ?? undefined,
      notes: input.notes ?? current.notes ?? undefined,
      metadata: input.metadata ?? current.metadata ?? undefined,
      topicId: input.topicId ?? current.topicId
    };
    const data = await this.inputToData(
      merged,
      input.term ? normalizeTerm(input.term) : current.normalizedTerm
    );
    const word = await this.db.vocabularyEntry.update({
      where: { id: wordId },
      data,
      include: { topic: true, progress: { where: { userId, workspaceId }, take: 1 } }
    });
    return publicWord({ ...word, progress: word.progress[0] ?? null });
  }

  async remove(userId: string, workspaceId: string, wordId: string): Promise<void> {
    const word = await this.db.vocabularyEntry.findFirst({
      where: { id: wordId, scope: 'USER', ownerUserId: userId, workspaceId, deletedAt: null }
    });
    if (!word) {
      throw notFound('WORD_NOT_FOUND', 'Word not found');
    }
    await this.db.vocabularyEntry.update({
      where: { id: wordId },
      data: { deletedAt: new Date() }
    });
  }

  private async inputToData(input: WordInput, normalizedTermValue: string) {
    if (!input.term || !input.baseMeaning) {
      throw unprocessable('WORD_REQUIRED_FIELDS', 'term and baseMeaning are required');
    }
    if (input.topicId) {
      const topic = await this.db.topic.findFirst({ where: { id: input.topicId, active: true } });
      if (!topic) {
        throw unprocessable('TOPIC_NOT_FOUND', 'Topic not found');
      }
    }
    let metadata: unknown;
    try {
      metadata = sanitizeMetadata(input.metadata);
    } catch {
      throw unprocessable('METADATA_TOO_LARGE', 'Metadata payload is too large');
    }
    return {
      term: normalizeText(input.term),
      normalizedTerm: normalizedTermValue,
      baseMeaning: normalizeText(input.baseMeaning),
      targetDefinition: input.targetDefinition ? normalizeText(input.targetDefinition) : null,
      exampleTarget: input.exampleTarget ? normalizeText(input.exampleTarget) : null,
      exampleBase: input.exampleBase ? normalizeText(input.exampleBase) : null,
      partOfSpeech: input.partOfSpeech ? normalizeText(input.partOfSpeech) : null,
      pronunciation: input.pronunciation ? normalizeText(input.pronunciation) : null,
      notes: input.notes ? normalizeText(input.notes) : null,
      metadata: metadata as Prisma.InputJsonValue | undefined,
      topicId: input.topicId ?? null
    };
  }
}

export class CatalogService {
  constructor(private readonly db: PrismaClient) {}

  async topics(userId: string, workspaceId: string) {
    await assertWorkspace(this.db, userId, workspaceId);
    const topics = await this.db.topic.findMany({
      where: { active: true },
      orderBy: { sortOrder: 'asc' }
    });
    return topics.map(publicTopic);
  }

  async words(
    userId: string,
    workspaceId: string,
    query: Pagination & { search?: string; topicId?: string; partOfSpeech?: string }
  ) {
    const workspace = await assertWorkspace(this.db, userId, workspaceId);
    const where: Prisma.VocabularyEntryWhereInput = {
      scope: 'GLOBAL',
      learningLanguageCode: workspace.learningLanguageCode,
      baseLanguageCode: workspace.baseLanguageCode,
      deletedAt: null,
      ...(query.topicId ? { topicId: query.topicId } : {}),
      ...(query.partOfSpeech ? { partOfSpeech: query.partOfSpeech } : {})
    };
    if (query.search) {
      const search = normalizeText(query.search);
      where.OR = [
        { term: { contains: search, mode: 'insensitive' } },
        { targetDefinition: { contains: search, mode: 'insensitive' } },
        { baseMeaning: { contains: search, mode: 'insensitive' } }
      ];
    }
    const [total, words] = await Promise.all([
      this.db.vocabularyEntry.count({ where }),
      this.db.vocabularyEntry.findMany({
        where,
        include: { topic: true, progress: { where: { userId, workspaceId }, take: 1 } },
        orderBy: [{ normalizedTerm: 'asc' }],
        skip: query.offset,
        take: query.limit
      })
    ]);
    return {
      data: words.map((word) => publicWord({ ...word, progress: word.progress[0] ?? null })),
      meta: paginationMeta(query, total)
    };
  }

  async getWord(userId: string, workspaceId: string, wordId: string) {
    const workspace = await assertWorkspace(this.db, userId, workspaceId);
    const word = await this.db.vocabularyEntry.findFirst({
      where: {
        id: wordId,
        scope: 'GLOBAL',
        learningLanguageCode: workspace.learningLanguageCode,
        baseLanguageCode: workspace.baseLanguageCode,
        deletedAt: null
      },
      include: { topic: true, progress: { where: { userId, workspaceId }, take: 1 } }
    });
    if (!word) {
      throw notFound('CATALOG_WORD_NOT_FOUND', 'Catalog word not found');
    }
    return publicWord({ ...word, progress: word.progress[0] ?? null });
  }
}
