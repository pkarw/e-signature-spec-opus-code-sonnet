# feature_toggles — module facts (generated, do not edit)
<!-- generated from @open-mercato/core 0.6.8-canary.320.1.bf889f49e4; core 0.6.8-canary.320.1.bf889f49e4 — R1 staleness stamp -->
Source root: node_modules/@open-mercato/core/src/modules/feature_toggles

## Entities

| Entity ID | Class | Table | Editable | CustomFields | Source |
|---|---|---|---|---|---|
| feature_toggles:feature_toggle | FeatureToggle | feature_toggles | yes | no | [node_modules/@open-mercato/core/src/modules/feature_toggles/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/data/entities.ts) |
| feature_toggles:feature_toggle_override | FeatureToggleOverride | feature_toggle_overrides | yes | no | [node_modules/@open-mercato/core/src/modules/feature_toggles/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/data/entities.ts) |

## Events  (0)

_none_

## ACL features  (3)

| Feature | Source |
|---|---|
| feature_toggles.view | [node_modules/@open-mercato/core/src/modules/feature_toggles/acl.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/acl.ts) |
| feature_toggles.manage | [node_modules/@open-mercato/core/src/modules/feature_toggles/acl.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/acl.ts) |
| feature_toggles.global.manage | [node_modules/@open-mercato/core/src/modules/feature_toggles/acl.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/acl.ts) |

## API routes

_none_

## Backend pages

| ID / path | Source |
|---|---|
| /backend/feature-toggles/global | [node_modules/@open-mercato/core/src/modules/feature_toggles/backend/feature-toggles/global/page.tsx](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/backend/feature-toggles/global/page.tsx) |
| /backend/feature-toggles/global/[id] | [node_modules/@open-mercato/core/src/modules/feature_toggles/backend/feature-toggles/global/[id]/page.tsx](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/backend/feature-toggles/global/[id]/page.tsx) |
| /backend/feature-toggles/global/[id]/edit | [node_modules/@open-mercato/core/src/modules/feature_toggles/backend/feature-toggles/global/[id]/edit/page.tsx](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/backend/feature-toggles/global/[id]/edit/page.tsx) |
| /backend/feature-toggles/global/create | [node_modules/@open-mercato/core/src/modules/feature_toggles/backend/feature-toggles/global/create/page.tsx](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/backend/feature-toggles/global/create/page.tsx) |
| /backend/feature-toggles/overrides | [node_modules/@open-mercato/core/src/modules/feature_toggles/backend/feature-toggles/overrides/page.tsx](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/backend/feature-toggles/overrides/page.tsx) |

## Frontend pages

_none_

## DI service tokens

