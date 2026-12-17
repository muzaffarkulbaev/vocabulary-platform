import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, it } from 'node:test';

const projectRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const contextsRoot = path.join(projectRoot, 'src/contexts');
const IMPORT_PATTERN = /(?:from\s+|import\s*\()(['"])([^'"]+)\1/g;

async function listJavaScriptFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];

  for (const entry of entries) {
    const absolutePath = path.join(directory, entry.name);

    if (entry.isDirectory()) {
      files.push(...await listJavaScriptFiles(absolutePath));
    } else if (entry.isFile() && entry.name.endsWith('.js')) {
      files.push(absolutePath);
    }
  }

  return files;
}

function relativeImports(source) {
  return [...source.matchAll(IMPORT_PATTERN)]
    .map((match) => match[2])
    .filter((specifier) => specifier.startsWith('.'));
}

describe('DDD architecture boundaries', () => {
  it('запрещает прямые импорты реализации другого bounded context', async () => {
    const files = await listJavaScriptFiles(contextsRoot);

    for (const file of files) {
      const [sourceContext] = path.relative(contextsRoot, file).split(path.sep);
      const source = await readFile(file, 'utf8');

      for (const specifier of relativeImports(source)) {
        const target = path.resolve(path.dirname(file), specifier);

        if (!target.startsWith(contextsRoot + path.sep)) {
          continue;
        }

        const [targetContext] = path.relative(contextsRoot, target).split(path.sep);
        assert.equal(
          targetContext,
          sourceContext,
          `${path.relative(projectRoot, file)} напрямую импортирует bounded context ${targetContext}`,
        );
      }
    }
  });

  it('сохраняет чистоту domain и application слоёв', async () => {
    const files = await listJavaScriptFiles(contextsRoot);

    for (const file of files) {
      const relativeFile = path.relative(contextsRoot, file);
      const [contextName, layer] = relativeFile.split(path.sep);

      if (!['domain', 'application'].includes(layer)) {
        continue;
      }

      const contextRoot = path.join(contextsRoot, contextName);
      const allowedRoots = layer === 'domain'
        ? [path.join(contextRoot, 'domain')]
        : [path.join(contextRoot, 'application'), path.join(contextRoot, 'domain')];
      const source = await readFile(file, 'utf8');

      for (const specifier of relativeImports(source)) {
        const target = path.resolve(path.dirname(file), specifier);
        assert.ok(
          allowedRoots.some((root) => target.startsWith(root + path.sep) || target === root),
          `${relativeFile} нарушает направление зависимостей: ${specifier}`,
        );
      }
    }
  });
});
