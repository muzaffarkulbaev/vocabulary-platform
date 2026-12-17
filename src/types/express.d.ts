import type { AuthContext } from '../presentation/middleware/auth.js';

declare global {
  namespace Express {
    interface Request {
      requestId: string;
      auth?: AuthContext;
    }
  }
}
