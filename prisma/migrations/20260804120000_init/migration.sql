CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TYPE "UserStatus" AS ENUM ('ACTIVE', 'BLOCKED', 'DELETED');
CREATE TYPE "TextDirection" AS ENUM ('LTR', 'RTL');
CREATE TYPE "VocabularyScope" AS ENUM ('GLOBAL', 'USER');
CREATE TYPE "LearningState" AS ENUM ('NEW', 'LEARNING', 'REVIEW', 'MASTERED', 'DIFFICULT');
CREATE TYPE "ReviewRating" AS ENUM ('AGAIN', 'HARD', 'GOOD', 'EASY');
CREATE TYPE "TrainingSource" AS ENUM ('USER', 'GLOBAL', 'MIXED');
CREATE TYPE "TrainingSessionStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'EXPIRED');
CREATE TYPE "GameType" AS ENUM ('FLASHCARDS', 'MEMORY', 'QUIZ', 'MATCHING');
CREATE TYPE "GameRoundStatus" AS ENUM ('ACTIVE', 'COMPLETED', 'EXPIRED');

CREATE TABLE "users" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "fullName" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "normalizedEmail" TEXT NOT NULL UNIQUE,
  "passwordHash" TEXT NOT NULL,
  "status" "UserStatus" NOT NULL DEFAULT 'ACTIVE',
  "timezone" TEXT NOT NULL DEFAULT 'UTC',
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "refresh_sessions" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "tokenHash" TEXT NOT NULL UNIQUE,
  "familyId" UUID NOT NULL,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "revokedAt" TIMESTAMPTZ,
  "replacedById" UUID REFERENCES "refresh_sessions"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "userAgent" TEXT,
  "ipHash" TEXT,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "roles" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "code" TEXT NOT NULL UNIQUE,
  "description" TEXT
);

CREATE TABLE "permissions" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "code" TEXT NOT NULL UNIQUE,
  "description" TEXT
);

CREATE TABLE "user_roles" (
  "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "roleId" UUID NOT NULL REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  PRIMARY KEY ("userId", "roleId")
);

CREATE TABLE "role_permissions" (
  "roleId" UUID NOT NULL REFERENCES "roles"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "permissionId" UUID NOT NULL REFERENCES "permissions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  PRIMARY KEY ("roleId", "permissionId")
);

CREATE TABLE "audit_logs" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "actorUserId" UUID REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "action" TEXT NOT NULL,
  "targetType" TEXT NOT NULL,
  "targetId" TEXT,
  "requestId" TEXT NOT NULL,
  "ipHash" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "languages" (
  "code" TEXT PRIMARY KEY,
  "englishName" TEXT NOT NULL,
  "nativeName" TEXT NOT NULL,
  "script" TEXT,
  "textDirection" "TextDirection" NOT NULL DEFAULT 'LTR',
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "workspaces" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "learningLanguageCode" TEXT NOT NULL REFERENCES "languages"("code") ON DELETE RESTRICT ON UPDATE CASCADE,
  "baseLanguageCode" TEXT NOT NULL REFERENCES "languages"("code") ON DELETE RESTRICT ON UPDATE CASCADE,
  "name" TEXT,
  "isDefault" BOOLEAN NOT NULL DEFAULT false,
  "deletedAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT "workspaces_languages_differ" CHECK ("learningLanguageCode" <> "baseLanguageCode"),
  CONSTRAINT "workspaces_user_pair_unique" UNIQUE ("userId", "learningLanguageCode", "baseLanguageCode")
);

CREATE TABLE "topics" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "code" TEXT NOT NULL UNIQUE,
  "title" TEXT NOT NULL,
  "description" TEXT,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "sortOrder" INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE "vocabulary_entries" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "scope" "VocabularyScope" NOT NULL,
  "ownerUserId" UUID REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "workspaceId" UUID REFERENCES "workspaces"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "learningLanguageCode" TEXT NOT NULL,
  "baseLanguageCode" TEXT NOT NULL,
  "term" TEXT NOT NULL,
  "normalizedTerm" TEXT NOT NULL,
  "targetDefinition" TEXT,
  "baseMeaning" TEXT NOT NULL,
  "exampleTarget" TEXT,
  "exampleBase" TEXT,
  "partOfSpeech" TEXT,
  "pronunciation" TEXT,
  "notes" TEXT,
  "metadata" JSONB,
  "topicId" UUID REFERENCES "topics"("id") ON DELETE SET NULL ON UPDATE CASCADE,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "deletedAt" TIMESTAMPTZ,
  CONSTRAINT "vocabulary_user_scope_shape" CHECK (
    ("scope" = 'USER' AND "ownerUserId" IS NOT NULL AND "workspaceId" IS NOT NULL)
    OR ("scope" = 'GLOBAL' AND "ownerUserId" IS NULL AND "workspaceId" IS NULL)
  )
);

CREATE TABLE "user_word_progress" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "workspaceId" UUID NOT NULL REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "vocabularyEntryId" UUID NOT NULL REFERENCES "vocabulary_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "state" "LearningState" NOT NULL DEFAULT 'NEW',
  "dueAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "lastReviewedAt" TIMESTAMPTZ,
  "difficulty" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "stability" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "scheduledDays" INTEGER NOT NULL DEFAULT 0,
  "reps" INTEGER NOT NULL DEFAULT 0,
  "lapses" INTEGER NOT NULL DEFAULT 0,
  "masteryScore" DOUBLE PRECISION NOT NULL DEFAULT 0,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE ("userId", "workspaceId", "vocabularyEntryId")
);

