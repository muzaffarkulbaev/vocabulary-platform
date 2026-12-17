import assert from 'node:assert/strict';
import { after, before, describe, it } from 'node:test';
import { createKernel } from '../src/app.js';

describe('SDD/BDD/DDD Express microkernel', () => {
  let kernel;
  let baseUrl;
  let createdUser;

  before(async () => {
    kernel = createKernel({
      http: { host: '127.0.0.1', port: 0 },
      logging: { level: 'silent' },
    });
    const address = await kernel.start();
    baseUrl = address.url;
  });

  after(async () => {
    await kernel.stop();
  });

  it('запускает bounded contexts в порядке зависимостей', async () => {
    const response = await fetch(`${baseUrl}/system/plugins`);
    const body = await response.json();
    const names = body.data.map((plugin) => plugin.name);

    assert.equal(response.status, 200);
    assert.deepEqual(new Set(names), new Set(['users', 'audit', 'reporting', 'system']));
    assert.ok(names.indexOf('users') < names.indexOf('audit'));
    assert.ok(names.indexOf('audit') < names.indexOf('reporting'));
  });

  it('публикует каталог runtime-контрактов', async () => {
    const response = await fetch(`${baseUrl}/system/contracts`);
    const body = await response.json();
    const usersContract = body.data.find((contract) => contract.name === 'users.directory');
    const auditContract = body.data.find((contract) => contract.name === 'audit.log');

    assert.equal(response.status, 200);
    assert.equal(usersContract.version, '1.0.0');
    assert.equal(usersContract.provider, 'users');
    assert.ok(usersContract.methods.includes('createUser'));
    assert.equal(auditContract.provider, 'audit');
  });

  it('создаёт доменную сущность и доставляет versioned event в Audit', async () => {
    const response = await fetch(`${baseUrl}/api/users`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Muzaffar', email: 'Muzaffar@example.com' }),
    });
    const body = await response.json();
    createdUser = body.data;

    assert.equal(response.status, 201);
    assert.equal(createdUser.email, 'muzaffar@example.com');

    const auditResponse = await fetch(`${baseUrl}/api/audit`);
    const auditBody = await auditResponse.json();

    assert.equal(auditResponse.status, 200);
    assert.equal(auditBody.data[0].event, 'users.created.v1');
    assert.equal(auditBody.data[0].payload.id, createdUser.id);
  });

  it('строит отчёт через два публичных контракта', async () => {
    const response = await fetch(`${baseUrl}/api/reports/summary`);
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.data.usersCount, 1);
    assert.equal(body.data.recentUserEventsCount, 1);
  });

  it('защищает уникальность email как application-правило', async () => {
    const response = await fetch(`${baseUrl}/api/users`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Another User', email: 'MUZAFFAR@example.com' }),
    });
    const body = await response.json();

    assert.equal(response.status, 409);
    assert.equal(body.error.code, 'CONFLICT');
  });

  it('преобразует нарушение доменного правила в API-ошибку', async () => {
    const response = await fetch(`${baseUrl}/api/users`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'A', email: 'wrong-email' }),
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error.code, 'VALIDATION_ERROR');
    assert.ok(body.error.requestId);
  });

  it('обрабатывает некорректный JSON и сохраняет requestId', async () => {
    const response = await fetch(`${baseUrl}/api/users`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"name":',
    });
    const body = await response.json();

    assert.equal(response.status, 400);
    assert.equal(body.error.code, 'INVALID_JSON');
    assert.equal(response.headers.get('x-request-id'), body.error.requestId);
  });

  it('возвращает 404 для неизвестного маршрута', async () => {
    const response = await fetch(`${baseUrl}/unknown`);
    const body = await response.json();

    assert.equal(response.status, 404);
    assert.equal(body.error.code, 'NOT_FOUND');
  });
});
