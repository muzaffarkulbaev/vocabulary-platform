CREATE TYPE "PendingRegistrationPurpose" AS ENUM ('REGISTER');
CREATE TYPE "PendingRegistrationStatus" AS ENUM ('PENDING', 'CONSUMED', 'SUPERSEDED', 'LOCKED');

CREATE TABLE "pending_registrations" (
  "id" UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  "normalizedEmail" TEXT NOT NULL,
  "email" TEXT NOT NULL,
  "fullName" TEXT NOT NULL,
  "passwordHash" TEXT NOT NULL,
  "otpHash" TEXT NOT NULL,
  "purpose" "PendingRegistrationPurpose" NOT NULL DEFAULT 'REGISTER',
  "status" "PendingRegistrationStatus" NOT NULL DEFAULT 'PENDING',
  "expiresAt" TIMESTAMPTZ NOT NULL,
  "attemptCount" INTEGER NOT NULL DEFAULT 0,
  "maxAttempts" INTEGER NOT NULL,
  "lastSentAt" TIMESTAMPTZ NOT NULL,
  "consumedAt" TIMESTAMPTZ,
  "timezone" TEXT NOT NULL DEFAULT 'UTC',
  "createdAt" TIMESTAMPTZ NOT NULL DEFAULT now(),
  "updatedAt" TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE UNIQUE INDEX "pending_registrations_active_email_unique"
  ON "pending_registrations" ("normalizedEmail", "purpose")
  WHERE "status" = 'PENDING';

CREATE INDEX "pending_registrations_lookup_idx"
  ON "pending_registrations" ("normalizedEmail", "purpose", "status", "expiresAt");

CREATE INDEX "pending_registrations_cleanup_idx"
  ON "pending_registrations" ("expiresAt", "status");
