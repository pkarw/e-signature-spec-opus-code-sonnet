# query_index — module facts (generated, do not edit)
<!-- generated from @open-mercato/core 0.6.8-canary.320.1.bf889f49e4; core 0.6.8-canary.320.1.bf889f49e4 — R1 staleness stamp -->
Source root: node_modules/@open-mercato/core/src/modules/query_index

## Entities

| Entity ID | Class | Table | Editable | CustomFields | Source |
|---|---|---|---|---|---|
| query_index:entity_index_row | EntityIndexRow | entity_indexes | yes | no | [node_modules/@open-mercato/core/src/modules/query_index/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/data/entities.ts) |
| query_index:entity_index_job | EntityIndexJob | entity_index_jobs | no | no | [node_modules/@open-mercato/core/src/modules/query_index/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/data/entities.ts) |
| query_index:entity_index_coverage | EntityIndexCoverage | entity_index_coverage | no | no | [node_modules/@open-mercato/core/src/modules/query_index/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/data/entities.ts) |
| query_index:indexer_error_log | IndexerErrorLog | indexer_error_logs | no | no | [node_modules/@open-mercato/core/src/modules/query_index/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/data/entities.ts) |
| query_index:indexer_status_log | IndexerStatusLog | indexer_status_logs | no | no | [node_modules/@open-mercato/core/src/modules/query_index/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/data/entities.ts) |
| query_index:search_token | SearchToken | search_tokens | no | no | [node_modules/@open-mercato/core/src/modules/query_index/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/data/entities.ts) |

## Events  (8)

| ID | Category | Entity | Browser transport | Source |
|---|---|---|---|---|
| query_index.coverage.refresh | lifecycle | — | — | [node_modules/@open-mercato/core/src/modules/query_index/events.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/events.ts) |
| query_index.coverage.warmup | lifecycle | — | — | [node_modules/@open-mercato/core/src/modules/query_index/events.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/events.ts) |
| query_index.delete_one | lifecycle | — | — | [node_modules/@open-mercato/core/src/modules/query_index/events.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/events.ts) |
| query_index.purge | lifecycle | — | — | [node_modules/@open-mercato/core/src/modules/query_index/events.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/events.ts) |
| query_index.reindex | lifecycle | — | — | [node_modules/@open-mercato/core/src/modules/query_index/events.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/events.ts) |
| query_index.upsert_one | lifecycle | — | — | [node_modules/@open-mercato/core/src/modules/query_index/events.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/events.ts) |
| query_index.vectorize_one | lifecycle | — | — | [node_modules/@open-mercato/core/src/modules/query_index/events.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/events.ts) |
| query_index.vectorize_purge | lifecycle | — | — | [node_modules/@open-mercato/core/src/modules/query_index/events.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/events.ts) |

## ACL features  (3)

| Feature | Source |
|---|---|
| query_index.status.view | [node_modules/@open-mercato/core/src/modules/query_index/acl.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/acl.ts) |
| query_index.reindex | [node_modules/@open-mercato/core/src/modules/query_index/acl.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/acl.ts) |
| query_index.purge | [node_modules/@open-mercato/core/src/modules/query_index/acl.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/acl.ts) |

## API routes

_none_

## Backend pages

| ID / path | Source |
|---|---|
| /backend/query-indexes | [node_modules/@open-mercato/core/src/modules/query_index/backend/query-indexes/page.tsx](../../../node_modules/@open-mercato/core/src/modules/query_index/backend/query-indexes/page.tsx) |

## Frontend pages

_none_

## DI service tokens

_none_

## Search entities

_none_

## Host extension points

- Entity IDs: _none_
- Table IDs: query_index.status.list

## UMES hosts

