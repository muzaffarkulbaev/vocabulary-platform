export class BuildSystemSummary {
  constructor({ usersDirectory, auditLog }) {
    this.usersDirectory = usersDirectory;
    this.auditLog = auditLog;
  }

  async execute() {
    const [users, recentAuditEntries] = await Promise.all([
      this.usersDirectory.listUsers(),
      this.auditLog.listEntries({ limit: 10 }),
    ]);

    return {
      usersCount: users.length,
      recentUserEventsCount: recentAuditEntries.length,
      generatedAt: new Date().toISOString(),
    };
  }
}