CREATE TABLE "review_attempts" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "workspaceId" UUID NOT NULL REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "vocabularyEntryId" UUID NOT NULL REFERENCES "vocabulary_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "gameRoundId" UUID,
  "rating" "ReviewRating" NOT NULL,
  "isCorrect" BOOLEAN,
  "previousState" JSONB,
  "nextState" JSONB,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "training_sessions" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "workspaceId" UUID NOT NULL REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "source" "TrainingSource" NOT NULL,
  "count" INTEGER NOT NULL,
  "status" "TrainingSessionStatus" NOT NULL DEFAULT 'ACTIVE',
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "completedAt" TIMESTAMPTZ,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT "training_count_range" CHECK ("count" BETWEEN 10 AND 30)
);

CREATE TABLE "training_session_items" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "sessionId" UUID NOT NULL REFERENCES "training_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "vocabularyEntryId" UUID NOT NULL REFERENCES "vocabulary_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "position" INTEGER NOT NULL,
  "term" TEXT NOT NULL,
  "targetDefinition" TEXT,
  "baseMeaning" TEXT NOT NULL,
  "exampleTarget" TEXT,
  "exampleBase" TEXT,
  "metadata" JSONB,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE ("sessionId", "vocabularyEntryId")
);

CREATE TABLE "game_rounds" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "userId" UUID NOT NULL REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "workspaceId" UUID NOT NULL REFERENCES "workspaces"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "sessionId" UUID NOT NULL REFERENCES "training_sessions"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "gameType" "GameType" NOT NULL,
  "status" "GameRoundStatus" NOT NULL DEFAULT 'ACTIVE',
  "payload" JSONB NOT NULL,
  "result" JSONB,
  "score" INTEGER NOT NULL DEFAULT 0,
  "startedAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "completedAt" TIMESTAMPTZ,
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE "game_attempts" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "roundId" UUID NOT NULL REFERENCES "game_rounds"("id") ON DELETE CASCADE ON UPDATE CASCADE,
  "userId" UUID NOT NULL,
  "workspaceId" UUID NOT NULL,
  "vocabularyEntryId" UUID REFERENCES "vocabulary_entries"("id") ON DELETE RESTRICT ON UPDATE CASCADE,
  "answerKey" TEXT,
  "answer" JSONB NOT NULL,
  "result" JSONB NOT NULL,
  "correct" BOOLEAN,
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE ("roundId", "answerKey")
);

CREATE UNIQUE INDEX "vocabulary_user_active_unique"
  ON "vocabulary_entries" ("workspaceId", "normalizedTerm")
  WHERE "scope" = 'USER' AND "deletedAt" IS NULL;

CREATE UNIQUE INDEX "vocabulary_global_active_unique"
  ON "vocabulary_entries" ("learningLanguageCode", "baseLanguageCode", "normalizedTerm")
  WHERE "scope" = 'GLOBAL' AND "deletedAt" IS NULL;

CREATE INDEX "refresh_sessions_active_idx" ON "refresh_sessions" ("userId", "revokedAt", "expiresAt");
CREATE INDEX "refresh_sessions_family_idx" ON "refresh_sessions" ("familyId");
CREATE INDEX "audit_logs_actor_created_idx" ON "audit_logs" ("actorUserId", "createdAt");
CREATE INDEX "audit_logs_target_idx" ON "audit_logs" ("targetType", "targetId");
CREATE INDEX "workspaces_user_deleted_idx" ON "workspaces" ("userId", "deletedAt");
CREATE INDEX "vocabulary_workspace_term_idx" ON "vocabulary_entries" ("workspaceId", "normalizedTerm");
CREATE INDEX "vocabulary_owner_workspace_deleted_idx" ON "vocabulary_entries" ("ownerUserId", "workspaceId", "deletedAt");
CREATE INDEX "vocabulary_global_lookup_idx" ON "vocabulary_entries" ("scope", "learningLanguageCode", "baseLanguageCode", "topicId", "deletedAt");
CREATE INDEX "vocabulary_pair_term_idx" ON "vocabulary_entries" ("learningLanguageCode", "baseLanguageCode", "normalizedTerm");
CREATE INDEX "progress_due_idx" ON "user_word_progress" ("workspaceId", "dueAt");
CREATE INDEX "progress_state_idx" ON "user_word_progress" ("userId", "workspaceId", "state");
CREATE INDEX "reviews_workspace_created_idx" ON "review_attempts" ("userId", "workspaceId", "createdAt");
CREATE INDEX "reviews_word_created_idx" ON "review_attempts" ("workspaceId", "vocabularyEntryId", "createdAt");
CREATE INDEX "sessions_workspace_created_idx" ON "training_sessions" ("userId", "workspaceId", "createdAt");
CREATE INDEX "sessions_status_expiry_idx" ON "training_sessions" ("status", "expiresAt");
CREATE INDEX "session_items_position_idx" ON "training_session_items" ("sessionId", "position");
CREATE INDEX "rounds_workspace_created_idx" ON "game_rounds" ("userId", "workspaceId", "createdAt");
CREATE INDEX "rounds_status_expiry_idx" ON "game_rounds" ("status", "expiresAt");
CREATE INDEX "attempts_workspace_created_idx" ON "game_attempts" ("userId", "workspaceId", "createdAt");
