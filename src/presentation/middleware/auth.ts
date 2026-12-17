import type { NextFunction, Request, Response } from 'express';
import type { User } from '../../generated/prisma/client.js';
import type { RbacService, PermissionCode } from '../../application/rbac.js';
import type { TokenService } from '../../infrastructure/tokenService.js';
import { forbidden, unauthorized } from '../../shared/errors.js';

export interface AuthContext {
  userId: string;
  user: User;
  permissions: Set<string>;
}

export function requireAuth(tokenService: TokenService, rbacService: RbacService) {
  return async (req: Request, _res: Response, next: NextFunction) => {
    try {
      const token = extractBearerToken(req.header('authorization'));
      if (!token) {
        throw unauthorized();
      }
      const claims = await tokenService.verifyAccessToken(token);
      const user = await rbacService.getActiveUser(claims.sub);
      const permissions = await rbacService.getUserPermissions(claims.sub);
      req.auth = { userId: claims.sub, user, permissions };
      next();
    } catch {
      next(unauthorized());
    }
  };
}

export function requirePermission(permission: PermissionCode) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) {
      next(unauthorized());
      return;
    }
    if (!req.auth.permissions.has(permission)) {
      next(forbidden(`Missing permission ${permission}`, 'PERMISSION_DENIED'));
      return;
    }
    next();
  };
}

function extractBearerToken(header: string | undefined): string | null {
  if (!header) {
    return null;
  }
  const match = /^Bearer\s+(.+)$/iu.exec(header);
  return match?.[1] ?? null;
}
