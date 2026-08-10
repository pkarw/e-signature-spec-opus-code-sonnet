# audit_logs — module facts (generated, do not edit)
<!-- generated from @open-mercato/core 0.6.8-canary.320.1.bf889f49e4; core 0.6.8-canary.320.1.bf889f49e4 — R1 staleness stamp -->
Source root: node_modules/@open-mercato/core/src/modules/audit_logs

## Entities

| Entity ID | Class | Table | Editable | CustomFields | Source |
|---|---|---|---|---|---|
| audit_logs:action_log | ActionLog | action_logs | yes | no | [node_modules/@open-mercato/core/src/modules/audit_logs/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/data/entities.ts) |
| audit_logs:access_log | AccessLog | access_logs | no | no | [node_modules/@open-mercato/core/src/modules/audit_logs/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/data/entities.ts) |

## Events  (0)

_none_

## ACL features  (6)

| Feature | Source |
|---|---|
| audit_logs.view_self | [node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts) |
| audit_logs.view_tenant | [node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts) |
| audit_logs.undo_self | [node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts) |
| audit_logs.undo_tenant | [node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts) |
| audit_logs.redo_self | [node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts) |
| audit_logs.redo_tenant | [node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts) |

## API routes

_none_

## Backend pages

| ID / path | Source |
|---|---|
| /backend/audit-logs | [node_modules/@open-mercato/core/src/modules/audit_logs/backend/audit-logs/page.tsx](../../../node_modules/@open-mercato/core/src/modules/audit_logs/backend/audit-logs/page.tsx) |

## Frontend pages

_none_

## DI service tokens

| Token | Source |
|---|---|
| actionLogService | [node_modules/@open-mercato/core/src/modules/audit_logs/di.ts:8](../../../node_modules/@open-mercato/core/src/modules/audit_logs/di.ts#L8) |
| accessLogService | [node_modules/@open-mercato/core/src/modules/audit_logs/di.ts:12](../../../node_modules/@open-mercato/core/src/modules/audit_logs/di.ts#L12) |

## Search entities

_none_

## Host extension points

- Entity IDs: _none_
- Table IDs: audit_logs.access.list · audit_logs.actions.list

## UMES hosts

| ID / pattern | Family | Supports | Context | Stability | Source |
|---|---|---|---|---|---|
| data-table:audit_logs.access.list | data-table | component-replacement | — | FROZEN | [node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts) |
| data-table:audit_logs.access.list:bulk-actions | data-table | bulk-action | — | FROZEN | [node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts) |
| data-table:audit_logs.access.list:columns | data-table | column-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts) |
| data-table:audit_logs.access.list:filters | data-table | filter-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts) |
| data-table:audit_logs.access.list:footer | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts) |
| data-table:audit_logs.access.list:header | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts) |
| data-table:audit_logs.access.list:row-actions | data-table | row-action | — | FROZEN | [node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts) |
| data-table:audit_logs.access.list:search-trailing | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts) |
| data-table:audit_logs.access.list:toolbar | data-table | toolbar-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts) |
| data-table:audit_logs.actions.list | data-table | component-replacement | — | FROZEN | [node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts) |
| data-table:audit_logs.actions.list:bulk-actions | data-table | bulk-action | — | FROZEN | [node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts) |
| data-table:audit_logs.actions.list:columns | data-table | column-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts) |
| data-table:audit_logs.actions.list:filters | data-table | filter-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts) |
| data-table:audit_logs.actions.list:footer | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts) |
| data-table:audit_logs.actions.list:header | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts) |
| data-table:audit_logs.actions.list:row-actions | data-table | row-action | — | FROZEN | [node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts) |
| data-table:audit_logs.actions.list:search-trailing | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts) |
| data-table:audit_logs.actions.list:toolbar | data-table | toolbar-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/extension-points.ts) |
| audit_logs:access_log | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:audit_logs:access_log |
| audit_logs:action_log | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:audit_logs:action_log |

## UMES contributions

_none_

## Active extension bindings

_none_

## Incoming installed contributions

_none_

## Contribution resolutions

_none_

## UMES diagnostics

- unbound-helper: data-table:audit_logs.access.list:empty-state
- unbound-helper: data-table:audit_logs.actions.list:empty-state

## Notifications

_none_

## CLI commands

| ID / path | Source |
|---|---|
| projections:backfill | [node_modules/@open-mercato/core/src/modules/audit_logs/cli.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/cli.ts) |

## AI tools / MCP capabilities

_none_

## AI agents

_none_

## Exact override targets

