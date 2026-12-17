import 'dotenv/config';
import { createPrisma } from '../src/infrastructure/prisma.js';
import { ensureBaseRbac } from '../src/application/rbac.js';
import { normalizeTerm } from '../src/shared/normalize.js';
import type { Prisma, PrismaClient } from '../src/generated/prisma/client.js';
import { additionalEnRuWords } from './catalog/en-ru-additional.js';

const databaseUrl = process.env.DATABASE_URL;
if (!databaseUrl) {
  throw new Error('DATABASE_URL is required for db:seed');
}

const db = createPrisma(databaseUrl);

const languages = [
  {
    code: 'en',
    englishName: 'English',
    nativeName: 'English',
    script: 'Latn',
    textDirection: 'LTR' as const
  },
  {
    code: 'ru',
    englishName: 'Russian',
    nativeName: 'Русский',
    script: 'Cyrl',
    textDirection: 'LTR' as const
  },
  {
    code: 'uz',
    englishName: 'Uzbek',
    nativeName: "O'zbek",
    script: 'Latn',
    textDirection: 'LTR' as const
  },
  {
    code: 'de',
    englishName: 'German',
    nativeName: 'Deutsch',
    script: 'Latn',
    textDirection: 'LTR' as const
  },
  {
    code: 'zh-Hans',
    englishName: 'Chinese Simplified',
    nativeName: '简体中文',
    script: 'Hans',
    textDirection: 'LTR' as const
  },
  {
    code: 'zh-Hant',
    englishName: 'Chinese Traditional',
    nativeName: '繁體中文',
    script: 'Hant',
    textDirection: 'LTR' as const
  }
];

const topics = [
  'travel',
  'daily-life',
  'work',
  'education',
  'technology',
  'health',
  'sport',
  'food',
  'shopping',
  'nature'
];

const enRuWords = [
  [
    'travel',
    'reliable',
    'able to be trusted',
    'надёжный',
    'A reliable train arrives on time.',
    'Надёжный поезд приходит вовремя.'
  ],
  [
    'daily-life',
    'neighbor',
    'a person living nearby',
    'сосед',
    'My neighbor waters the plants.',
    'Мой сосед поливает растения.'
  ],
  [
    'work',
    'deadline',
    'the latest time to finish work',
    'крайний срок',
    'The deadline is Friday.',
    'Крайний срок — пятница.'
  ],
  [
    'education',
    'notebook',
    'a book for notes',
    'тетрадь',
    'She opened a notebook.',
    'Она открыла тетрадь.'
  ],
  [
    'technology',
    'password',
    'a secret access phrase',
    'пароль',
    'Use a strong password.',
    'Используйте надёжный пароль.'
  ],
  [
    'health',
    'appointment',
    'an arranged meeting with a doctor',
    'приём',
    'I have an appointment tomorrow.',
    'У меня завтра приём.'
  ],
  [
    'sport',
    'practice',
    'regular training',
    'тренировка',
    'Practice starts at six.',
    'Тренировка начинается в шесть.'
  ],
  [
    'food',
    'recipe',
    'instructions for cooking',
    'рецепт',
    'This recipe is simple.',
    'Этот рецепт простой.'
  ],
  ['shopping', 'receipt', 'proof of purchase', 'чек', 'Keep the receipt.', 'Сохраните чек.'],
  [
    'nature',
    'forest',
    'a large area with many trees',
    'лес',
    'The forest is quiet.',
    'В лесу тихо.'
  ],
  [
    'travel',
    'departure',
    'the time when a trip begins',
    'отправление',
    'Departure is at noon.',
    'Отправление в полдень.'
  ],
  [
    'technology',
    'device',
    'a tool or machine',
    'устройство',
    'This device is portable.',
    'Это устройство портативное.'
  ]
] as const;