| Token | Source |
|---|---|
| featureTogglesService | [node_modules/@open-mercato/core/src/modules/feature_toggles/di.ts:7](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/di.ts#L7) |

## Search entities

_none_

## Host extension points

- Entity IDs: _none_
- Table IDs: _none_

## UMES hosts

| ID / pattern | Family | Supports | Context | Stability | Source |
|---|---|---|---|---|---|
| feature_toggles:feature_toggle | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:feature_toggles:feature_toggle |
| feature_toggles:feature_toggle_override | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:feature_toggles:feature_toggle_override |
| feature_toggles.feature_toggle_override | entity | response-enricher, query-enricher, mutation-guard | tenant-and-organization | STABLE | [node_modules/@open-mercato/core/src/modules/feature_toggles/api/overrides/route.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/api/overrides/route.ts) |

## UMES contributions

_none_

## Active extension bindings

| Activation | Kind | Host | Contribution kinds | Phases | Bridge | Source |
|---|---|---|---|---|---|---|
| entity:feature_toggles.feature_toggle_override:mutation-guard | mutation-guard | entity:feature_toggles.feature_toggle_override @feature_toggles | mutation-guard | — | — | [node_modules/@open-mercato/core/src/modules/feature_toggles/api/overrides/route.ts:124](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/api/overrides/route.ts#L124) |

## Incoming installed contributions

_none_

## Contribution resolutions

_none_



## Notifications

_none_

## CLI commands

| ID / path | Source |
|---|---|
| toggle-create | [node_modules/@open-mercato/core/src/modules/feature_toggles/cli.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/cli.ts) |
| toggle-update | [node_modules/@open-mercato/core/src/modules/feature_toggles/cli.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/cli.ts) |
| toggle-delete | [node_modules/@open-mercato/core/src/modules/feature_toggles/cli.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/cli.ts) |
| override-set-value | [node_modules/@open-mercato/core/src/modules/feature_toggles/cli.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/cli.ts) |
| seed-defaults | [node_modules/@open-mercato/core/src/modules/feature_toggles/cli.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/cli.ts) |

## AI tools / MCP capabilities

_none_

## AI agents

_none_

## Exact override targets

| Domain | Path / key | Supported modes | Referenced fact | Source |
|---|---|---|---|---|
| acl | `overrides.acl.features["feature_toggles.global.manage"]` | disable-replace | aclFeatures:feature_toggles.global.manage | [node_modules/@open-mercato/core/src/modules/feature_toggles/acl.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/acl.ts) |
| acl | `overrides.acl.features["feature_toggles.manage"]` | disable-replace | aclFeatures:feature_toggles.manage | [node_modules/@open-mercato/core/src/modules/feature_toggles/acl.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/acl.ts) |
| acl | `overrides.acl.features["feature_toggles.view"]` | disable-replace | aclFeatures:feature_toggles.view | [node_modules/@open-mercato/core/src/modules/feature_toggles/acl.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/acl.ts) |
| cli | `overrides.cli["override-set-value"]` | disable-replace | cliCommands:override-set-value | [node_modules/@open-mercato/core/src/modules/feature_toggles/cli.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/cli.ts) |
| cli | `overrides.cli["seed-defaults"]` | disable-replace | cliCommands:seed-defaults | [node_modules/@open-mercato/core/src/modules/feature_toggles/cli.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/cli.ts) |
| cli | `overrides.cli["toggle-create"]` | disable-replace | cliCommands:toggle-create | [node_modules/@open-mercato/core/src/modules/feature_toggles/cli.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/cli.ts) |
| cli | `overrides.cli["toggle-delete"]` | disable-replace | cliCommands:toggle-delete | [node_modules/@open-mercato/core/src/modules/feature_toggles/cli.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/cli.ts) |
| cli | `overrides.cli["toggle-update"]` | disable-replace | cliCommands:toggle-update | [node_modules/@open-mercato/core/src/modules/feature_toggles/cli.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/cli.ts) |
| di | `overrides.di["featureTogglesService"]` | disable-replace | ownedContracts.di-registration:featureTogglesService | [node_modules/@open-mercato/core/src/modules/feature_toggles/di.ts:7](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/di.ts#L7) |
| routes | `overrides.routes.pages["backend:/backend/feature-toggles/global"]` | disable-replace | backendPages:/backend/feature-toggles/global | [node_modules/@open-mercato/core/src/modules/feature_toggles/backend/feature-toggles/global/page.tsx](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/backend/feature-toggles/global/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/feature-toggles/global/[id]"]` | disable-replace | backendPages:/backend/feature-toggles/global/[id] | [node_modules/@open-mercato/core/src/modules/feature_toggles/backend/feature-toggles/global/[id]/page.tsx](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/backend/feature-toggles/global/[id]/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/feature-toggles/global/[id]/edit"]` | disable-replace | backendPages:/backend/feature-toggles/global/[id]/edit | [node_modules/@open-mercato/core/src/modules/feature_toggles/backend/feature-toggles/global/[id]/edit/page.tsx](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/backend/feature-toggles/global/[id]/edit/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/feature-toggles/global/create"]` | disable-replace | backendPages:/backend/feature-toggles/global/create | [node_modules/@open-mercato/core/src/modules/feature_toggles/backend/feature-toggles/global/create/page.tsx](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/backend/feature-toggles/global/create/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/feature-toggles/overrides"]` | disable-replace | backendPages:/backend/feature-toggles/overrides | [node_modules/@open-mercato/core/src/modules/feature_toggles/backend/feature-toggles/overrides/page.tsx](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/backend/feature-toggles/overrides/page.tsx) |
| setup | `overrides.setup.defaultRoleFeatures` | replace | ownedContracts.setup:feature_toggles:setup | [node_modules/@open-mercato/core/src/modules/feature_toggles/setup.ts:3](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/setup.ts#L3) |

## Owned contract — module metadata

| ID | Metadata | Source |
|---|---|---|
| feature_toggles | name=feature_toggles; version=0.1.0 | [node_modules/@open-mercato/core/src/modules/feature_toggles/index.ts:3](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/index.ts#L3) |

## Domain commands

| ID | Metadata | Source |
|---|---|---|
| feature_toggles.global.create | — | [node_modules/@open-mercato/core/src/modules/feature_toggles/commands/global.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/commands/global.ts) |
| feature_toggles.global.delete | — | [node_modules/@open-mercato/core/src/modules/feature_toggles/commands/global.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/commands/global.ts) |
| feature_toggles.global.update | — | [node_modules/@open-mercato/core/src/modules/feature_toggles/commands/global.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/commands/global.ts) |
| feature_toggles.overrides.changeState | — | [node_modules/@open-mercato/core/src/modules/feature_toggles/commands/overrides.ts](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/commands/overrides.ts) |

## Setup

| ID | Metadata | Source |
|---|---|---|
| feature_toggles:setup | roles=admin, superadmin | [node_modules/@open-mercato/core/src/modules/feature_toggles/setup.ts:3](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/setup.ts#L3) |

## DI registrations (rich)

| Token | Kind | Lifetime | Injection | Provider | Source |
|---|---|---|---|---|---|
| featureTogglesService | class | scoped | — | FeatureTogglesService | [node_modules/@open-mercato/core/src/modules/feature_toggles/di.ts:7](../../../node_modules/@open-mercato/core/src/modules/feature_toggles/di.ts#L7) |
