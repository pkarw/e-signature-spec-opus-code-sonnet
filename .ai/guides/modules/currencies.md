# currencies — module facts (generated, do not edit)
<!-- generated from @open-mercato/core 0.6.8-canary.320.1.bf889f49e4; core 0.6.8-canary.320.1.bf889f49e4 — R1 staleness stamp -->
Source root: node_modules/@open-mercato/core/src/modules/currencies

## Entities

| Entity ID | Class | Table | Editable | CustomFields | Source |
|---|---|---|---|---|---|
| currencies:currency | Currency | currencies | yes | no | [node_modules/@open-mercato/core/src/modules/currencies/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/data/entities.ts) |
| currencies:exchange_rate | ExchangeRate | exchange_rates | yes | no | [node_modules/@open-mercato/core/src/modules/currencies/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/data/entities.ts) |
| currencies:currency_fetch_config | CurrencyFetchConfig | currency_fetch_configs | yes | no | [node_modules/@open-mercato/core/src/modules/currencies/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/data/entities.ts) |

## Events  (6)

| ID | Category | Entity | Browser transport | Source |
|---|---|---|---|---|
| currencies.currency.created | crud | currency | — | [node_modules/@open-mercato/core/src/modules/currencies/events.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/events.ts) |
| currencies.currency.updated | crud | currency | — | [node_modules/@open-mercato/core/src/modules/currencies/events.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/events.ts) |
| currencies.currency.deleted | crud | currency | — | [node_modules/@open-mercato/core/src/modules/currencies/events.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/events.ts) |
| currencies.exchange_rate.created | crud | exchange_rate | — | [node_modules/@open-mercato/core/src/modules/currencies/events.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/events.ts) |
| currencies.exchange_rate.updated | crud | exchange_rate | — | [node_modules/@open-mercato/core/src/modules/currencies/events.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/events.ts) |
| currencies.exchange_rate.deleted | crud | exchange_rate | — | [node_modules/@open-mercato/core/src/modules/currencies/events.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/events.ts) |

## ACL features  (6)

| Feature | Source |
|---|---|
| currencies.view | [node_modules/@open-mercato/core/src/modules/currencies/acl.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/acl.ts) |
| currencies.manage | [node_modules/@open-mercato/core/src/modules/currencies/acl.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/acl.ts) |
| currencies.rates.view | [node_modules/@open-mercato/core/src/modules/currencies/acl.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/acl.ts) |
| currencies.rates.manage | [node_modules/@open-mercato/core/src/modules/currencies/acl.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/acl.ts) |
| currencies.fetch.view | [node_modules/@open-mercato/core/src/modules/currencies/acl.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/acl.ts) |
| currencies.fetch.manage | [node_modules/@open-mercato/core/src/modules/currencies/acl.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/acl.ts) |

## API routes

_none_

## Backend pages

| ID / path | Source |
|---|---|
| /backend/config/currency-fetching | [node_modules/@open-mercato/core/src/modules/currencies/backend/config/currency-fetching/page.tsx](../../../node_modules/@open-mercato/core/src/modules/currencies/backend/config/currency-fetching/page.tsx) |
| /backend/currencies | [node_modules/@open-mercato/core/src/modules/currencies/backend/currencies/page.tsx](../../../node_modules/@open-mercato/core/src/modules/currencies/backend/currencies/page.tsx) |
| /backend/currencies/[id] | [node_modules/@open-mercato/core/src/modules/currencies/backend/currencies/[id]/page.tsx](../../../node_modules/@open-mercato/core/src/modules/currencies/backend/currencies/[id]/page.tsx) |
| /backend/currencies/create | [node_modules/@open-mercato/core/src/modules/currencies/backend/currencies/create/page.tsx](../../../node_modules/@open-mercato/core/src/modules/currencies/backend/currencies/create/page.tsx) |
| /backend/exchange-rates | [node_modules/@open-mercato/core/src/modules/currencies/backend/exchange-rates/page.tsx](../../../node_modules/@open-mercato/core/src/modules/currencies/backend/exchange-rates/page.tsx) |
| /backend/exchange-rates/[id] | [node_modules/@open-mercato/core/src/modules/currencies/backend/exchange-rates/[id]/page.tsx](../../../node_modules/@open-mercato/core/src/modules/currencies/backend/exchange-rates/[id]/page.tsx) |
| /backend/exchange-rates/create | [node_modules/@open-mercato/core/src/modules/currencies/backend/exchange-rates/create/page.tsx](../../../node_modules/@open-mercato/core/src/modules/currencies/backend/exchange-rates/create/page.tsx) |

## Frontend pages

_none_

## DI service tokens

_none_

## Search entities

