import { z } from 'zod';
import { paginationQuerySchema } from '../../shared/pagination.js';

export const idParams = z.object({
  workspaceId: z.string().uuid().optional(),
  wordId: z.string().uuid().optional(),
  sessionId: z.string().uuid().optional(),
  roundId: z.string().uuid().optional(),
  userId: z.string().uuid().optional()
});

export const registerSchema = z
  .object({
    name: z.string().trim().min(1).max(120).optional(),
    fullName: z.string().trim().min(1).max(120).optional(),
    email: z.string().trim().email().max(320),
    password: z.string().min(8).max(256),
    timezone: z.string().trim().min(1).max(80).optional()
  })
  .refine((value) => value.name || value.fullName, {
    path: ['name'],
    message: 'Name is required'
  })
  .transform((value) => ({
    fullName: value.name ?? value.fullName!,
    email: value.email,
    password: value.password,
    timezone: value.timezone
  }));

export const registerVerifySchema = z.object({
  email: z.string().trim().email().max(320),
  code: z.string().regex(/^[0-9]{6}$/u, 'Code must be exactly six digits')
});

export const registerResendOtpSchema = z.object({
  email: z.string().trim().email().max(320)
});

export const loginSchema = z.object({
  email: z.string().trim().email().max(320),
  password: z.string().min(8).max(256)
});

export const workspaceCreateSchema = z.object({
  learningLanguageCode: z.string().trim().min(2).max(20),
  baseLanguageCode: z.string().trim().min(2).max(20),
  name: z.string().trim().min(1).max(120).optional(),
  isDefault: z.boolean().optional()
});

export const workspacePatchSchema = z.object({
  name: z.string().trim().min(1).max(120).nullable().optional()
});

export const wordCreateSchema = z.object({
  term: z.string().trim().min(1).max(240),
  baseMeaning: z.string().trim().min(1).max(1000),
  targetDefinition: z.string().trim().min(1).max(1000).optional(),
  exampleTarget: z.string().trim().min(1).max(1000).optional(),
  exampleBase: z.string().trim().min(1).max(1000).optional(),
  partOfSpeech: z.string().trim().min(1).max(80).optional(),
  pronunciation: z.string().trim().min(1).max(160).optional(),
  notes: z.string().trim().min(1).max(2000).optional(),
  metadata: z.unknown().optional(),
  topicId: z.string().uuid().nullable().optional()
});

export const wordPatchSchema = wordCreateSchema
  .partial()
  .refine((value) => Object.keys(value).length > 0, {
    message: 'At least one field must be provided'
  });

export const wordListQuery = paginationQuerySchema.extend({
  search: z.string().trim().min(1).max(120).optional(),
  topicId: z.string().uuid().optional(),
  partOfSpeech: z.string().trim().min(1).max(80).optional(),
  state: z.enum(['NEW', 'LEARNING', 'REVIEW', 'MASTERED', 'DIFFICULT']).optional(),
  sort: z.enum(['createdAt', 'term', 'progress']).default('createdAt')
});

export const catalogQuery = paginationQuerySchema.extend({
  search: z.string().trim().min(1).max(120).optional(),
  topicId: z.string().uuid().optional(),
  partOfSpeech: z.string().trim().min(1).max(80).optional()
});

export const trainingCreateSchema = z.object({
  count: z.number().int().min(10).max(30),
  source: z.enum(['USER', 'GLOBAL', 'MIXED']),
  topicIds: z.array(z.string().uuid()).max(20).default([])
});

export const gameStartParams = idParams.extend({
  gameType: z.enum(['FLASHCARDS', 'MEMORY', 'QUIZ', 'MATCHING'])
});

export const reviewRateBody = z.object({
  rating: z.enum(['AGAIN', 'HARD', 'GOOD', 'EASY'])
});

export const dailyQuery = z.object({
  range: z.enum(['7d', '30d']).default('7d')
});

export const gamesQuery = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional()
});

export const adminUsersQuery = paginationQuerySchema.extend({
  search: z.string().trim().min(1).max(120).optional()
});
