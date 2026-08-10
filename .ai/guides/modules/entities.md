# entities — module facts (generated, do not edit)
<!-- generated from @open-mercato/core 0.6.8-canary.320.1.bf889f49e4; core 0.6.8-canary.320.1.bf889f49e4 — R1 staleness stamp -->
Source root: node_modules/@open-mercato/core/src/modules/entities

## Entities

| Entity ID | Class | Table | Editable | CustomFields | Source |
|---|---|---|---|---|---|
| entities:custom_field_def | CustomFieldDef | custom_field_defs | yes | no | [node_modules/@open-mercato/core/src/modules/entities/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/entities/data/entities.ts) |
| entities:custom_field_entity_config | CustomFieldEntityConfig | custom_field_entity_configs | yes | no | [node_modules/@open-mercato/core/src/modules/entities/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/entities/data/entities.ts) |
| entities:custom_entity | CustomEntity | custom_entities | yes | no | [node_modules/@open-mercato/core/src/modules/entities/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/entities/data/entities.ts) |
| entities:custom_entity_storage | CustomEntityStorage | custom_entities_storage | yes | no | [node_modules/@open-mercato/core/src/modules/entities/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/entities/data/entities.ts) |
| entities:custom_field_value | CustomFieldValue | custom_field_values | no | no | [node_modules/@open-mercato/core/src/modules/entities/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/entities/data/entities.ts) |
| entities:encryption_map | EncryptionMap | encryption_maps | yes | no | [node_modules/@open-mercato/core/src/modules/entities/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/entities/data/entities.ts) |

## Events  (0)

_none_

## ACL features  (4)

| Feature | Source |
|---|---|
| entities.definitions.view | [node_modules/@open-mercato/core/src/modules/entities/acl.ts](../../../node_modules/@open-mercato/core/src/modules/entities/acl.ts) |
| entities.definitions.manage | [node_modules/@open-mercato/core/src/modules/entities/acl.ts](../../../node_modules/@open-mercato/core/src/modules/entities/acl.ts) |
| entities.records.view | [node_modules/@open-mercato/core/src/modules/entities/acl.ts](../../../node_modules/@open-mercato/core/src/modules/entities/acl.ts) |
| entities.records.manage | [node_modules/@open-mercato/core/src/modules/entities/acl.ts](../../../node_modules/@open-mercato/core/src/modules/entities/acl.ts) |

## API routes

_none_

## Backend pages

| ID / path | Source |
|---|---|
| /backend/config/encryption | [node_modules/@open-mercato/core/src/modules/entities/backend/config/encryption/page.tsx](../../../node_modules/@open-mercato/core/src/modules/entities/backend/config/encryption/page.tsx) |
| /backend/config/settings | [node_modules/@open-mercato/core/src/modules/entities/backend/config/settings/page.tsx](../../../node_modules/@open-mercato/core/src/modules/entities/backend/config/settings/page.tsx) |
| /backend/entities/system | [node_modules/@open-mercato/core/src/modules/entities/backend/entities/system/page.tsx](../../../node_modules/@open-mercato/core/src/modules/entities/backend/entities/system/page.tsx) |
| /backend/entities/user | [node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/page.tsx](../../../node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/page.tsx) |
| /backend/entities/user/[entityId] | [node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/[entityId]/page.tsx](../../../node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/[entityId]/page.tsx) |
| /backend/entities/user/[entityId]/records | [node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/[entityId]/records/page.tsx](../../../node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/[entityId]/records/page.tsx) |
| /backend/entities/user/[entityId]/records/[recordId] | [node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/[entityId]/records/[recordId]/page.tsx](../../../node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/[entityId]/records/[recordId]/page.tsx) |
| /backend/entities/user/[entityId]/records/create | [node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/[entityId]/records/create/page.tsx](../../../node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/[entityId]/records/create/page.tsx) |
| /backend/entities/user/create | [node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/create/page.tsx](../../../node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/create/page.tsx) |

## Frontend pages

_none_

## DI service tokens

_none_

## Search entities

_none_

## Host extension points

- Entity IDs: entities:custom_entity
- Table IDs: entities.system.list · entities.user.list

## UMES hosts

