# directory — module facts (generated, do not edit)
<!-- generated from @open-mercato/core 0.6.8-canary.320.1.bf889f49e4; core 0.6.8-canary.320.1.bf889f49e4 — R1 staleness stamp -->
Source root: node_modules/@open-mercato/core/src/modules/directory

## Entities

| Entity ID | Class | Table | Editable | CustomFields | Source |
|---|---|---|---|---|---|
| directory:tenant | Tenant | tenants | yes | no | [node_modules/@open-mercato/core/src/modules/directory/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/directory/data/entities.ts) |
| directory:organization | Organization | organizations | yes | no | [node_modules/@open-mercato/core/src/modules/directory/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/directory/data/entities.ts) |

## Events  (6)

| ID | Category | Entity | Browser transport | Source |
|---|---|---|---|---|
| directory.tenant.created | crud | tenant | — | [node_modules/@open-mercato/core/src/modules/directory/events.ts](../../../node_modules/@open-mercato/core/src/modules/directory/events.ts) |
| directory.tenant.updated | crud | tenant | — | [node_modules/@open-mercato/core/src/modules/directory/events.ts](../../../node_modules/@open-mercato/core/src/modules/directory/events.ts) |
| directory.tenant.deleted | crud | tenant | — | [node_modules/@open-mercato/core/src/modules/directory/events.ts](../../../node_modules/@open-mercato/core/src/modules/directory/events.ts) |
| directory.organization.created | crud | organization | — | [node_modules/@open-mercato/core/src/modules/directory/events.ts](../../../node_modules/@open-mercato/core/src/modules/directory/events.ts) |
| directory.organization.updated | crud | organization | — | [node_modules/@open-mercato/core/src/modules/directory/events.ts](../../../node_modules/@open-mercato/core/src/modules/directory/events.ts) |
| directory.organization.deleted | crud | organization | — | [node_modules/@open-mercato/core/src/modules/directory/events.ts](../../../node_modules/@open-mercato/core/src/modules/directory/events.ts) |

## ACL features  (4)

| Feature | Source |
|---|---|
| directory.tenants.view | [node_modules/@open-mercato/core/src/modules/directory/acl.ts](../../../node_modules/@open-mercato/core/src/modules/directory/acl.ts) |
| directory.tenants.manage | [node_modules/@open-mercato/core/src/modules/directory/acl.ts](../../../node_modules/@open-mercato/core/src/modules/directory/acl.ts) |
| directory.organizations.view | [node_modules/@open-mercato/core/src/modules/directory/acl.ts](../../../node_modules/@open-mercato/core/src/modules/directory/acl.ts) |
| directory.organizations.manage | [node_modules/@open-mercato/core/src/modules/directory/acl.ts](../../../node_modules/@open-mercato/core/src/modules/directory/acl.ts) |

## API routes

_none_

## Backend pages

| ID / path | Source |
|---|---|
| /backend/directory/branding | [node_modules/@open-mercato/core/src/modules/directory/backend/directory/branding/page.tsx](../../../node_modules/@open-mercato/core/src/modules/directory/backend/directory/branding/page.tsx) |
| /backend/directory/organizations | [node_modules/@open-mercato/core/src/modules/directory/backend/directory/organizations/page.tsx](../../../node_modules/@open-mercato/core/src/modules/directory/backend/directory/organizations/page.tsx) |
| /backend/directory/organizations/[id]/edit | [node_modules/@open-mercato/core/src/modules/directory/backend/directory/organizations/[id]/edit/page.tsx](../../../node_modules/@open-mercato/core/src/modules/directory/backend/directory/organizations/[id]/edit/page.tsx) |
| /backend/directory/organizations/create | [node_modules/@open-mercato/core/src/modules/directory/backend/directory/organizations/create/page.tsx](../../../node_modules/@open-mercato/core/src/modules/directory/backend/directory/organizations/create/page.tsx) |
| /backend/directory/tenants | [node_modules/@open-mercato/core/src/modules/directory/backend/directory/tenants/page.tsx](../../../node_modules/@open-mercato/core/src/modules/directory/backend/directory/tenants/page.tsx) |
| /backend/directory/tenants/[id]/edit | [node_modules/@open-mercato/core/src/modules/directory/backend/directory/tenants/[id]/edit/page.tsx](../../../node_modules/@open-mercato/core/src/modules/directory/backend/directory/tenants/[id]/edit/page.tsx) |
| /backend/directory/tenants/create | [node_modules/@open-mercato/core/src/modules/directory/backend/directory/tenants/create/page.tsx](../../../node_modules/@open-mercato/core/src/modules/directory/backend/directory/tenants/create/page.tsx) |

