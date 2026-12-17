import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { describe, it } from 'node:test';
import { AUDIT_LOG_CONTRACT } from '../src/contracts/auditLog.contract.js';
import { USERS_DIRECTORY_CONTRACT } from '../src/contracts/usersDirectory.contract.js';

async function readJson(relativePath) {
  const content = await readFile(new URL(relativePath, import.meta.url), 'utf8');
  return JSON.parse(content);
}

function assertContractMatchesSpec(runtimeContract, specification) {
  assert.equal(runtimeContract.name, specification.name);
  assert.equal(runtimeContract.version, specification.version);
  assert.deepEqual(runtimeContract.methods, specification.methods.map((method) => method.name));
}

describe('SDD contract specifications', () => {
  it('runtime users.directory соответствует JSON-спецификации', async () => {
    const specification = await readJson('../specs/contracts/users-directory.contract.json');
    assertContractMatchesSpec(USERS_DIRECTORY_CONTRACT, specification);
  });

  it('runtime audit.log соответствует JSON-спецификации', async () => {
    const specification = await readJson('../specs/contracts/audit-log.contract.json');
    assertContractMatchesSpec(AUDIT_LOG_CONTRACT, specification);
  });
});