_none_

## Host extension points

- Entity IDs: _none_
- Table IDs: currencies.list · exchange-rates.list

## UMES hosts

| ID / pattern | Family | Supports | Context | Stability | Source |
|---|---|---|---|---|---|
| data-table:currencies.list | data-table | component-replacement | — | FROZEN | [node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts) |
| data-table:currencies.list:bulk-actions | data-table | bulk-action | — | FROZEN | [node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts) |
| data-table:currencies.list:columns | data-table | column-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts) |
| data-table:currencies.list:filters | data-table | filter-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts) |
| data-table:currencies.list:footer | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts) |
| data-table:currencies.list:header | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts) |
| data-table:currencies.list:row-actions | data-table | row-action | — | FROZEN | [node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts) |
| data-table:currencies.list:search-trailing | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts) |
| data-table:currencies.list:toolbar | data-table | toolbar-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts) |
| data-table:exchange-rates.list | data-table | component-replacement | — | FROZEN | [node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts) |
| data-table:exchange-rates.list:bulk-actions | data-table | bulk-action | — | FROZEN | [node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts) |
| data-table:exchange-rates.list:columns | data-table | column-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts) |
| data-table:exchange-rates.list:filters | data-table | filter-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts) |
| data-table:exchange-rates.list:footer | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts) |
| data-table:exchange-rates.list:header | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts) |
| data-table:exchange-rates.list:row-actions | data-table | row-action | — | FROZEN | [node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts) |
| data-table:exchange-rates.list:search-trailing | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts) |
| data-table:exchange-rates.list:toolbar | data-table | toolbar-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/extension-points.ts) |
| currencies:currency | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:currencies:currency |
| currencies:currency_fetch_config | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:currencies:currency_fetch_config |
| currencies:exchange_rate | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:currencies:exchange_rate |
| currencies.currency.created | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:currencies.currency.created |
| currencies.currency.deleted | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:currencies.currency.deleted |
| currencies.currency.updated | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:currencies.currency.updated |
| currencies.exchange_rate.created | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:currencies.exchange_rate.created |
| currencies.exchange_rate.deleted | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:currencies.exchange_rate.deleted |
| currencies.exchange_rate.updated | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:currencies.exchange_rate.updated |

## UMES contributions

_none_

## Active extension bindings

_none_

## Incoming installed contributions

_none_

## Contribution resolutions

_none_

## UMES diagnostics

- unbound-helper: data-table:currencies.list:empty-state
- unbound-helper: data-table:exchange-rates.list:empty-state

## Notifications

_none_

## CLI commands

| ID / path | Source |
|---|---|
| seed | [node_modules/@open-mercato/core/src/modules/currencies/cli.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/cli.ts) |
| fetch-rates | [node_modules/@open-mercato/core/src/modules/currencies/cli.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/cli.ts) |
| list-providers | [node_modules/@open-mercato/core/src/modules/currencies/cli.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/cli.ts) |

## AI tools / MCP capabilities

_none_

## AI agents

_none_

## Exact override targets