| ID / pattern | Family | Supports | Context | Stability | Source |
|---|---|---|---|---|---|
| data-table:entities.system.list | data-table | component-replacement | — | FROZEN | [node_modules/@open-mercato/core/src/modules/entities/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/entities/extension-points.ts) |
| data-table:entities.system.list:bulk-actions | data-table | bulk-action | — | FROZEN | [node_modules/@open-mercato/core/src/modules/entities/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/entities/extension-points.ts) |
| data-table:entities.system.list:columns | data-table | column-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/entities/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/entities/extension-points.ts) |
| data-table:entities.system.list:filters | data-table | filter-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/entities/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/entities/extension-points.ts) |
| data-table:entities.system.list:footer | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/entities/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/entities/extension-points.ts) |
| data-table:entities.system.list:header | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/entities/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/entities/extension-points.ts) |
| data-table:entities.system.list:row-actions | data-table | row-action | — | FROZEN | [node_modules/@open-mercato/core/src/modules/entities/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/entities/extension-points.ts) |
| data-table:entities.system.list:search-trailing | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/entities/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/entities/extension-points.ts) |
| data-table:entities.system.list:toolbar | data-table | toolbar-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/entities/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/entities/extension-points.ts) |
| data-table:entities.user.list | data-table | component-replacement | — | FROZEN | [node_modules/@open-mercato/core/src/modules/entities/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/entities/extension-points.ts) |
| data-table:entities.user.list:bulk-actions | data-table | bulk-action | — | FROZEN | [node_modules/@open-mercato/core/src/modules/entities/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/entities/extension-points.ts) |
| data-table:entities.user.list:columns | data-table | column-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/entities/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/entities/extension-points.ts) |
| data-table:entities.user.list:filters | data-table | filter-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/entities/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/entities/extension-points.ts) |
| data-table:entities.user.list:footer | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/entities/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/entities/extension-points.ts) |
| data-table:entities.user.list:header | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/entities/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/entities/extension-points.ts) |
| data-table:entities.user.list:row-actions | data-table | row-action | — | FROZEN | [node_modules/@open-mercato/core/src/modules/entities/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/entities/extension-points.ts) |
| data-table:entities.user.list:search-trailing | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/entities/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/entities/extension-points.ts) |
| data-table:entities.user.list:toolbar | data-table | toolbar-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/entities/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/entities/extension-points.ts) |
| data-table:entities.user.records.{entityId} | entity | render-widget, headless-widget, column-widget, row-action, bulk-action, filter-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/entities/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/entities/extension-points.ts) |
| entities:custom_entity | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:entities:custom_entity |
| entities:custom_entity_storage | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:entities:custom_entity_storage |
| entities:custom_field_def | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:entities:custom_field_def |
| entities:custom_field_entity_config | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:entities:custom_field_entity_config |
| entities:custom_field_value | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:entities:custom_field_value |
| entities:encryption_map | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:entities:encryption_map |
| entities.encryption_map | entity | response-enricher, query-enricher, mutation-guard | tenant-and-organization | STABLE | [node_modules/@open-mercato/core/src/modules/entities/api/encryption.ts](../../../node_modules/@open-mercato/core/src/modules/entities/api/encryption.ts) |

## UMES contributions

_none_

## Active extension bindings

