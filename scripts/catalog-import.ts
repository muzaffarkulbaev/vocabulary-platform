import 'dotenv/config';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { z } from 'zod';
import { createPrisma } from '../src/infrastructure/prisma.js';
import { normalizeTerm, normalizeText } from '../src/shared/normalize.js';

const rowSchema = z.object({
  learningLanguageCode: z.string().min(2).max(20),
  baseLanguageCode: z.string().min(2).max(20),
  topicCode: z.string().min(1).max(80),
  term: z.string().min(1).max(240),
  baseMeaning: z.string().min(1).max(1000),
  targetDefinition: z.string().min(1).max(1000).optional(),
  exampleTarget: z.string().min(1).max(1000).optional(),
  exampleBase: z.string().min(1).max(1000).optional(),
  partOfSpeech: z.string().min(1).max(80).optional(),
  pronunciation: z.string().min(1).max(160).optional(),
  notes: z.string().min(1).max(2000).optional(),
  metadata: z.unknown().optional()
});

const args = parseArgs(process.argv.slice(2));
if (!args.file) {
  throw new Error('Usage: npm run catalog:import -- --file <path> [--dry-run]');
}
if (!process.env.DATABASE_URL && !args.dryRun) {
  throw new Error('DATABASE_URL is required unless --dry-run is used');
}

const raw = await readFile(args.file, 'utf8');
const parsedRows = extname(args.file).toLowerCase() === '.json' ? parseJson(raw) : parseCsv(raw);
const errors: Array<{ row: number; message: string }> = [];
const validRows = parsedRows.flatMap((row, index) => {
  const parsed = rowSchema.safeParse(row);
  if (!parsed.success) {
    errors.push({
      row: index + 1,
      message: parsed.error.issues.map((issue) => issue.message).join('; ')
    });
    return [];
  }
  return [parsed.data];
});

if (errors.length > 0) {
  console.error(JSON.stringify({ ok: false, errors }, null, 2));
  process.exitCode = 1;
} else if (args.dryRun) {
  console.log(JSON.stringify({ ok: true, dryRun: true, validRows: validRows.length }, null, 2));
} else {
  const db = createPrisma(process.env.DATABASE_URL as string);
  let upserted = 0;
  await db.$transaction(async (tx) => {
    for (const row of validRows) {
      const topic = await tx.topic.findUnique({ where: { code: row.topicCode } });
      if (!topic) {
        throw new Error(`Unknown topic "${row.topicCode}"`);
      }
      const normalizedTerm = normalizeTerm(row.term);
      const data = {
        scope: 'GLOBAL' as const,
        learningLanguageCode: row.learningLanguageCode,
        baseLanguageCode: row.baseLanguageCode,
        topicId: topic.id,
        term: normalizeText(row.term),
        normalizedTerm,
        baseMeaning: normalizeText(row.baseMeaning),
        targetDefinition: row.targetDefinition ? normalizeText(row.targetDefinition) : null,
        exampleTarget: row.exampleTarget ? normalizeText(row.exampleTarget) : null,
        exampleBase: row.exampleBase ? normalizeText(row.exampleBase) : null,
        partOfSpeech: row.partOfSpeech ? normalizeText(row.partOfSpeech) : null,
        pronunciation: row.pronunciation ? normalizeText(row.pronunciation) : null,
        notes: row.notes ? normalizeText(row.notes) : null,
        metadata: row.metadata as never,
        deletedAt: null
      };
      const existing = await tx.vocabularyEntry.findFirst({
        where: {
          scope: 'GLOBAL',
          learningLanguageCode: row.learningLanguageCode,
          baseLanguageCode: row.baseLanguageCode,
          normalizedTerm
        }
      });
      if (existing) {
        await tx.vocabularyEntry.update({ where: { id: existing.id }, data });
      } else {
        await tx.vocabularyEntry.create({ data });
      }
      upserted += 1;
    }
  });
  await db.$disconnect();
  console.log(JSON.stringify({ ok: true, dryRun: false, upserted }, null, 2));
}

function parseArgs(argv: string[]) {
  const result: { file?: string; dryRun: boolean } = { dryRun: false };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--file') {
      result.file = argv[index + 1];
      index += 1;
    } else if (arg === '--dry-run') {
      result.dryRun = true;
    }
  }
  return result;
}

function parseJson(raw: string): Array<Record<string, unknown>> {
  const value = JSON.parse(raw) as unknown;
  if (!Array.isArray(value)) {
    throw new Error('JSON catalog import must be an array');
  }
  return value as Array<Record<string, unknown>>;
}

function parseCsv(raw: string): Array<Record<string, unknown>> {
  const lines = raw.split(/\r?\n/u).filter((line) => line.trim().length > 0);
  const headers = splitCsvLine(lines[0] ?? '');
  return lines.slice(1).map((line) => {
    const values = splitCsvLine(line);
    return Object.fromEntries(
      headers.map((header, index) => {
        const value = values[index] ?? '';
        if (header === 'metadata' && value) {
          return [header, JSON.parse(value) as unknown];
        }
        return [header, value || undefined];
      })
    );
  });
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const next = line[index + 1];
    if (char === '"' && next === '"') {
      current += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === ',' && !quoted) {
      result.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  result.push(current);
  return result.map((value) => value.trim());
}