| ID / pattern | Family | Supports | Context | Stability | Source |
|---|---|---|---|---|---|
| data-table:query_index.status.list | data-table | component-replacement | — | FROZEN | [node_modules/@open-mercato/core/src/modules/query_index/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/extension-points.ts) |
| data-table:query_index.status.list:bulk-actions | data-table | bulk-action | — | FROZEN | [node_modules/@open-mercato/core/src/modules/query_index/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/extension-points.ts) |
| data-table:query_index.status.list:columns | data-table | column-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/query_index/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/extension-points.ts) |
| data-table:query_index.status.list:filters | data-table | filter-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/query_index/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/extension-points.ts) |
| data-table:query_index.status.list:footer | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/query_index/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/extension-points.ts) |
| data-table:query_index.status.list:header | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/query_index/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/extension-points.ts) |
| data-table:query_index.status.list:row-actions | data-table | row-action | — | FROZEN | [node_modules/@open-mercato/core/src/modules/query_index/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/extension-points.ts) |
| data-table:query_index.status.list:search-trailing | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/query_index/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/extension-points.ts) |
| data-table:query_index.status.list:toolbar | data-table | toolbar-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/query_index/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/extension-points.ts) |
| query_index | entity | response-enricher, query-enricher, mutation-guard | tenant-and-organization | STABLE | [node_modules/@open-mercato/core/src/modules/query_index/api/purge.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/api/purge.ts) |
| query_index:entity_index_coverage | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:query_index:entity_index_coverage |
| query_index:entity_index_job | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:query_index:entity_index_job |
| query_index:entity_index_row | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:query_index:entity_index_row |
| query_index:indexer_error_log | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:query_index:indexer_error_log |
| query_index:indexer_status_log | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:query_index:indexer_status_log |
| query_index:search_token | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:query_index:search_token |
| query_index.coverage.refresh | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:query_index.coverage.refresh |
| query_index.coverage.warmup | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:query_index.coverage.warmup |
| query_index.delete_one | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:query_index.delete_one |
| query_index.purge | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:query_index.purge |
| query_index.reindex | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:query_index.reindex |
| query_index.upsert_one | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:query_index.upsert_one |
| query_index.vectorize_one | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:query_index.vectorize_one |
| query_index.vectorize_purge | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:query_index.vectorize_purge |

## UMES contributions

| ID | Kind | Target | Phase / operations | Contract | Resolution | Source |
|---|---|---|---|---|---|---|
| query_index:coverage_refresh | subscriber | query_index.coverage.refresh | before-or-after | event=query_index.coverage.refresh; persistent=false; subscriberId=query_index:coverage_refresh; sync=true | fact-ref | [node_modules/@open-mercato/core/src/modules/query_index/subscribers/coverage_refresh.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/subscribers/coverage_refresh.ts) |
| query_index:coverage_warmup | subscriber | query_index.coverage.warmup | before-or-after | event=query_index.coverage.warmup; persistent=false; subscriberId=query_index:coverage_warmup; sync=true | fact-ref | [node_modules/@open-mercato/core/src/modules/query_index/subscribers/coverage_warmup.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/subscribers/coverage_warmup.ts) |
| query_index:delete_one | subscriber | query_index.delete_one | before-or-after | event=query_index.delete_one; persistent=false; subscriberId=query_index:delete_one; sync=true | fact-ref | [node_modules/@open-mercato/core/src/modules/query_index/subscribers/delete_one.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/subscribers/delete_one.ts) |
| query_index:purge | subscriber | query_index.purge | async-delivery | event=query_index.purge; persistent=true; subscriberId=query_index:purge; sync=false | fact-ref | [node_modules/@open-mercato/core/src/modules/query_index/subscribers/purge.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/subscribers/purge.ts) |
| query_index:reindex | subscriber | query_index.reindex | async-delivery | event=query_index.reindex; persistent=true; subscriberId=query_index:reindex; sync=false | fact-ref | [node_modules/@open-mercato/core/src/modules/query_index/subscribers/reindex.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/subscribers/reindex.ts) |
| query_index:upsert_one | subscriber | query_index.upsert_one | before-or-after | event=query_index.upsert_one; persistent=false; subscriberId=query_index:upsert_one; sync=true | fact-ref | [node_modules/@open-mercato/core/src/modules/query_index/subscribers/upsert_one.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/subscribers/upsert_one.ts) |

## Active extension bindings

