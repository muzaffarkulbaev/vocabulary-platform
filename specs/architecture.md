# Архитектурная спецификация

## Подход

Проект объединяет три практики:

1. **SDD (Spec-Driven Development)** — требования, HTTP API и межмодульные контракты описываются до кода.
2. **BDD (Behavior-Driven Development)** — ключевое поведение фиксируется исполняемыми сценариями Given/When/Then.
3. **DDD (Domain-Driven Design)** — бизнес-код разделён на bounded contexts и слои `domain`, `application`, `infrastructure`, `interfaces`.

## Направление зависимостей

```mermaid
flowchart LR
    I[Interfaces] --> A[Application]
    F[Infrastructure] --> A
    A --> D[Domain]
    P[Plugin composition root] --> I
    P --> F
    P --> A
```

`domain` не импортирует Express, ядро, базу данных или код другого bounded context. `application` оркестрирует use cases. `infrastructure` реализует порты. `interfaces` адаптирует HTTP к application API.

## Микроядро

Ядро отвечает только за:

- загрузку и сортировку плагинов;
- lifecycle `register → boot → start → stop`;
- Dependency Injection;
- реестр контрактов;
- Event Bus и Hooks;
- HTTP pipeline и graceful shutdown.

Бизнес-правила отсутствуют в `src/core`.

## Взаимодействие контекстов

```mermaid
flowchart TD
    U[Users] -->|users.* events| E[Event Bus]
    E --> A[Audit]
    U -->|users.directory@1| C[Contract Registry]
    A -->|audit.log@1| C
    C --> R[Reporting]
```

Допустимы только два способа межконтекстного взаимодействия:

- синхронное — через версионируемый контракт;
- асинхронное — через versioned domain event.

Прямой импорт application/domain/infrastructure другого контекста запрещён.

## Правила контрактов

- Точное определение содержит `name`, SemVer `version` и список методов.
- Провайдер объявляет контракт в `manifest.contracts.provides` и регистрирует реализацию на этапе `register`.
- Потребитель объявляет контракт в `manifest.contracts.requires`.
- Реестр проверяет полноту методов, единственного провайдера и совместимость версий.
- `^1.0.0` принимает версии `1.x.x`, но не `2.x.x`.
- Контрактные JSON-файлы в `specs/contracts` считаются SDD-спецификациями; тест проверяет их соответствие runtime-определениям.

## Bounded contexts

| Контекст | Ответственность | Предоставляет | Использует |
|---|---|---|---|
| `users` | Жизненный цикл пользователя | `users.directory@1.0.0` | — |
| `audit` | Журнал versioned domain events | `audit.log@1.0.0` | Event Bus |
| `reporting` | Агрегированный отчёт | — | `users.directory@^1.0.0`, `audit.log@^1.0.0` |
| `system` | Health и диагностика | — | Runtime API ядра |
