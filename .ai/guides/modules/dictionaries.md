# dictionaries — module facts (generated, do not edit)
<!-- generated from @open-mercato/core 0.6.8-canary.320.1.bf889f49e4; core 0.6.8-canary.320.1.bf889f49e4 — R1 staleness stamp -->
Source root: node_modules/@open-mercato/core/src/modules/dictionaries

## Entities

| Entity ID | Class | Table | Editable | CustomFields | Source |
|---|---|---|---|---|---|
| dictionaries:dictionary | Dictionary | dictionaries | yes | no | [node_modules/@open-mercato/core/src/modules/dictionaries/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/dictionaries/data/entities.ts) |
| dictionaries:dictionary_entry | DictionaryEntry | dictionary_entries | yes | no | [node_modules/@open-mercato/core/src/modules/dictionaries/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/dictionaries/data/entities.ts) |

## Events  (3)

| ID | Category | Entity | Browser transport | Source |
|---|---|---|---|---|
| dictionaries.entry.created | crud | entry | — | [node_modules/@open-mercato/core/src/modules/dictionaries/events.ts](../../../node_modules/@open-mercato/core/src/modules/dictionaries/events.ts) |
| dictionaries.entry.updated | crud | entry | — | [node_modules/@open-mercato/core/src/modules/dictionaries/events.ts](../../../node_modules/@open-mercato/core/src/modules/dictionaries/events.ts) |
| dictionaries.entry.deleted | crud | entry | — | [node_modules/@open-mercato/core/src/modules/dictionaries/events.ts](../../../node_modules/@open-mercato/core/src/modules/dictionaries/events.ts) |

## ACL features  (2)

| Feature | Source |
|---|---|
| dictionaries.view | [node_modules/@open-mercato/core/src/modules/dictionaries/acl.ts](../../../node_modules/@open-mercato/core/src/modules/dictionaries/acl.ts) |
| dictionaries.manage | [node_modules/@open-mercato/core/src/modules/dictionaries/acl.ts](../../../node_modules/@open-mercato/core/src/modules/dictionaries/acl.ts) |

## API routes

_none_

## Backend pages

| ID / path | Source |
|---|---|
| /backend/config/dictionaries | [node_modules/@open-mercato/core/src/modules/dictionaries/backend/config/dictionaries/page.tsx](../../../node_modules/@open-mercato/core/src/modules/dictionaries/backend/config/dictionaries/page.tsx) |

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
| dictionaries:dictionary | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:dictionaries:dictionary |
| dictionaries:dictionary_entry | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:dictionaries:dictionary_entry |
| dictionaries.dictionary | entity | response-enricher, query-enricher, mutation-guard | tenant-and-organization | STABLE | [node_modules/@open-mercato/core/src/modules/dictionaries/api/[dictionaryId]/entries/reorder/route.ts](../../../node_modules/@open-mercato/core/src/modules/dictionaries/api/[dictionaryId]/entries/reorder/route.ts) |
| dictionaries.entry | entity | response-enricher, query-enricher, mutation-guard | tenant-and-organization | STABLE | [node_modules/@open-mercato/core/src/modules/dictionaries/api/[dictionaryId]/entries/[entryId]/route.ts](../../../node_modules/@open-mercato/core/src/modules/dictionaries/api/[dictionaryId]/entries/[entryId]/route.ts) |
| dictionaries.entry.created | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:dictionaries.entry.created |
| dictionaries.entry.deleted | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:dictionaries.entry.deleted |
| dictionaries.entry.updated | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:dictionaries.entry.updated |

## UMES contributions

_none_

## Active extension bindings

