export const keys = {
  auth: ['auth'] as const,
  languages: ['languages'] as const,
  workspaces: ['workspaces'] as const,
  workspace: (workspaceId: string) => ['workspace', workspaceId] as const,
  words: (workspaceId: string, params: unknown) => ['words', workspaceId, params] as const,
  topics: (workspaceId: string) => ['topics', workspaceId] as const,
  catalog: (workspaceId: string, params: unknown) => ['catalog', workspaceId, params] as const,
  session: (workspaceId: string, sessionId: string) =>
    ['training-session', workspaceId, sessionId] as const,
  round: (workspaceId: string, roundId: string) => ['game-round', workspaceId, roundId] as const,
  due: (workspaceId: string, params: unknown) => ['due-reviews', workspaceId, params] as const,
  overview: (workspaceId: string) => ['statistics-overview', workspaceId] as const,
  daily: (workspaceId: string, range: string) => ['statistics-daily', workspaceId, range] as const,
  games: (workspaceId: string) => ['statistics-games', workspaceId] as const,
  adminUsers: (params: unknown) => ['admin-users', params] as const,
  adminUser: (userId: string) => ['admin-user', userId] as const,
  adminWorkspaces: (userId: string) => ['admin-workspaces', userId] as const,
  adminWords: (userId: string, workspaceId: string, params: unknown) =>
    ['admin-words', userId, workspaceId, params] as const
};