const zhRuWords = [
  [
    'travel',
    '机场',
    'airport',
    'аэропорт',
    '机场很大。',
    'Аэропорт большой.',
    { pinyin: 'jīchǎng', scriptVariant: 'Hans' }
  ],
  [
    'daily-life',
    '朋友',
    'friend',
    'друг',
    '他是我的朋友。',
    'Он мой друг.',
    { pinyin: 'péngyou', scriptVariant: 'Hans' }
  ],
  [
    'work',
    '会议',
    'meeting',
    'встреча',
    '会议开始了。',
    'Встреча началась.',
    { pinyin: 'huìyì', scriptVariant: 'Hans' }
  ],
  [
    'education',
    '学生',
    'student',
    'студент',
    '学生在学习。',
    'Студент учится.',
    { pinyin: 'xuésheng', scriptVariant: 'Hans' }
  ],
  [
    'technology',
    '电脑',
    'computer',
    'компьютер',
    '电脑很快。',
    'Компьютер быстрый.',
    { pinyin: 'diànnǎo', scriptVariant: 'Hans' }
  ],
  [
    'health',
    '医生',
    'doctor',
    'врач',
    '医生在医院。',
    'Врач в больнице.',
    { pinyin: 'yīshēng', scriptVariant: 'Hans' }
  ],
  [
    'sport',
    '比赛',
    'competition',
    'соревнование',
    '比赛很精彩。',
    'Соревнование интересное.',
    { pinyin: 'bǐsài', scriptVariant: 'Hans' }
  ],
  [
    'food',
    '米饭',
    'cooked rice',
    'рис',
    '米饭好了。',
    'Рис готов.',
    { pinyin: 'mǐfàn', scriptVariant: 'Hans' }
  ],
  [
    'shopping',
    '价格',
    'price',
    'цена',
    '价格合理。',
    'Цена разумная.',
    { pinyin: 'jiàgé', scriptVariant: 'Hans' }
  ],
  [
    'nature',
    '河流',
    'river',
    'река',
    '河流很长。',
    'Река длинная.',
    { pinyin: 'héliú', scriptVariant: 'Hans' }
  ]
] as const;

async function main() {
  await ensureBaseRbac(db);
  for (const language of languages) {
    await db.language.upsert({
      where: { code: language.code },
      update: language,
      create: language
    });
  }
  for (const [index, code] of topics.entries()) {
    await db.topic.upsert({
      where: { code },
      update: { title: titleize(code), sortOrder: index + 1, active: true },
      create: { code, title: titleize(code), sortOrder: index + 1 }
    });
  }
  await seedWords(db, 'en', 'ru', [...enRuWords, ...additionalEnRuWords]);
  await seedWords(db, 'zh-Hans', 'ru', zhRuWords);
}

async function seedWords(
  client: PrismaClient,
  learningLanguageCode: string,
  baseLanguageCode: string,
  rows: readonly (readonly [
    string,
    string,
    string,
    string,
    string,
    string,
    Record<string, unknown>?
  ])[]
) {
  for (const [
    topicCode,
    term,
    targetDefinition,
    baseMeaning,
    exampleTarget,
    exampleBase,
    metadata
  ] of rows) {
    const topic = await client.topic.findUniqueOrThrow({ where: { code: topicCode } });
    const normalizedTerm = normalizeTerm(term);
    const existing = await client.vocabularyEntry.findFirst({
      where: { scope: 'GLOBAL', learningLanguageCode, baseLanguageCode, normalizedTerm }
    });
    const data = {
      scope: 'GLOBAL' as const,
      learningLanguageCode,
      baseLanguageCode,
      term,
      normalizedTerm,
      targetDefinition,
      baseMeaning,
      exampleTarget,
      exampleBase,
      topicId: topic.id,
      metadata: metadata as Prisma.InputJsonValue | undefined
    };
    if (existing) {
      await client.vocabularyEntry.update({
        where: { id: existing.id },
        data: { ...data, deletedAt: null }
      });
    } else {
      await client.vocabularyEntry.create({ data });
    }
  }
}

function titleize(code: string): string {
  return code
    .split('-')
    .map((part) => `${part[0]?.toUpperCase() ?? ''}${part.slice(1)}`)
    .join(' ');
}

await main();
await db.$disconnect();