| Domain | Path / key | Supported modes | Referenced fact | Source |
|---|---|---|---|---|
| acl | `overrides.acl.features["audit_logs.redo_self"]` | disable-replace | aclFeatures:audit_logs.redo_self | [node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts) |
| acl | `overrides.acl.features["audit_logs.redo_tenant"]` | disable-replace | aclFeatures:audit_logs.redo_tenant | [node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts) |
| acl | `overrides.acl.features["audit_logs.undo_self"]` | disable-replace | aclFeatures:audit_logs.undo_self | [node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts) |
| acl | `overrides.acl.features["audit_logs.undo_tenant"]` | disable-replace | aclFeatures:audit_logs.undo_tenant | [node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts) |
| acl | `overrides.acl.features["audit_logs.view_self"]` | disable-replace | aclFeatures:audit_logs.view_self | [node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts) |
| acl | `overrides.acl.features["audit_logs.view_tenant"]` | disable-replace | aclFeatures:audit_logs.view_tenant | [node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/acl.ts) |
| cli | `overrides.cli["projections:backfill"]` | disable-replace | cliCommands:projections:backfill | [node_modules/@open-mercato/core/src/modules/audit_logs/cli.ts](../../../node_modules/@open-mercato/core/src/modules/audit_logs/cli.ts) |
| di | `overrides.di["accessLogService"]` | disable-replace | ownedContracts.di-registration:accessLogService | [node_modules/@open-mercato/core/src/modules/audit_logs/di.ts:12](../../../node_modules/@open-mercato/core/src/modules/audit_logs/di.ts#L12) |
| di | `overrides.di["actionLogService"]` | disable-replace | ownedContracts.di-registration:actionLogService | [node_modules/@open-mercato/core/src/modules/audit_logs/di.ts:8](../../../node_modules/@open-mercato/core/src/modules/audit_logs/di.ts#L8) |
| encryption | `overrides.encryption.maps["audit_logs:access_log"]` | disable-replace | ownedContracts.encryption:audit_logs:access_log | [node_modules/@open-mercato/core/src/modules/audit_logs/encryption.ts:16](../../../node_modules/@open-mercato/core/src/modules/audit_logs/encryption.ts#L16) |
| encryption | `overrides.encryption.maps["audit_logs:action_log"]` | disable-replace | ownedContracts.encryption:audit_logs:action_log | [node_modules/@open-mercato/core/src/modules/audit_logs/encryption.ts:4](../../../node_modules/@open-mercato/core/src/modules/audit_logs/encryption.ts#L4) |
| routes | `overrides.routes.pages["backend:/backend/audit-logs"]` | disable-replace | backendPages:/backend/audit-logs | [node_modules/@open-mercato/core/src/modules/audit_logs/backend/audit-logs/page.tsx](../../../node_modules/@open-mercato/core/src/modules/audit_logs/backend/audit-logs/page.tsx) |
| setup | `overrides.setup.defaultRoleFeatures` | replace | ownedContracts.setup:audit_logs:setup | [node_modules/@open-mercato/core/src/modules/audit_logs/setup.ts:3](../../../node_modules/@open-mercato/core/src/modules/audit_logs/setup.ts#L3) |

## Owned contract — module metadata

| ID | Metadata | Source |
|---|---|---|
| audit_logs | name=audit_logs; version=0.1.0 | [node_modules/@open-mercato/core/src/modules/audit_logs/index.ts:3](../../../node_modules/@open-mercato/core/src/modules/audit_logs/index.ts#L3) |

## Setup

| ID | Metadata | Source |
|---|---|---|
| audit_logs:setup | roles=admin, employee | [node_modules/@open-mercato/core/src/modules/audit_logs/setup.ts:3](../../../node_modules/@open-mercato/core/src/modules/audit_logs/setup.ts#L3) |

## Encryption

| ID | Metadata | Source |
|---|---|---|
| audit_logs:access_log | fields=context_json, fields_json, resource_id | [node_modules/@open-mercato/core/src/modules/audit_logs/encryption.ts:16](../../../node_modules/@open-mercato/core/src/modules/audit_logs/encryption.ts#L16) |
| audit_logs:action_log | fields=action_label, changes_json, command_id, command_payload, context_json, snapshot_after, snapshot_before | [node_modules/@open-mercato/core/src/modules/audit_logs/encryption.ts:4](../../../node_modules/@open-mercato/core/src/modules/audit_logs/encryption.ts#L4) |

## DI registrations (rich)

| Token | Kind | Lifetime | Injection | Provider | Source |
|---|---|---|---|---|---|
| accessLogService | class | scoped | — | AccessLogService | [node_modules/@open-mercato/core/src/modules/audit_logs/di.ts:12](../../../node_modules/@open-mercato/core/src/modules/audit_logs/di.ts#L12) |
| actionLogService | class | scoped | — | ActionLogService | [node_modules/@open-mercato/core/src/modules/audit_logs/di.ts:8](../../../node_modules/@open-mercato/core/src/modules/audit_logs/di.ts#L8) |
