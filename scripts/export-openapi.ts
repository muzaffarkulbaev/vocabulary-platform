import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { openApiDocument } from '../src/presentation/openapi/document.js';

const target = resolve('packages/contracts/openapi.json');
await mkdir(dirname(target), { recursive: true });
await writeFile(target, `${JSON.stringify(openApiDocument, null, 2)}\n`, 'utf8');
console.log(`Wrote ${target}`);
