import assert from 'node:assert/strict';
import { Given, Then, When } from '@cucumber/cucumber';

Given('микроядерное приложение запущено', function () {
  assert.ok(this.baseUrl);
});

When('я запрашиваю каталог контрактов', async function () {
  this.response = await fetch(`${this.baseUrl}/system/contracts`);
  this.body = await this.response.json();
});

Then(
  'контракт {string} версии {string} предоставлен модулем {string}',
  function (name, version, provider) {
    const contract = this.body.data.find((item) => item.name === name);
    assert.ok(contract, `Контракт ${name} не найден`);
    assert.equal(contract.version, version);
    assert.equal(contract.provider, provider);
  },
);

When(
  'я создаю пользователя с именем {string} и email {string}',
  async function (name, email) {
    this.response = await fetch(`${this.baseUrl}/api/users`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ name, email }),
    });
    this.body = await this.response.json();
  },
);

Then('HTTP-статус равен {int}', function (statusCode) {
  assert.equal(this.response.status, statusCode);
});

Then('в ответе email равен {string}', function (email) {
  assert.equal(this.body.data.email, email);
});

Then('аудит содержит событие {string}', async function (eventName) {
  const response = await fetch(`${this.baseUrl}/api/audit`);
  const body = await response.json();
  assert.ok(body.data.some((entry) => entry.event === eventName));
});

When('я запрашиваю сводный отчёт', async function () {
  this.response = await fetch(`${this.baseUrl}/api/reports/summary`);
  this.body = await this.response.json();
});

Then(
  'отчёт содержит {int} пользователя и {int} пользовательское событие',
  function (usersCount, eventsCount) {
    assert.equal(this.body.data.usersCount, usersCount);
    assert.equal(this.body.data.recentUserEventsCount, eventsCount);
  },
);

Then('код ошибки равен {string}', function (errorCode) {
  assert.equal(this.body.error.code, errorCode);
});
