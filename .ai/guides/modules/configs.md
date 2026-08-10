# configs — module facts (generated, do not edit)
<!-- generated from @open-mercato/core 0.6.8-canary.320.1.bf889f49e4; core 0.6.8-canary.320.1.bf889f49e4 — R1 staleness stamp -->
Source root: node_modules/@open-mercato/core/src/modules/configs

## Entities

| Entity ID | Class | Table | Editable | CustomFields | Source |
|---|---|---|---|---|---|
| configs:module_config | ModuleConfig | module_configs | yes | no | [node_modules/@open-mercato/core/src/modules/configs/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/configs/data/entities.ts) |
| configs:upgrade_action_run | UpgradeActionRun | upgrade_action_runs | no | no | [node_modules/@open-mercato/core/src/modules/configs/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/configs/data/entities.ts) |

## Events  (0)

_none_

## ACL features  (4)

| Feature | Source |
|---|---|
| configs.system_status.view | [node_modules/@open-mercato/core/src/modules/configs/acl.ts](../../../node_modules/@open-mercato/core/src/modules/configs/acl.ts) |
| configs.cache.view | [node_modules/@open-mercato/core/src/modules/configs/acl.ts](../../../node_modules/@open-mercato/core/src/modules/configs/acl.ts) |
| configs.cache.manage | [node_modules/@open-mercato/core/src/modules/configs/acl.ts](../../../node_modules/@open-mercato/core/src/modules/configs/acl.ts) |
| configs.manage | [node_modules/@open-mercato/core/src/modules/configs/acl.ts](../../../node_modules/@open-mercato/core/src/modules/configs/acl.ts) |

## API routes

_none_

## Backend pages

| ID / path | Source |
|---|---|
| /backend/config/cache | [node_modules/@open-mercato/core/src/modules/configs/backend/config/cache/page.tsx](../../../node_modules/@open-mercato/core/src/modules/configs/backend/config/cache/page.tsx) |
| /backend/config/module-telemetry | [node_modules/@open-mercato/core/src/modules/configs/backend/config/module-telemetry/page.tsx](../../../node_modules/@open-mercato/core/src/modules/configs/backend/config/module-telemetry/page.tsx) |
| /backend/config/system-status | [node_modules/@open-mercato/core/src/modules/configs/backend/config/system-status/page.tsx](../../../node_modules/@open-mercato/core/src/modules/configs/backend/config/system-status/page.tsx) |

## Frontend pages

_none_

## DI service tokens

_none_

## Search entities

_none_

## Host extension points

- Entity IDs: _none_
- Table IDs: _none_

## UMES hosts

| ID / pattern | Family | Supports | Context | Stability | Source |
|---|---|---|---|---|---|
| configs.system_status:details | detail | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/configs/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/configs/extension-points.ts) |
| configs:module_config | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:configs:module_config |
| configs:upgrade_action_run | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:configs:upgrade_action_run |

## UMES contributions

_none_

## Active extension bindings

