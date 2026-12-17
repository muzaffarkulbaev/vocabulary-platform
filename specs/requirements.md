# Требования (SDD)

Этот файл фиксирует поведение до реализации. Идентификаторы используются в BDD-сценариях, тестах и ADR.

## Ядро

| ID | Требование | Проверка |
|---|---|---|
| KRN-001 | Ядро автоматически обнаруживает bounded contexts в `src/contexts`. | Integration test |
| KRN-002 | Контексты запускаются в порядке зависимостей и останавливаются в обратном порядке. | Unit/integration test |
| KRN-003 | Циклическая или отсутствующая зависимость останавливает запуск. | Unit test |
| KRN-004 | Каждый HTTP-запрос получает уникальный `requestId` и DI scope. | Integration test |
| KRN-005 | Ошибки API возвращаются в едином формате. | Integration/BDD test |

## Контракты

| ID | Требование | Проверка |
|---|---|---|
| CTR-001 | Плагин обязан объявить предоставляемые и используемые контракты в manifest. | ContractRegistry test |
| CTR-002 | Реализация обязана содержать все методы спецификации контракта. | ContractRegistry test |
| CTR-003 | Контракты имеют SemVer-версию; потребитель задаёт точную или совместимую `^`-версию. | ContractRegistry test |
| CTR-004 | Ядро не запускается при отсутствии или несовместимости обязательного контракта. | ContractRegistry test |
| CTR-005 | Один контракт имеет только одного активного провайдера. | ContractRegistry test |

## Bounded context Users

| ID | Требование | Проверка |
|---|---|---|
| USR-001 | Пользователь создаётся с валидными именем и email. | Domain/BDD test |
| USR-002 | Email уникален без учёта регистра. | Integration test |
| USR-003 | Создание, изменение и удаление порождают versioned domain events. | Integration/BDD test |
| USR-004 | Users предоставляет контракт `users.directory@1.0.0`. | Specification/contract test |

## Audit и Reporting

| ID | Требование | Проверка |
|---|---|---|
| AUD-001 | Audit подписывается на `users.*` без прямой зависимости от реализации Users. | BDD test |
| AUD-002 | Audit предоставляет контракт `audit.log@1.0.0`. | Specification/contract test |
| RPT-001 | Reporting использует только контракты `users.directory` и `audit.log`. | Manifest/BDD test |
| RPT-002 | Отчёт содержит количество пользователей и недавних пользовательских событий. | BDD test |

## Definition of Done

Изменение считается завершённым, когда обновлены требования и контракты, добавлен или изменён BDD-сценарий, реализация соблюдает DDD-границы, а unit, integration, contract и BDD-тесты проходят.