| Domain | Path / key | Supported modes | Referenced fact | Source |
|---|---|---|---|---|
| acl | `overrides.acl.features["currencies.fetch.manage"]` | disable-replace | aclFeatures:currencies.fetch.manage | [node_modules/@open-mercato/core/src/modules/currencies/acl.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/acl.ts) |
| acl | `overrides.acl.features["currencies.fetch.view"]` | disable-replace | aclFeatures:currencies.fetch.view | [node_modules/@open-mercato/core/src/modules/currencies/acl.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/acl.ts) |
| acl | `overrides.acl.features["currencies.manage"]` | disable-replace | aclFeatures:currencies.manage | [node_modules/@open-mercato/core/src/modules/currencies/acl.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/acl.ts) |
| acl | `overrides.acl.features["currencies.rates.manage"]` | disable-replace | aclFeatures:currencies.rates.manage | [node_modules/@open-mercato/core/src/modules/currencies/acl.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/acl.ts) |
| acl | `overrides.acl.features["currencies.rates.view"]` | disable-replace | aclFeatures:currencies.rates.view | [node_modules/@open-mercato/core/src/modules/currencies/acl.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/acl.ts) |
| acl | `overrides.acl.features["currencies.view"]` | disable-replace | aclFeatures:currencies.view | [node_modules/@open-mercato/core/src/modules/currencies/acl.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/acl.ts) |
| cli | `overrides.cli["fetch-rates"]` | disable-replace | cliCommands:fetch-rates | [node_modules/@open-mercato/core/src/modules/currencies/cli.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/cli.ts) |
| cli | `overrides.cli["list-providers"]` | disable-replace | cliCommands:list-providers | [node_modules/@open-mercato/core/src/modules/currencies/cli.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/cli.ts) |
| cli | `overrides.cli["seed"]` | disable-replace | cliCommands:seed | [node_modules/@open-mercato/core/src/modules/currencies/cli.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/cli.ts) |
| routes | `overrides.routes.pages["backend:/backend/config/currency-fetching"]` | disable-replace | backendPages:/backend/config/currency-fetching | [node_modules/@open-mercato/core/src/modules/currencies/backend/config/currency-fetching/page.tsx](../../../node_modules/@open-mercato/core/src/modules/currencies/backend/config/currency-fetching/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/currencies"]` | disable-replace | backendPages:/backend/currencies | [node_modules/@open-mercato/core/src/modules/currencies/backend/currencies/page.tsx](../../../node_modules/@open-mercato/core/src/modules/currencies/backend/currencies/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/currencies/[id]"]` | disable-replace | backendPages:/backend/currencies/[id] | [node_modules/@open-mercato/core/src/modules/currencies/backend/currencies/[id]/page.tsx](../../../node_modules/@open-mercato/core/src/modules/currencies/backend/currencies/[id]/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/currencies/create"]` | disable-replace | backendPages:/backend/currencies/create | [node_modules/@open-mercato/core/src/modules/currencies/backend/currencies/create/page.tsx](../../../node_modules/@open-mercato/core/src/modules/currencies/backend/currencies/create/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/exchange-rates"]` | disable-replace | backendPages:/backend/exchange-rates | [node_modules/@open-mercato/core/src/modules/currencies/backend/exchange-rates/page.tsx](../../../node_modules/@open-mercato/core/src/modules/currencies/backend/exchange-rates/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/exchange-rates/[id]"]` | disable-replace | backendPages:/backend/exchange-rates/[id] | [node_modules/@open-mercato/core/src/modules/currencies/backend/exchange-rates/[id]/page.tsx](../../../node_modules/@open-mercato/core/src/modules/currencies/backend/exchange-rates/[id]/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/exchange-rates/create"]` | disable-replace | backendPages:/backend/exchange-rates/create | [node_modules/@open-mercato/core/src/modules/currencies/backend/exchange-rates/create/page.tsx](../../../node_modules/@open-mercato/core/src/modules/currencies/backend/exchange-rates/create/page.tsx) |
| setup | `overrides.setup.defaultRoleFeatures` | replace | ownedContracts.setup:currencies:setup | [node_modules/@open-mercato/core/src/modules/currencies/setup.ts:4](../../../node_modules/@open-mercato/core/src/modules/currencies/setup.ts#L4) |
| setup | `overrides.setup.seedDefaults` | replace | ownedContracts.setup:currencies:setup | [node_modules/@open-mercato/core/src/modules/currencies/setup.ts:4](../../../node_modules/@open-mercato/core/src/modules/currencies/setup.ts#L4) |

## Owned contract — module metadata

| ID | Metadata | Source |
|---|---|---|
| currencies | ejectable=true; name=currencies; version=0.1.0 | [node_modules/@open-mercato/core/src/modules/currencies/index.ts:3](../../../node_modules/@open-mercato/core/src/modules/currencies/index.ts#L3) |

## Domain commands

| ID | Metadata | Source |
|---|---|---|
| currencies.currencies.create | — | [node_modules/@open-mercato/core/src/modules/currencies/commands/currencies.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/commands/currencies.ts) |
| currencies.currencies.delete | — | [node_modules/@open-mercato/core/src/modules/currencies/commands/currencies.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/commands/currencies.ts) |
| currencies.currencies.update | — | [node_modules/@open-mercato/core/src/modules/currencies/commands/currencies.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/commands/currencies.ts) |
| currencies.exchange_rates.create | — | [node_modules/@open-mercato/core/src/modules/currencies/commands/exchange-rates.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/commands/exchange-rates.ts) |
| currencies.exchange_rates.delete | — | [node_modules/@open-mercato/core/src/modules/currencies/commands/exchange-rates.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/commands/exchange-rates.ts) |
| currencies.exchange_rates.update | — | [node_modules/@open-mercato/core/src/modules/currencies/commands/exchange-rates.ts](../../../node_modules/@open-mercato/core/src/modules/currencies/commands/exchange-rates.ts) |

## Setup

| ID | Metadata | Source |
|---|---|---|
| currencies:setup | hooks=seedDefaults; roles=admin | [node_modules/@open-mercato/core/src/modules/currencies/setup.ts:4](../../../node_modules/@open-mercato/core/src/modules/currencies/setup.ts#L4) |