## Frontend pages

_none_

## DI service tokens

_none_

## Search entities

_none_

## Host extension points

- Entity IDs: _none_
- Table IDs: directory.organizations.list · directory.tenants.list

## UMES hosts

| ID / pattern | Family | Supports | Context | Stability | Source |
|---|---|---|---|---|---|
| data-table:directory.organizations.list | data-table | component-replacement | — | FROZEN | [node_modules/@open-mercato/core/src/modules/directory/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/directory/extension-points.ts) |
| data-table:directory.organizations.list:bulk-actions | data-table | bulk-action | — | FROZEN | [node_modules/@open-mercato/core/src/modules/directory/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/directory/extension-points.ts) |
| data-table:directory.organizations.list:columns | data-table | column-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/directory/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/directory/extension-points.ts) |
| data-table:directory.organizations.list:filters | data-table | filter-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/directory/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/directory/extension-points.ts) |
| data-table:directory.organizations.list:footer | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/directory/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/directory/extension-points.ts) |
| data-table:directory.organizations.list:header | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/directory/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/directory/extension-points.ts) |
| data-table:directory.organizations.list:row-actions | data-table | row-action | — | FROZEN | [node_modules/@open-mercato/core/src/modules/directory/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/directory/extension-points.ts) |
| data-table:directory.organizations.list:search-trailing | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/directory/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/directory/extension-points.ts) |
| data-table:directory.organizations.list:toolbar | data-table | toolbar-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/directory/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/directory/extension-points.ts) |
| data-table:directory.tenants.list | data-table | component-replacement | — | FROZEN | [node_modules/@open-mercato/core/src/modules/directory/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/directory/extension-points.ts) |
| data-table:directory.tenants.list:bulk-actions | data-table | bulk-action | — | FROZEN | [node_modules/@open-mercato/core/src/modules/directory/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/directory/extension-points.ts) |
| data-table:directory.tenants.list:columns | data-table | column-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/directory/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/directory/extension-points.ts) |
| data-table:directory.tenants.list:filters | data-table | filter-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/directory/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/directory/extension-points.ts) |
| data-table:directory.tenants.list:footer | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/directory/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/directory/extension-points.ts) |
| data-table:directory.tenants.list:header | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/directory/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/directory/extension-points.ts) |
| data-table:directory.tenants.list:row-actions | data-table | row-action | — | FROZEN | [node_modules/@open-mercato/core/src/modules/directory/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/directory/extension-points.ts) |
| data-table:directory.tenants.list:search-trailing | data-table | render-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/directory/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/directory/extension-points.ts) |
| data-table:directory.tenants.list:toolbar | data-table | toolbar-widget | — | FROZEN | [node_modules/@open-mercato/core/src/modules/directory/extension-points.ts](../../../node_modules/@open-mercato/core/src/modules/directory/extension-points.ts) |
| directory:organization | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:directory:organization |
| directory:tenant | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:directory:tenant |
| directory.organization | entity | response-enricher, query-enricher, mutation-guard | tenant-and-organization | STABLE | [node_modules/@open-mercato/core/src/modules/directory/api/organization-branding/route.ts](../../../node_modules/@open-mercato/core/src/modules/directory/api/organization-branding/route.ts) |
| directory.organization.created | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:directory.organization.created |
| directory.organization.deleted | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:directory.organization.deleted |
| directory.organization.updated | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:directory.organization.updated |
| directory.tenant.created | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:directory.tenant.created |
| directory.tenant.deleted | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:directory.tenant.deleted |
| directory.tenant.updated | event | async-subscriber, sync-subscriber | tenant-organization-and-audience | STABLE | events:directory.tenant.updated |