| Activation | Kind | Host | Contribution kinds | Phases | Bridge | Source |
|---|---|---|---|---|---|---|
| entity:dictionaries.dictionary:mutation-guard | mutation-guard | entity:dictionaries.dictionary @dictionaries | mutation-guard | — | — | [node_modules/@open-mercato/core/src/modules/dictionaries/api/[dictionaryId]/entries/reorder/route.ts:68](../../../node_modules/@open-mercato/core/src/modules/dictionaries/api/[dictionaryId]/entries/reorder/route.ts#L68) |
| entity:dictionaries.entry:mutation-guard | mutation-guard | entity:dictionaries.entry @dictionaries | mutation-guard | — | — | [node_modules/@open-mercato/core/src/modules/dictionaries/api/[dictionaryId]/entries/[entryId]/route.ts:91](../../../node_modules/@open-mercato/core/src/modules/dictionaries/api/[dictionaryId]/entries/[entryId]/route.ts#L91) |

## Incoming installed contributions

_none_

## Contribution resolutions

_none_



## Notifications

_none_

## CLI commands

_none_

## AI tools / MCP capabilities

_none_

## AI agents

_none_

## Exact override targets

| Domain | Path / key | Supported modes | Referenced fact | Source |
|---|---|---|---|---|
| acl | `overrides.acl.features["dictionaries.manage"]` | disable-replace | aclFeatures:dictionaries.manage | [node_modules/@open-mercato/core/src/modules/dictionaries/acl.ts](../../../node_modules/@open-mercato/core/src/modules/dictionaries/acl.ts) |
| acl | `overrides.acl.features["dictionaries.view"]` | disable-replace | aclFeatures:dictionaries.view | [node_modules/@open-mercato/core/src/modules/dictionaries/acl.ts](../../../node_modules/@open-mercato/core/src/modules/dictionaries/acl.ts) |
| di | `overrides.di["Dictionary"]` | disable-replace | ownedContracts.di-registration:Dictionary | [node_modules/@open-mercato/core/src/modules/dictionaries/di.ts:7](../../../node_modules/@open-mercato/core/src/modules/dictionaries/di.ts#L7) |
| di | `overrides.di["DictionaryEntry"]` | disable-replace | ownedContracts.di-registration:DictionaryEntry | [node_modules/@open-mercato/core/src/modules/dictionaries/di.ts:8](../../../node_modules/@open-mercato/core/src/modules/dictionaries/di.ts#L8) |
| routes | `overrides.routes.pages["backend:/backend/config/dictionaries"]` | disable-replace | backendPages:/backend/config/dictionaries | [node_modules/@open-mercato/core/src/modules/dictionaries/backend/config/dictionaries/page.tsx](../../../node_modules/@open-mercato/core/src/modules/dictionaries/backend/config/dictionaries/page.tsx) |
| setup | `overrides.setup.defaultRoleFeatures` | replace | ownedContracts.setup:dictionaries:setup | [node_modules/@open-mercato/core/src/modules/dictionaries/setup.ts:3](../../../node_modules/@open-mercato/core/src/modules/dictionaries/setup.ts#L3) |

## Owned contract — module metadata

| ID | Metadata | Source |
|---|---|---|
| dictionaries | name=dictionaries; version=0.1.0 | [node_modules/@open-mercato/core/src/modules/dictionaries/index.ts:3](../../../node_modules/@open-mercato/core/src/modules/dictionaries/index.ts#L3) |

## Domain commands

| ID | Metadata | Source |
|---|---|---|
| dictionaries.entries.create | — | [node_modules/@open-mercato/core/src/modules/dictionaries/commands/entries.ts](../../../node_modules/@open-mercato/core/src/modules/dictionaries/commands/entries.ts) |
| dictionaries.entries.delete | — | [node_modules/@open-mercato/core/src/modules/dictionaries/commands/entries.ts](../../../node_modules/@open-mercato/core/src/modules/dictionaries/commands/entries.ts) |
| dictionaries.entries.reorder | — | [node_modules/@open-mercato/core/src/modules/dictionaries/commands/entry-operations.ts](../../../node_modules/@open-mercato/core/src/modules/dictionaries/commands/entry-operations.ts) |
| dictionaries.entries.set_default | — | [node_modules/@open-mercato/core/src/modules/dictionaries/commands/entry-operations.ts](../../../node_modules/@open-mercato/core/src/modules/dictionaries/commands/entry-operations.ts) |
| dictionaries.entries.update | — | [node_modules/@open-mercato/core/src/modules/dictionaries/commands/entries.ts](../../../node_modules/@open-mercato/core/src/modules/dictionaries/commands/entries.ts) |

## Setup

| ID | Metadata | Source |
|---|---|---|
| dictionaries:setup | roles=admin, employee | [node_modules/@open-mercato/core/src/modules/dictionaries/setup.ts:3](../../../node_modules/@open-mercato/core/src/modules/dictionaries/setup.ts#L3) |

## DI registrations (rich)

| Token | Kind | Lifetime | Injection | Provider | Source |
|---|---|---|---|---|---|
| Dictionary | value | — | — | — | [node_modules/@open-mercato/core/src/modules/dictionaries/di.ts:7](../../../node_modules/@open-mercato/core/src/modules/dictionaries/di.ts#L7) |
| DictionaryEntry | value | — | — | — | [node_modules/@open-mercato/core/src/modules/dictionaries/di.ts:8](../../../node_modules/@open-mercato/core/src/modules/dictionaries/di.ts#L8) |