| Activation | Kind | Host | Contribution kinds | Phases | Bridge | Source |
|---|---|---|---|---|---|---|
| entity:entities.encryption_map:mutation-guard | mutation-guard | entity:entities.encryption_map @entities | mutation-guard | — | — | [node_modules/@open-mercato/core/src/modules/entities/api/encryption.ts:109](../../../node_modules/@open-mercato/core/src/modules/entities/api/encryption.ts#L109) |

## Incoming installed contributions

_none_

## Contribution resolutions

_none_

## UMES diagnostics

- unbound-helper: data-table:entities.system.list:empty-state
- unbound-helper: data-table:entities.user.list:empty-state

## Notifications

_none_

## CLI commands

| ID / path | Source |
|---|---|
| install | [node_modules/@open-mercato/core/src/modules/entities/cli.ts](../../../node_modules/@open-mercato/core/src/modules/entities/cli.ts) |
| reinstall | [node_modules/@open-mercato/core/src/modules/entities/cli.ts](../../../node_modules/@open-mercato/core/src/modules/entities/cli.ts) |
| add-field | [node_modules/@open-mercato/core/src/modules/entities/cli.ts](../../../node_modules/@open-mercato/core/src/modules/entities/cli.ts) |
| seed-encryption | [node_modules/@open-mercato/core/src/modules/entities/cli.ts](../../../node_modules/@open-mercato/core/src/modules/entities/cli.ts) |
| rotate-encryption-key | [node_modules/@open-mercato/core/src/modules/entities/cli.ts](../../../node_modules/@open-mercato/core/src/modules/entities/cli.ts) |
| decrypt-database | [node_modules/@open-mercato/core/src/modules/entities/cli.ts](../../../node_modules/@open-mercato/core/src/modules/entities/cli.ts) |
| backfill-system-encryption | [node_modules/@open-mercato/core/src/modules/entities/cli.ts](../../../node_modules/@open-mercato/core/src/modules/entities/cli.ts) |

## AI tools / MCP capabilities

_none_

## AI agents

_none_

## Exact override targets

| Domain | Path / key | Supported modes | Referenced fact | Source |
|---|---|---|---|---|
| acl | `overrides.acl.features["entities.definitions.manage"]` | disable-replace | aclFeatures:entities.definitions.manage | [node_modules/@open-mercato/core/src/modules/entities/acl.ts](../../../node_modules/@open-mercato/core/src/modules/entities/acl.ts) |
| acl | `overrides.acl.features["entities.definitions.view"]` | disable-replace | aclFeatures:entities.definitions.view | [node_modules/@open-mercato/core/src/modules/entities/acl.ts](../../../node_modules/@open-mercato/core/src/modules/entities/acl.ts) |
| acl | `overrides.acl.features["entities.records.manage"]` | disable-replace | aclFeatures:entities.records.manage | [node_modules/@open-mercato/core/src/modules/entities/acl.ts](../../../node_modules/@open-mercato/core/src/modules/entities/acl.ts) |
| acl | `overrides.acl.features["entities.records.view"]` | disable-replace | aclFeatures:entities.records.view | [node_modules/@open-mercato/core/src/modules/entities/acl.ts](../../../node_modules/@open-mercato/core/src/modules/entities/acl.ts) |
| cli | `overrides.cli["add-field"]` | disable-replace | cliCommands:add-field | [node_modules/@open-mercato/core/src/modules/entities/cli.ts](../../../node_modules/@open-mercato/core/src/modules/entities/cli.ts) |
| cli | `overrides.cli["backfill-system-encryption"]` | disable-replace | cliCommands:backfill-system-encryption | [node_modules/@open-mercato/core/src/modules/entities/cli.ts](../../../node_modules/@open-mercato/core/src/modules/entities/cli.ts) |
| cli | `overrides.cli["decrypt-database"]` | disable-replace | cliCommands:decrypt-database | [node_modules/@open-mercato/core/src/modules/entities/cli.ts](../../../node_modules/@open-mercato/core/src/modules/entities/cli.ts) |
| cli | `overrides.cli["install"]` | disable-replace | cliCommands:install | [node_modules/@open-mercato/core/src/modules/entities/cli.ts](../../../node_modules/@open-mercato/core/src/modules/entities/cli.ts) |
| cli | `overrides.cli["reinstall"]` | disable-replace | cliCommands:reinstall | [node_modules/@open-mercato/core/src/modules/entities/cli.ts](../../../node_modules/@open-mercato/core/src/modules/entities/cli.ts) |
| cli | `overrides.cli["rotate-encryption-key"]` | disable-replace | cliCommands:rotate-encryption-key | [node_modules/@open-mercato/core/src/modules/entities/cli.ts](../../../node_modules/@open-mercato/core/src/modules/entities/cli.ts) |
| cli | `overrides.cli["seed-encryption"]` | disable-replace | cliCommands:seed-encryption | [node_modules/@open-mercato/core/src/modules/entities/cli.ts](../../../node_modules/@open-mercato/core/src/modules/entities/cli.ts) |
| routes | `overrides.routes.pages["backend:/backend/config/encryption"]` | disable-replace | backendPages:/backend/config/encryption | [node_modules/@open-mercato/core/src/modules/entities/backend/config/encryption/page.tsx](../../../node_modules/@open-mercato/core/src/modules/entities/backend/config/encryption/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/config/settings"]` | disable-replace | backendPages:/backend/config/settings | [node_modules/@open-mercato/core/src/modules/entities/backend/config/settings/page.tsx](../../../node_modules/@open-mercato/core/src/modules/entities/backend/config/settings/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/entities/system"]` | disable-replace | backendPages:/backend/entities/system | [node_modules/@open-mercato/core/src/modules/entities/backend/entities/system/page.tsx](../../../node_modules/@open-mercato/core/src/modules/entities/backend/entities/system/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/entities/user"]` | disable-replace | backendPages:/backend/entities/user | [node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/page.tsx](../../../node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/entities/user/[entityId]"]` | disable-replace | backendPages:/backend/entities/user/[entityId] | [node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/[entityId]/page.tsx](../../../node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/[entityId]/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/entities/user/[entityId]/records"]` | disable-replace | backendPages:/backend/entities/user/[entityId]/records | [node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/[entityId]/records/page.tsx](../../../node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/[entityId]/records/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/entities/user/[entityId]/records/[recordId]"]` | disable-replace | backendPages:/backend/entities/user/[entityId]/records/[recordId] | [node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/[entityId]/records/[recordId]/page.tsx](../../../node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/[entityId]/records/[recordId]/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/entities/user/[entityId]/records/create"]` | disable-replace | backendPages:/backend/entities/user/[entityId]/records/create | [node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/[entityId]/records/create/page.tsx](../../../node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/[entityId]/records/create/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/entities/user/create"]` | disable-replace | backendPages:/backend/entities/user/create | [node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/create/page.tsx](../../../node_modules/@open-mercato/core/src/modules/entities/backend/entities/user/create/page.tsx) |
| setup | `overrides.setup.defaultRoleFeatures` | replace | ownedContracts.setup:entities:setup | [node_modules/@open-mercato/core/src/modules/entities/setup.ts:3](../../../node_modules/@open-mercato/core/src/modules/entities/setup.ts#L3) |

## Owned contract — module metadata

| ID | Metadata | Source |
|---|---|---|
| entities | name=entities; requires=query_index; version=0.1.0 | [node_modules/@open-mercato/core/src/modules/entities/index.ts:3](../../../node_modules/@open-mercato/core/src/modules/entities/index.ts#L3) |

## Setup

| ID | Metadata | Source |
|---|---|---|
| entities:setup | roles=admin | [node_modules/@open-mercato/core/src/modules/entities/setup.ts:3](../../../node_modules/@open-mercato/core/src/modules/entities/setup.ts#L3) |