| Activation | Kind | Host | Contribution kinds | Phases | Bridge | Source |
|---|---|---|---|---|---|---|
| entity:query_index:mutation-guard | mutation-guard | entity:query_index @query_index | mutation-guard | — | — | [node_modules/@open-mercato/core/src/modules/query_index/api/purge.ts:31](../../../node_modules/@open-mercato/core/src/modules/query_index/api/purge.ts#L31) |

## Incoming installed contributions

| Contributor | Kind | Target | Resolution | Activation | Contribution · Source |
|---|---|---|---|---|---|
| search | subscriber | event:query_index.delete_one @query_index | capability-only | — | search:vector_delete · [node_modules/@open-mercato/search/src/modules/search/subscribers/vector_delete.ts](../../../node_modules/@open-mercato/search/src/modules/search/subscribers/vector_delete.ts) |
| search | subscriber | event:query_index.vectorize_purge @query_index | capability-only | — | search:vector_purge · [node_modules/@open-mercato/search/src/modules/search/subscribers/vector_purge.ts](../../../node_modules/@open-mercato/search/src/modules/search/subscribers/vector_purge.ts) |
| search | subscriber | event:query_index.vectorize_one @query_index | capability-only | — | search:vector_upsert · [node_modules/@open-mercato/search/src/modules/search/subscribers/vector_upsert.ts](../../../node_modules/@open-mercato/search/src/modules/search/subscribers/vector_upsert.ts) |
| translations | subscriber | event:query_index.delete_one @query_index | capability-only | — | translations:cleanup · [node_modules/@open-mercato/core/src/modules/translations/subscribers/cleanup.ts](../../../node_modules/@open-mercato/core/src/modules/translations/subscribers/cleanup.ts) |

## Contribution resolutions

| Contribution | Target | Resolution | Activations | Source |
|---|---|---|---|---|
| query_index:coverage_refresh | event:query_index.coverage.refresh @query_index | capability-only | — | [node_modules/@open-mercato/core/src/modules/query_index/subscribers/coverage_refresh.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/subscribers/coverage_refresh.ts) |
| query_index:coverage_warmup | event:query_index.coverage.warmup @query_index | capability-only | — | [node_modules/@open-mercato/core/src/modules/query_index/subscribers/coverage_warmup.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/subscribers/coverage_warmup.ts) |
| query_index:delete_one | event:query_index.delete_one @query_index | capability-only | — | [node_modules/@open-mercato/core/src/modules/query_index/subscribers/delete_one.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/subscribers/delete_one.ts) |
| query_index:purge | event:query_index.purge @query_index | capability-only | — | [node_modules/@open-mercato/core/src/modules/query_index/subscribers/purge.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/subscribers/purge.ts) |
| query_index:reindex | event:query_index.reindex @query_index | capability-only | — | [node_modules/@open-mercato/core/src/modules/query_index/subscribers/reindex.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/subscribers/reindex.ts) |
| query_index:upsert_one | event:query_index.upsert_one @query_index | capability-only | — | [node_modules/@open-mercato/core/src/modules/query_index/subscribers/upsert_one.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/subscribers/upsert_one.ts) |

## UMES diagnostics

- unbound-helper: data-table:query_index.status.list:empty-state

## Notifications

_none_

## CLI commands

| ID / path | Source |
|---|---|
| rebuild | [node_modules/@open-mercato/core/src/modules/query_index/cli.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/cli.ts) |
| rebuild-all | [node_modules/@open-mercato/core/src/modules/query_index/cli.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/cli.ts) |
| reindex | [node_modules/@open-mercato/core/src/modules/query_index/cli.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/cli.ts) |
| purge | [node_modules/@open-mercato/core/src/modules/query_index/cli.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/cli.ts) |

## AI tools / MCP capabilities

_none_

## AI agents

_none_

## Exact override targets

| Domain | Path / key | Supported modes | Referenced fact | Source |
|---|---|---|---|---|
| acl | `overrides.acl.features["query_index.purge"]` | disable-replace | aclFeatures:query_index.purge | [node_modules/@open-mercato/core/src/modules/query_index/acl.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/acl.ts) |
| acl | `overrides.acl.features["query_index.reindex"]` | disable-replace | aclFeatures:query_index.reindex | [node_modules/@open-mercato/core/src/modules/query_index/acl.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/acl.ts) |
| acl | `overrides.acl.features["query_index.status.view"]` | disable-replace | aclFeatures:query_index.status.view | [node_modules/@open-mercato/core/src/modules/query_index/acl.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/acl.ts) |
| cli | `overrides.cli["purge"]` | disable-replace | cliCommands:purge | [node_modules/@open-mercato/core/src/modules/query_index/cli.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/cli.ts) |
| cli | `overrides.cli["rebuild"]` | disable-replace | cliCommands:rebuild | [node_modules/@open-mercato/core/src/modules/query_index/cli.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/cli.ts) |
| cli | `overrides.cli["rebuild-all"]` | disable-replace | cliCommands:rebuild-all | [node_modules/@open-mercato/core/src/modules/query_index/cli.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/cli.ts) |
| cli | `overrides.cli["reindex"]` | disable-replace | cliCommands:reindex | [node_modules/@open-mercato/core/src/modules/query_index/cli.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/cli.ts) |
| events | `overrides.events.subscribers["query_index:coverage_refresh"]` | disable-replace | extensionSurfaces.contributions:query_index:coverage_refresh | [node_modules/@open-mercato/core/src/modules/query_index/subscribers/coverage_refresh.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/subscribers/coverage_refresh.ts) |
| events | `overrides.events.subscribers["query_index:coverage_warmup"]` | disable-replace | extensionSurfaces.contributions:query_index:coverage_warmup | [node_modules/@open-mercato/core/src/modules/query_index/subscribers/coverage_warmup.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/subscribers/coverage_warmup.ts) |
| events | `overrides.events.subscribers["query_index:delete_one"]` | disable-replace | extensionSurfaces.contributions:query_index:delete_one | [node_modules/@open-mercato/core/src/modules/query_index/subscribers/delete_one.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/subscribers/delete_one.ts) |
| events | `overrides.events.subscribers["query_index:purge"]` | disable-replace | extensionSurfaces.contributions:query_index:purge | [node_modules/@open-mercato/core/src/modules/query_index/subscribers/purge.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/subscribers/purge.ts) |
| events | `overrides.events.subscribers["query_index:reindex"]` | disable-replace | extensionSurfaces.contributions:query_index:reindex | [node_modules/@open-mercato/core/src/modules/query_index/subscribers/reindex.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/subscribers/reindex.ts) |
| events | `overrides.events.subscribers["query_index:upsert_one"]` | disable-replace | extensionSurfaces.contributions:query_index:upsert_one | [node_modules/@open-mercato/core/src/modules/query_index/subscribers/upsert_one.ts](../../../node_modules/@open-mercato/core/src/modules/query_index/subscribers/upsert_one.ts) |
| routes | `overrides.routes.pages["backend:/backend/query-indexes"]` | disable-replace | backendPages:/backend/query-indexes | [node_modules/@open-mercato/core/src/modules/query_index/backend/query-indexes/page.tsx](../../../node_modules/@open-mercato/core/src/modules/query_index/backend/query-indexes/page.tsx) |
| setup | `overrides.setup.defaultRoleFeatures` | replace | ownedContracts.setup:query_index:setup | [node_modules/@open-mercato/core/src/modules/query_index/setup.ts:3](../../../node_modules/@open-mercato/core/src/modules/query_index/setup.ts#L3) |

## Owned contract — module metadata

| ID | Metadata | Source |
|---|---|---|
| query_index | name=query_index; version=0.1.0 | [node_modules/@open-mercato/core/src/modules/query_index/index.ts:3](../../../node_modules/@open-mercato/core/src/modules/query_index/index.ts#L3) |

## Setup

| ID | Metadata | Source |
|---|---|---|
| query_index:setup | roles=admin | [node_modules/@open-mercato/core/src/modules/query_index/setup.ts:3](../../../node_modules/@open-mercato/core/src/modules/query_index/setup.ts#L3) |
