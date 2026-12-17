const ttlPattern = /^(\d+)(s|m|h|d)$/u;

export function parseTtlSeconds(value: string): number {
  const match = ttlPattern.exec(value);
  if (!match) {
    throw new Error(`Invalid TTL "${value}". Use formats like 15m, 12h or 30d.`);
  }
  const amount = Number(match[1]);
  const unit = match[2];
  const multiplier = unit === 's' ? 1 : unit === 'm' ? 60 : unit === 'h' ? 3600 : 86400;
  return amount * multiplier;
}

export function addSeconds(date: Date, seconds: number): Date {
  return new Date(date.getTime() + seconds * 1000);
}

export function addDays(date: Date, days: number): Date {
  return addSeconds(date, days * 86400);
}

export function toIso(date: Date | string): string {
  return new Date(date).toISOString();
}

export function dayKey(date: Date, timezone: string): string {
  const formatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  });
  return formatter.format(date);
}

export function dayKeysEndingToday(days: number, timezone: string, now = new Date()): string[] {
  const todayKey = dayKey(now, timezone);
  const noonUtc = new Date(`${todayKey}T12:00:00.000Z`);
  return Array.from({ length: days }, (_, index) => {
    const offset = days - index - 1;
    return dayKey(addDays(noonUtc, -offset), timezone);
  });
}