| Activation | Kind | Host | Contribution kinds | Phases | Bridge | Source |
|---|---|---|---|---|---|---|
| entity:configs.cache:mutation-guard | mutation-guard | entity:configs.cache @configs | mutation-guard | — | — | [node_modules/@open-mercato/core/src/modules/configs/api/cache/route.ts:124](../../../node_modules/@open-mercato/core/src/modules/configs/api/cache/route.ts#L124) |
| widget-spot:configs.system_status:details:widget-injection-consumer | widget-injection-consumer | widget-spot:configs.system_status:details @configs | widget, data-table, crud-form | — | hosts:systemStatusDetails | [node_modules/@open-mercato/core/src/modules/configs/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/configs/extension-points.ts) |

## Incoming installed contributions

| Contributor | Kind | Target | Resolution | Activation | Contribution · Source |
|---|---|---|---|---|---|
| system_status_overlays | widget | widget-spot:configs.system_status:details @configs | bound | widget-spot:configs.system_status:details:widget-injection-consumer | system_status_overlays.injection.enterprise-version@configs.system_status:details · [node_modules/@open-mercato/enterprise/src/modules/system_status_overlays/widgets/injection-table.ts](../../../node_modules/@open-mercato/enterprise/src/modules/system_status_overlays/widgets/injection-table.ts) |

## Contribution resolutions

_none_



## Notifications

_none_

## CLI commands

| ID / path | Source |
|---|---|
| restore-defaults | [node_modules/@open-mercato/core/src/modules/configs/cli.ts](../../../node_modules/@open-mercato/core/src/modules/configs/cli.ts) |
| cache | [node_modules/@open-mercato/core/src/modules/configs/cli.ts](../../../node_modules/@open-mercato/core/src/modules/configs/cli.ts) |
| help | [node_modules/@open-mercato/core/src/modules/configs/cli.ts](../../../node_modules/@open-mercato/core/src/modules/configs/cli.ts) |

## AI tools / MCP capabilities

_none_

## AI agents

_none_

## Exact override targets

| Domain | Path / key | Supported modes | Referenced fact | Source |
|---|---|---|---|---|
| acl | `overrides.acl.features["configs.cache.manage"]` | disable-replace | aclFeatures:configs.cache.manage | [node_modules/@open-mercato/core/src/modules/configs/acl.ts](../../../node_modules/@open-mercato/core/src/modules/configs/acl.ts) |
| acl | `overrides.acl.features["configs.cache.view"]` | disable-replace | aclFeatures:configs.cache.view | [node_modules/@open-mercato/core/src/modules/configs/acl.ts](../../../node_modules/@open-mercato/core/src/modules/configs/acl.ts) |
| acl | `overrides.acl.features["configs.manage"]` | disable-replace | aclFeatures:configs.manage | [node_modules/@open-mercato/core/src/modules/configs/acl.ts](../../../node_modules/@open-mercato/core/src/modules/configs/acl.ts) |
| acl | `overrides.acl.features["configs.system_status.view"]` | disable-replace | aclFeatures:configs.system_status.view | [node_modules/@open-mercato/core/src/modules/configs/acl.ts](../../../node_modules/@open-mercato/core/src/modules/configs/acl.ts) |
| cli | `overrides.cli["cache"]` | disable-replace | cliCommands:cache | [node_modules/@open-mercato/core/src/modules/configs/cli.ts](../../../node_modules/@open-mercato/core/src/modules/configs/cli.ts) |
| cli | `overrides.cli["help"]` | disable-replace | cliCommands:help | [node_modules/@open-mercato/core/src/modules/configs/cli.ts](../../../node_modules/@open-mercato/core/src/modules/configs/cli.ts) |
| cli | `overrides.cli["restore-defaults"]` | disable-replace | cliCommands:restore-defaults | [node_modules/@open-mercato/core/src/modules/configs/cli.ts](../../../node_modules/@open-mercato/core/src/modules/configs/cli.ts) |
| di | `overrides.di["moduleConfigService"]` | disable-replace | ownedContracts.di-registration:moduleConfigService | [node_modules/@open-mercato/core/src/modules/configs/di.ts:8](../../../node_modules/@open-mercato/core/src/modules/configs/di.ts#L8) |
| routes | `overrides.routes.pages["backend:/backend/config/cache"]` | disable-replace | backendPages:/backend/config/cache | [node_modules/@open-mercato/core/src/modules/configs/backend/config/cache/page.tsx](../../../node_modules/@open-mercato/core/src/modules/configs/backend/config/cache/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/config/module-telemetry"]` | disable-replace | backendPages:/backend/config/module-telemetry | [node_modules/@open-mercato/core/src/modules/configs/backend/config/module-telemetry/page.tsx](../../../node_modules/@open-mercato/core/src/modules/configs/backend/config/module-telemetry/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/config/system-status"]` | disable-replace | backendPages:/backend/config/system-status | [node_modules/@open-mercato/core/src/modules/configs/backend/config/system-status/page.tsx](../../../node_modules/@open-mercato/core/src/modules/configs/backend/config/system-status/page.tsx) |
| setup | `overrides.setup.defaultRoleFeatures` | replace | ownedContracts.setup:configs:setup | [node_modules/@open-mercato/core/src/modules/configs/setup.ts:3](../../../node_modules/@open-mercato/core/src/modules/configs/setup.ts#L3) |

## Owned contract — module metadata

| ID | Metadata | Source |
|---|---|---|
| configs | name=configs; version=0.1.0 | [node_modules/@open-mercato/core/src/modules/configs/index.ts:3](../../../node_modules/@open-mercato/core/src/modules/configs/index.ts#L3) |

## Setup

| ID | Metadata | Source |
|---|---|---|
| configs:setup | roles=admin | [node_modules/@open-mercato/core/src/modules/configs/setup.ts:3](../../../node_modules/@open-mercato/core/src/modules/configs/setup.ts#L3) |

## DI registrations (rich)

| Token | Kind | Lifetime | Injection | Provider | Source |
|---|---|---|---|---|---|
| moduleConfigService | value | — | — | — | [node_modules/@open-mercato/core/src/modules/configs/di.ts:8](../../../node_modules/@open-mercato/core/src/modules/configs/di.ts#L8) |