## UMES contributions

| ID | Kind | Target | Phase / operations | Contract | Resolution | Source |
|---|---|---|---|---|---|---|
| directory:invalidate-org-scope-cache | subscriber | directory.organization.* | before-or-after | event=directory.organization.*; persistent=false; subscriberId=directory:invalidate-org-scope-cache; sync=true | pattern | [node_modules/@open-mercato/core/src/modules/directory/subscribers/invalidateOrgScopeCache.ts](../../../node_modules/@open-mercato/core/src/modules/directory/subscribers/invalidateOrgScopeCache.ts) |

## Active extension bindings

| Activation | Kind | Host | Contribution kinds | Phases | Bridge | Source |
|---|---|---|---|---|---|---|
| entity:directory.organization:mutation-guard | mutation-guard | entity:directory.organization @directory | mutation-guard | — | — | [node_modules/@open-mercato/core/src/modules/directory/api/organization-branding/route.ts:208](../../../node_modules/@open-mercato/core/src/modules/directory/api/organization-branding/route.ts#L208) |

## Incoming installed contributions

| Contributor | Kind | Target | Resolution | Activation | Contribution · Source |
|---|---|---|---|---|---|
| customer_accounts | response-enricher | entity:directory:organization @directory | capability-only | — | customer_accounts.domain-status:directory:organization · [node_modules/@open-mercato/core/src/modules/customer_accounts/data/enrichers.ts](../../../node_modules/@open-mercato/core/src/modules/customer_accounts/data/enrichers.ts) |

## Contribution resolutions

| Contribution | Target | Resolution | Activations | Source |
|---|---|---|---|---|
| directory:invalidate-org-scope-cache | wildcard:directory.organization.* | wildcard | — | [node_modules/@open-mercato/core/src/modules/directory/subscribers/invalidateOrgScopeCache.ts](../../../node_modules/@open-mercato/core/src/modules/directory/subscribers/invalidateOrgScopeCache.ts) |

## UMES diagnostics

- unbound-helper: data-table:directory.organizations.list:empty-state
- unbound-helper: data-table:directory.tenants.list:empty-state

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
| acl | `overrides.acl.features["directory.organizations.manage"]` | disable-replace | aclFeatures:directory.organizations.manage | [node_modules/@open-mercato/core/src/modules/directory/acl.ts](../../../node_modules/@open-mercato/core/src/modules/directory/acl.ts) |
| acl | `overrides.acl.features["directory.organizations.view"]` | disable-replace | aclFeatures:directory.organizations.view | [node_modules/@open-mercato/core/src/modules/directory/acl.ts](../../../node_modules/@open-mercato/core/src/modules/directory/acl.ts) |
| acl | `overrides.acl.features["directory.tenants.manage"]` | disable-replace | aclFeatures:directory.tenants.manage | [node_modules/@open-mercato/core/src/modules/directory/acl.ts](../../../node_modules/@open-mercato/core/src/modules/directory/acl.ts) |
| acl | `overrides.acl.features["directory.tenants.view"]` | disable-replace | aclFeatures:directory.tenants.view | [node_modules/@open-mercato/core/src/modules/directory/acl.ts](../../../node_modules/@open-mercato/core/src/modules/directory/acl.ts) |
| events | `overrides.events.subscribers["directory:invalidate-org-scope-cache"]` | disable-replace | extensionSurfaces.contributions:directory:invalidate-org-scope-cache | [node_modules/@open-mercato/core/src/modules/directory/subscribers/invalidateOrgScopeCache.ts](../../../node_modules/@open-mercato/core/src/modules/directory/subscribers/invalidateOrgScopeCache.ts) |
| routes | `overrides.routes.pages["backend:/backend/directory/branding"]` | disable-replace | backendPages:/backend/directory/branding | [node_modules/@open-mercato/core/src/modules/directory/backend/directory/branding/page.tsx](../../../node_modules/@open-mercato/core/src/modules/directory/backend/directory/branding/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/directory/organizations"]` | disable-replace | backendPages:/backend/directory/organizations | [node_modules/@open-mercato/core/src/modules/directory/backend/directory/organizations/page.tsx](../../../node_modules/@open-mercato/core/src/modules/directory/backend/directory/organizations/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/directory/organizations/[id]/edit"]` | disable-replace | backendPages:/backend/directory/organizations/[id]/edit | [node_modules/@open-mercato/core/src/modules/directory/backend/directory/organizations/[id]/edit/page.tsx](../../../node_modules/@open-mercato/core/src/modules/directory/backend/directory/organizations/[id]/edit/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/directory/organizations/create"]` | disable-replace | backendPages:/backend/directory/organizations/create | [node_modules/@open-mercato/core/src/modules/directory/backend/directory/organizations/create/page.tsx](../../../node_modules/@open-mercato/core/src/modules/directory/backend/directory/organizations/create/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/directory/tenants"]` | disable-replace | backendPages:/backend/directory/tenants | [node_modules/@open-mercato/core/src/modules/directory/backend/directory/tenants/page.tsx](../../../node_modules/@open-mercato/core/src/modules/directory/backend/directory/tenants/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/directory/tenants/[id]/edit"]` | disable-replace | backendPages:/backend/directory/tenants/[id]/edit | [node_modules/@open-mercato/core/src/modules/directory/backend/directory/tenants/[id]/edit/page.tsx](../../../node_modules/@open-mercato/core/src/modules/directory/backend/directory/tenants/[id]/edit/page.tsx) |
| routes | `overrides.routes.pages["backend:/backend/directory/tenants/create"]` | disable-replace | backendPages:/backend/directory/tenants/create | [node_modules/@open-mercato/core/src/modules/directory/backend/directory/tenants/create/page.tsx](../../../node_modules/@open-mercato/core/src/modules/directory/backend/directory/tenants/create/page.tsx) |
| setup | `overrides.setup.defaultRoleFeatures` | replace | ownedContracts.setup:directory:setup | [node_modules/@open-mercato/core/src/modules/directory/setup.ts:40](../../../node_modules/@open-mercato/core/src/modules/directory/setup.ts#L40) |
| setup | `overrides.setup.seedDefaults` | replace | ownedContracts.setup:directory:setup | [node_modules/@open-mercato/core/src/modules/directory/setup.ts:40](../../../node_modules/@open-mercato/core/src/modules/directory/setup.ts#L40) |

## Owned contract — module metadata

| ID | Metadata | Source |
|---|---|---|
| directory | name=directory; version=0.1.0 | [node_modules/@open-mercato/core/src/modules/directory/index.ts:3](../../../node_modules/@open-mercato/core/src/modules/directory/index.ts#L3) |

## Domain commands

| ID | Metadata | Source |
|---|---|---|
| directory.organizations.create | — | [node_modules/@open-mercato/core/src/modules/directory/commands/organizations.ts](../../../node_modules/@open-mercato/core/src/modules/directory/commands/organizations.ts) |
| directory.organizations.delete | — | [node_modules/@open-mercato/core/src/modules/directory/commands/organizations.ts](../../../node_modules/@open-mercato/core/src/modules/directory/commands/organizations.ts) |
| directory.organizations.update | — | [node_modules/@open-mercato/core/src/modules/directory/commands/organizations.ts](../../../node_modules/@open-mercato/core/src/modules/directory/commands/organizations.ts) |
| directory.tenants.create | — | [node_modules/@open-mercato/core/src/modules/directory/commands/tenants.ts](../../../node_modules/@open-mercato/core/src/modules/directory/commands/tenants.ts) |
| directory.tenants.delete | — | [node_modules/@open-mercato/core/src/modules/directory/commands/tenants.ts](../../../node_modules/@open-mercato/core/src/modules/directory/commands/tenants.ts) |
| directory.tenants.update | — | [node_modules/@open-mercato/core/src/modules/directory/commands/tenants.ts](../../../node_modules/@open-mercato/core/src/modules/directory/commands/tenants.ts) |

## Setup

| ID | Metadata | Source |
|---|---|---|
| directory:setup | hooks=seedDefaults; roles=admin, superadmin | [node_modules/@open-mercato/core/src/modules/directory/setup.ts:40](../../../node_modules/@open-mercato/core/src/modules/directory/setup.ts#L40) |
