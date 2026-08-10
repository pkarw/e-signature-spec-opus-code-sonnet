# notifications — module facts (generated, do not edit)
<!-- generated from @open-mercato/core 0.6.8-canary.320.1.bf889f49e4; core 0.6.8-canary.320.1.bf889f49e4 — R1 staleness stamp -->
Source root: node_modules/@open-mercato/core/src/modules/notifications

## Entities

| Entity ID | Class | Table | Editable | CustomFields | Source |
|---|---|---|---|---|---|
| notifications:notification | Notification | notifications | no | no | [node_modules/@open-mercato/core/src/modules/notifications/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/notifications/data/entities.ts) |

## Events  (0)

_none_

## ACL features  (3)

| Feature | Source |
|---|---|
| notifications.view | [node_modules/@open-mercato/core/src/modules/notifications/acl.ts](../../../node_modules/@open-mercato/core/src/modules/notifications/acl.ts) |
| notifications.create | [node_modules/@open-mercato/core/src/modules/notifications/acl.ts](../../../node_modules/@open-mercato/core/src/modules/notifications/acl.ts) |
| notifications.manage | [node_modules/@open-mercato/core/src/modules/notifications/acl.ts](../../../node_modules/@open-mercato/core/src/modules/notifications/acl.ts) |

## API routes

_none_

## Backend pages

| ID / path | Source |
|---|---|
| /backend/config/notifications | [node_modules/@open-mercato/core/src/modules/notifications/backend/config/notifications/page.tsx](../../../node_modules/@open-mercato/core/src/modules/notifications/backend/config/notifications/page.tsx) |

## Frontend pages

_none_

## DI service tokens

| Token | Source |
|---|---|
| notificationService | [node_modules/@open-mercato/core/src/modules/notifications/di.ts:7](../../../node_modules/@open-mercato/core/src/modules/notifications/di.ts#L7) |

## Search entities

_none_

## Host extension points

- Entity IDs: _none_
- Table IDs: _none_

## UMES hosts

| ID / pattern | Family | Supports | Context | Stability | Source |
|---|---|---|---|---|---|
| notifications:notification | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:notifications:notification |

## UMES contributions

_none_

## Active extension bindings

_none_

## Incoming installed contributions

_none_

## Contribution resolutions

_none_



## Notifications

_none_

## CLI commands

| ID / path | Source |
|---|---|
| cleanup-expired | [node_modules/@open-mercato/core/src/modules/notifications/cli.ts](../../../node_modules/@open-mercato/core/src/modules/notifications/cli.ts) |

## AI tools / MCP capabilities

_none_

## AI agents

_none_

## Exact override targets

| Domain | Path / key | Supported modes | Referenced fact | Source |
|---|---|---|---|---|
| acl | `overrides.acl.features["notifications.create"]` | disable-replace | aclFeatures:notifications.create | [node_modules/@open-mercato/core/src/modules/notifications/acl.ts](../../../node_modules/@open-mercato/core/src/modules/notifications/acl.ts) |
| acl | `overrides.acl.features["notifications.manage"]` | disable-replace | aclFeatures:notifications.manage | [node_modules/@open-mercato/core/src/modules/notifications/acl.ts](../../../node_modules/@open-mercato/core/src/modules/notifications/acl.ts) |
| acl | `overrides.acl.features["notifications.view"]` | disable-replace | aclFeatures:notifications.view | [node_modules/@open-mercato/core/src/modules/notifications/acl.ts](../../../node_modules/@open-mercato/core/src/modules/notifications/acl.ts) |
| cli | `overrides.cli["cleanup-expired"]` | disable-replace | cliCommands:cleanup-expired | [node_modules/@open-mercato/core/src/modules/notifications/cli.ts](../../../node_modules/@open-mercato/core/src/modules/notifications/cli.ts) |
| di | `overrides.di["notificationService"]` | disable-replace | ownedContracts.di-registration:notificationService | [node_modules/@open-mercato/core/src/modules/notifications/di.ts:7](../../../node_modules/@open-mercato/core/src/modules/notifications/di.ts#L7) |
| routes | `overrides.routes.pages["backend:/backend/config/notifications"]` | disable-replace | backendPages:/backend/config/notifications | [node_modules/@open-mercato/core/src/modules/notifications/backend/config/notifications/page.tsx](../../../node_modules/@open-mercato/core/src/modules/notifications/backend/config/notifications/page.tsx) |
| setup | `overrides.setup.defaultRoleFeatures` | replace | ownedContracts.setup:notifications:setup | [node_modules/@open-mercato/core/src/modules/notifications/setup.ts:3](../../../node_modules/@open-mercato/core/src/modules/notifications/setup.ts#L3) |
| workers | `overrides.workers["notifications:create"]` | disable-replace | ownedContracts.worker:notifications:create | [node_modules/@open-mercato/core/src/modules/notifications/workers/create-notification.worker.ts:42](../../../node_modules/@open-mercato/core/src/modules/notifications/workers/create-notification.worker.ts#L42) |

## Owned contract — module metadata

| ID | Metadata | Source |
|---|---|---|
| notifications | name=notifications; version=0.1.0 | [node_modules/@open-mercato/core/src/modules/notifications/index.ts:3](../../../node_modules/@open-mercato/core/src/modules/notifications/index.ts#L3) |

## Workers

| ID | Metadata | Source |
|---|---|---|
| notifications:create | concurrency=5; queue=notifications | [node_modules/@open-mercato/core/src/modules/notifications/workers/create-notification.worker.ts:42](../../../node_modules/@open-mercato/core/src/modules/notifications/workers/create-notification.worker.ts#L42) |

## Setup

| ID | Metadata | Source |
|---|---|---|
| notifications:setup | roles=admin, employee, superadmin | [node_modules/@open-mercato/core/src/modules/notifications/setup.ts:3](../../../node_modules/@open-mercato/core/src/modules/notifications/setup.ts#L3) |

## DI registrations (rich)

| Token | Kind | Lifetime | Injection | Provider | Source |
|---|---|---|---|---|---|
| notificationService | function | scoped | proxy | — | [node_modules/@open-mercato/core/src/modules/notifications/di.ts:7](../../../node_modules/@open-mercato/core/src/modules/notifications/di.ts#L7) |
