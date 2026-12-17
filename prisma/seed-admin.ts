import 'dotenv/config';
import { createPrisma } from '../src/infrastructure/prisma.js';
import { ensureBaseRbac } from '../src/application/rbac.js';
import { PasswordService } from '../src/infrastructure/passwordService.js';
import { normalizeEmail } from '../src/shared/normalize.js';

const { DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_FULL_NAME } = process.env;
if (!DATABASE_URL || !ADMIN_EMAIL || !ADMIN_PASSWORD || !ADMIN_FULL_NAME) {
  throw new Error('DATABASE_URL, ADMIN_EMAIL, ADMIN_PASSWORD and ADMIN_FULL_NAME are required');
}
if (ADMIN_PASSWORD.length < 8) {
  throw new Error('ADMIN_PASSWORD must be at least 8 characters');
}

const db = createPrisma(DATABASE_URL);
const passwordService = new PasswordService();
await ensureBaseRbac(db);

const adminRole = await db.role.findUniqueOrThrow({ where: { code: 'ADMIN' } });
const passwordHash = await passwordService.hash(ADMIN_PASSWORD);
const user = await db.user.upsert({
  where: { normalizedEmail: normalizeEmail(ADMIN_EMAIL) },
  update: {
    fullName: ADMIN_FULL_NAME,
    email: ADMIN_EMAIL,
    passwordHash,
    status: 'ACTIVE'
  },
  create: {
    fullName: ADMIN_FULL_NAME,
    email: ADMIN_EMAIL,
    normalizedEmail: normalizeEmail(ADMIN_EMAIL),
    passwordHash,
    status: 'ACTIVE'
  }
});
await db.userRole.upsert({
  where: { userId_roleId: { userId: user.id, roleId: adminRole.id } },
  update: {},
  create: { userId: user.id, roleId: adminRole.id }
});
await db.$disconnect();
