# dashboards — module facts (generated, do not edit)
<!-- generated from @open-mercato/core 0.6.8-canary.320.1.bf889f49e4; core 0.6.8-canary.320.1.bf889f49e4 — R1 staleness stamp -->
Source root: node_modules/@open-mercato/core/src/modules/dashboards

## Entities

| Entity ID | Class | Table | Editable | CustomFields | Source |
|---|---|---|---|---|---|
| dashboards:dashboard_layout | DashboardLayout | dashboard_layouts | yes | no | [node_modules/@open-mercato/core/src/modules/dashboards/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/data/entities.ts) |
| dashboards:dashboard_role_widgets | DashboardRoleWidgets | dashboard_role_widgets | yes | no | [node_modules/@open-mercato/core/src/modules/dashboards/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/data/entities.ts) |
| dashboards:dashboard_user_widgets | DashboardUserWidgets | dashboard_user_widgets | yes | no | [node_modules/@open-mercato/core/src/modules/dashboards/data/entities.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/data/entities.ts) |

## Events  (0)

_none_

## ACL features  (4)

| Feature | Source |
|---|---|
| dashboards.view | [node_modules/@open-mercato/core/src/modules/dashboards/acl.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/acl.ts) |
| dashboards.configure | [node_modules/@open-mercato/core/src/modules/dashboards/acl.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/acl.ts) |
| dashboards.admin.assign-widgets | [node_modules/@open-mercato/core/src/modules/dashboards/acl.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/acl.ts) |
| analytics.view | [node_modules/@open-mercato/core/src/modules/dashboards/acl.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/acl.ts) |

## API routes

_none_

## Backend pages

_none_

## Frontend pages

_none_

## DI service tokens

| Token | Source |
|---|---|
| analyticsRegistry | [node_modules/@open-mercato/core/src/modules/dashboards/di.ts:7](../../../node_modules/@open-mercato/core/src/modules/dashboards/di.ts#L7) |

## Search entities

_none_

## Host extension points

- Entity IDs: _none_
- Table IDs: _none_

## UMES hosts

| ID / pattern | Family | Supports | Context | Stability | Source |
|---|---|---|---|---|---|
| dashboards:dashboard_layout | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:dashboards:dashboard_layout |
| dashboards:dashboard_role_widgets | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:dashboards:dashboard_role_widgets |
| dashboards:dashboard_user_widgets | entity | response-enricher, query-enricher, mutation-guard, entity-extension | tenant-and-organization | STABLE | entities:dashboards:dashboard_user_widgets |
| dashboards.layout | entity | response-enricher, query-enricher, mutation-guard | tenant-and-organization | STABLE | [node_modules/@open-mercato/core/src/modules/dashboards/api/layout/[itemId]/route.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/api/layout/[itemId]/route.ts) |
| dashboards.roleWidgets | entity | response-enricher, query-enricher, mutation-guard | tenant-and-organization | STABLE | [node_modules/@open-mercato/core/src/modules/dashboards/api/roles/widgets/route.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/api/roles/widgets/route.ts) |
| dashboards.userWidgets | entity | response-enricher, query-enricher, mutation-guard | tenant-and-organization | STABLE | [node_modules/@open-mercato/core/src/modules/dashboards/api/users/widgets/route.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/api/users/widgets/route.ts) |

## UMES contributions

| ID | Kind | Target | Phase / operations | Contract | Resolution | Source |
|---|---|---|---|---|---|---|
| dashboards:invalidate-widget-data-on-currency-change | subscriber | currencies.currency.* | before-or-after | event=currencies.currency.*; persistent=false; subscriberId=dashboards:invalidate-widget-data-on-currency-change; sync=true | pattern | [node_modules/@open-mercato/core/src/modules/dashboards/subscribers/invalidateWidgetDataCache.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/subscribers/invalidateWidgetDataCache.ts) |
| dashboard:dashboards.analytics.aovKpi | widget | dashboard:dashboards.analytics.aovKpi | — | executionGuard=both; payload=dashboard; registryKey=dashboards.analytics.aovKpi | framework | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/aov-kpi/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/aov-kpi/widget.ts) |
| dashboard:dashboards.analytics.newCustomersKpi | widget | dashboard:dashboards.analytics.newCustomersKpi | — | executionGuard=both; payload=dashboard; registryKey=dashboards.analytics.newCustomersKpi | framework | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/new-customers-kpi/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/new-customers-kpi/widget.ts) |
| dashboard:dashboards.analytics.ordersByStatus | widget | dashboard:dashboards.analytics.ordersByStatus | — | executionGuard=both; payload=dashboard; registryKey=dashboards.analytics.ordersByStatus | framework | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/orders-by-status/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/orders-by-status/widget.ts) |
| dashboard:dashboards.analytics.ordersKpi | widget | dashboard:dashboards.analytics.ordersKpi | — | executionGuard=both; payload=dashboard; registryKey=dashboards.analytics.ordersKpi | framework | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/orders-kpi/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/orders-kpi/widget.ts) |
| dashboard:dashboards.analytics.pipelineSummary | widget | dashboard:dashboards.analytics.pipelineSummary | — | executionGuard=both; payload=dashboard; registryKey=dashboards.analytics.pipelineSummary | framework | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/pipeline-summary/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/pipeline-summary/widget.ts) |
| dashboard:dashboards.analytics.revenueKpi | widget | dashboard:dashboards.analytics.revenueKpi | — | executionGuard=both; payload=dashboard; registryKey=dashboards.analytics.revenueKpi | framework | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/revenue-kpi/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/revenue-kpi/widget.ts) |
| dashboard:dashboards.analytics.revenueTrend | widget | dashboard:dashboards.analytics.revenueTrend | — | executionGuard=both; payload=dashboard; registryKey=dashboards.analytics.revenueTrend | framework | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/revenue-trend/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/revenue-trend/widget.ts) |
| dashboard:dashboards.analytics.salesByRegion | widget | dashboard:dashboards.analytics.salesByRegion | — | executionGuard=both; payload=dashboard; registryKey=dashboards.analytics.salesByRegion | framework | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/sales-by-region/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/sales-by-region/widget.ts) |
| dashboard:dashboards.analytics.topCustomers | widget | dashboard:dashboards.analytics.topCustomers | — | executionGuard=both; payload=dashboard; registryKey=dashboards.analytics.topCustomers | framework | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/top-customers/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/top-customers/widget.ts) |
| dashboard:dashboards.analytics.topProducts | widget | dashboard:dashboards.analytics.topProducts | — | executionGuard=both; payload=dashboard; registryKey=dashboards.analytics.topProducts | framework | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/top-products/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/top-products/widget.ts) |

## Active extension bindings

| Activation | Kind | Host | Contribution kinds | Phases | Bridge | Source |
|---|---|---|---|---|---|---|
| api-route:dashboards/widgets/data:POST:api-interceptor-bridge | api-interceptor-bridge | api-route:dashboards/widgets/data POST @dashboards | api-interceptor | before | apiRoutes:/dashboards/widgets/data | [node_modules/@open-mercato/core/src/modules/dashboards/api/widgets/data/route.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/api/widgets/data/route.ts) |
| entity:dashboards.layout:mutation-guard | mutation-guard | entity:dashboards.layout @dashboards | mutation-guard | — | — | [node_modules/@open-mercato/core/src/modules/dashboards/api/layout/[itemId]/route.ts:66](../../../node_modules/@open-mercato/core/src/modules/dashboards/api/layout/[itemId]/route.ts#L66) |
| entity:dashboards.roleWidgets:mutation-guard | mutation-guard | entity:dashboards.roleWidgets @dashboards | mutation-guard | — | — | [node_modules/@open-mercato/core/src/modules/dashboards/api/roles/widgets/route.ts:153](../../../node_modules/@open-mercato/core/src/modules/dashboards/api/roles/widgets/route.ts#L153) |
| entity:dashboards.userWidgets:mutation-guard | mutation-guard | entity:dashboards.userWidgets @dashboards | mutation-guard | — | — | [node_modules/@open-mercato/core/src/modules/dashboards/api/users/widgets/route.ts:153](../../../node_modules/@open-mercato/core/src/modules/dashboards/api/users/widgets/route.ts#L153) |
| widget-spot:dashboard:dashboards.analytics.aovKpi:dashboard-host-consumer | dashboard-host-consumer | widget-spot:dashboard:dashboards.analytics.aovKpi @framework | widget | — | hosts:framework.dashboard | packages/ui/src |
| widget-spot:dashboard:dashboards.analytics.newCustomersKpi:dashboard-host-consumer | dashboard-host-consumer | widget-spot:dashboard:dashboards.analytics.newCustomersKpi @framework | widget | — | hosts:framework.dashboard | packages/ui/src |
| widget-spot:dashboard:dashboards.analytics.ordersByStatus:dashboard-host-consumer | dashboard-host-consumer | widget-spot:dashboard:dashboards.analytics.ordersByStatus @framework | widget | — | hosts:framework.dashboard | packages/ui/src |
| widget-spot:dashboard:dashboards.analytics.ordersKpi:dashboard-host-consumer | dashboard-host-consumer | widget-spot:dashboard:dashboards.analytics.ordersKpi @framework | widget | — | hosts:framework.dashboard | packages/ui/src |
| widget-spot:dashboard:dashboards.analytics.pipelineSummary:dashboard-host-consumer | dashboard-host-consumer | widget-spot:dashboard:dashboards.analytics.pipelineSummary @framework | widget | — | hosts:framework.dashboard | packages/ui/src |
| widget-spot:dashboard:dashboards.analytics.revenueKpi:dashboard-host-consumer | dashboard-host-consumer | widget-spot:dashboard:dashboards.analytics.revenueKpi @framework | widget | — | hosts:framework.dashboard | packages/ui/src |
| widget-spot:dashboard:dashboards.analytics.revenueTrend:dashboard-host-consumer | dashboard-host-consumer | widget-spot:dashboard:dashboards.analytics.revenueTrend @framework | widget | — | hosts:framework.dashboard | packages/ui/src |
| widget-spot:dashboard:dashboards.analytics.salesByRegion:dashboard-host-consumer | dashboard-host-consumer | widget-spot:dashboard:dashboards.analytics.salesByRegion @framework | widget | — | hosts:framework.dashboard | packages/ui/src |
| widget-spot:dashboard:dashboards.analytics.topCustomers:dashboard-host-consumer | dashboard-host-consumer | widget-spot:dashboard:dashboards.analytics.topCustomers @framework | widget | — | hosts:framework.dashboard | packages/ui/src |
| widget-spot:dashboard:dashboards.analytics.topProducts:dashboard-host-consumer | dashboard-host-consumer | widget-spot:dashboard:dashboards.analytics.topProducts @framework | widget | — | hosts:framework.dashboard | packages/ui/src |

## Incoming installed contributions

| Contributor | Kind | Target | Resolution | Activation | Contribution · Source |
|---|---|---|---|---|---|
| staff | api-interceptor | api-route:dashboards/widgets/data @dashboards | bound | api-route:dashboards/widgets/data:POST:api-interceptor-bridge | staff.timesheets.self-scope-widget-data · [node_modules/@open-mercato/core/src/modules/staff/api/interceptors.ts](../../../node_modules/@open-mercato/core/src/modules/staff/api/interceptors.ts) |

## Contribution resolutions

| Contribution | Target | Resolution | Activations | Source |
|---|---|---|---|---|
| dashboard:dashboards.analytics.aovKpi | widget-spot:dashboard:dashboards.analytics.aovKpi | bound | widget-spot:dashboard:dashboards.analytics.aovKpi:dashboard-host-consumer | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/aov-kpi/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/aov-kpi/widget.ts) |
| dashboard:dashboards.analytics.newCustomersKpi | widget-spot:dashboard:dashboards.analytics.newCustomersKpi | bound | widget-spot:dashboard:dashboards.analytics.newCustomersKpi:dashboard-host-consumer | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/new-customers-kpi/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/new-customers-kpi/widget.ts) |
| dashboard:dashboards.analytics.ordersByStatus | widget-spot:dashboard:dashboards.analytics.ordersByStatus | bound | widget-spot:dashboard:dashboards.analytics.ordersByStatus:dashboard-host-consumer | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/orders-by-status/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/orders-by-status/widget.ts) |
| dashboard:dashboards.analytics.ordersKpi | widget-spot:dashboard:dashboards.analytics.ordersKpi | bound | widget-spot:dashboard:dashboards.analytics.ordersKpi:dashboard-host-consumer | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/orders-kpi/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/orders-kpi/widget.ts) |
| dashboard:dashboards.analytics.pipelineSummary | widget-spot:dashboard:dashboards.analytics.pipelineSummary | bound | widget-spot:dashboard:dashboards.analytics.pipelineSummary:dashboard-host-consumer | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/pipeline-summary/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/pipeline-summary/widget.ts) |
| dashboard:dashboards.analytics.revenueKpi | widget-spot:dashboard:dashboards.analytics.revenueKpi | bound | widget-spot:dashboard:dashboards.analytics.revenueKpi:dashboard-host-consumer | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/revenue-kpi/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/revenue-kpi/widget.ts) |
| dashboard:dashboards.analytics.revenueTrend | widget-spot:dashboard:dashboards.analytics.revenueTrend | bound | widget-spot:dashboard:dashboards.analytics.revenueTrend:dashboard-host-consumer | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/revenue-trend/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/revenue-trend/widget.ts) |
| dashboard:dashboards.analytics.salesByRegion | widget-spot:dashboard:dashboards.analytics.salesByRegion | bound | widget-spot:dashboard:dashboards.analytics.salesByRegion:dashboard-host-consumer | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/sales-by-region/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/sales-by-region/widget.ts) |
| dashboard:dashboards.analytics.topCustomers | widget-spot:dashboard:dashboards.analytics.topCustomers | bound | widget-spot:dashboard:dashboards.analytics.topCustomers:dashboard-host-consumer | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/top-customers/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/top-customers/widget.ts) |
| dashboard:dashboards.analytics.topProducts | widget-spot:dashboard:dashboards.analytics.topProducts | bound | widget-spot:dashboard:dashboards.analytics.topProducts:dashboard-host-consumer | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/top-products/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/top-products/widget.ts) |
| dashboards:invalidate-widget-data-on-currency-change | wildcard:currencies.currency.* | wildcard | — | [node_modules/@open-mercato/core/src/modules/dashboards/subscribers/invalidateWidgetDataCache.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/subscribers/invalidateWidgetDataCache.ts) |



## Notifications

_none_

## CLI commands

| ID / path | Source |
|---|---|
| seed-defaults | [node_modules/@open-mercato/core/src/modules/dashboards/cli.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/cli.ts) |
| enable-analytics-widgets | [node_modules/@open-mercato/core/src/modules/dashboards/cli.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/cli.ts) |
| seed-analytics | [node_modules/@open-mercato/core/src/modules/dashboards/cli.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/cli.ts) |
| debug-analytics | [node_modules/@open-mercato/core/src/modules/dashboards/cli.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/cli.ts) |

## AI tools / MCP capabilities

_none_

## AI agents

_none_

## Exact override targets

| Domain | Path / key | Supported modes | Referenced fact | Source |
|---|---|---|---|---|
| acl | `overrides.acl.features["analytics.view"]` | disable-replace | aclFeatures:analytics.view | [node_modules/@open-mercato/core/src/modules/dashboards/acl.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/acl.ts) |
| acl | `overrides.acl.features["dashboards.admin.assign-widgets"]` | disable-replace | aclFeatures:dashboards.admin.assign-widgets | [node_modules/@open-mercato/core/src/modules/dashboards/acl.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/acl.ts) |
| acl | `overrides.acl.features["dashboards.configure"]` | disable-replace | aclFeatures:dashboards.configure | [node_modules/@open-mercato/core/src/modules/dashboards/acl.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/acl.ts) |
| acl | `overrides.acl.features["dashboards.view"]` | disable-replace | aclFeatures:dashboards.view | [node_modules/@open-mercato/core/src/modules/dashboards/acl.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/acl.ts) |
| cli | `overrides.cli["debug-analytics"]` | disable-replace | cliCommands:debug-analytics | [node_modules/@open-mercato/core/src/modules/dashboards/cli.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/cli.ts) |
| cli | `overrides.cli["enable-analytics-widgets"]` | disable-replace | cliCommands:enable-analytics-widgets | [node_modules/@open-mercato/core/src/modules/dashboards/cli.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/cli.ts) |
| cli | `overrides.cli["seed-analytics"]` | disable-replace | cliCommands:seed-analytics | [node_modules/@open-mercato/core/src/modules/dashboards/cli.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/cli.ts) |
| cli | `overrides.cli["seed-defaults"]` | disable-replace | cliCommands:seed-defaults | [node_modules/@open-mercato/core/src/modules/dashboards/cli.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/cli.ts) |
| di | `overrides.di["analyticsRegistry"]` | disable-replace | ownedContracts.di-registration:analyticsRegistry | [node_modules/@open-mercato/core/src/modules/dashboards/di.ts:7](../../../node_modules/@open-mercato/core/src/modules/dashboards/di.ts#L7) |
| events | `overrides.events.subscribers["dashboards:invalidate-widget-data-on-currency-change"]` | disable-replace | extensionSurfaces.contributions:dashboards:invalidate-widget-data-on-currency-change | [node_modules/@open-mercato/core/src/modules/dashboards/subscribers/invalidateWidgetDataCache.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/subscribers/invalidateWidgetDataCache.ts) |
| setup | `overrides.setup.defaultRoleFeatures` | replace | ownedContracts.setup:dashboards:setup | [node_modules/@open-mercato/core/src/modules/dashboards/setup.ts:5](../../../node_modules/@open-mercato/core/src/modules/dashboards/setup.ts#L5) |
| setup | `overrides.setup.onTenantCreated` | replace | ownedContracts.setup:dashboards:setup | [node_modules/@open-mercato/core/src/modules/dashboards/setup.ts:5](../../../node_modules/@open-mercato/core/src/modules/dashboards/setup.ts#L5) |
| setup | `overrides.setup.seedDefaults` | replace | ownedContracts.setup:dashboards:setup | [node_modules/@open-mercato/core/src/modules/dashboards/setup.ts:5](../../../node_modules/@open-mercato/core/src/modules/dashboards/setup.ts#L5) |
| widgets | `overrides.widgets.dashboard["dashboards.analytics.aovKpi"]` | disable-replace | extensionSurfaces.contributions:dashboard:dashboards.analytics.aovKpi | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/aov-kpi/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/aov-kpi/widget.ts) |
| widgets | `overrides.widgets.dashboard["dashboards.analytics.newCustomersKpi"]` | disable-replace | extensionSurfaces.contributions:dashboard:dashboards.analytics.newCustomersKpi | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/new-customers-kpi/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/new-customers-kpi/widget.ts) |
| widgets | `overrides.widgets.dashboard["dashboards.analytics.ordersByStatus"]` | disable-replace | extensionSurfaces.contributions:dashboard:dashboards.analytics.ordersByStatus | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/orders-by-status/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/orders-by-status/widget.ts) |
| widgets | `overrides.widgets.dashboard["dashboards.analytics.ordersKpi"]` | disable-replace | extensionSurfaces.contributions:dashboard:dashboards.analytics.ordersKpi | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/orders-kpi/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/orders-kpi/widget.ts) |
| widgets | `overrides.widgets.dashboard["dashboards.analytics.pipelineSummary"]` | disable-replace | extensionSurfaces.contributions:dashboard:dashboards.analytics.pipelineSummary | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/pipeline-summary/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/pipeline-summary/widget.ts) |
| widgets | `overrides.widgets.dashboard["dashboards.analytics.revenueKpi"]` | disable-replace | extensionSurfaces.contributions:dashboard:dashboards.analytics.revenueKpi | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/revenue-kpi/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/revenue-kpi/widget.ts) |
| widgets | `overrides.widgets.dashboard["dashboards.analytics.revenueTrend"]` | disable-replace | extensionSurfaces.contributions:dashboard:dashboards.analytics.revenueTrend | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/revenue-trend/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/revenue-trend/widget.ts) |
| widgets | `overrides.widgets.dashboard["dashboards.analytics.salesByRegion"]` | disable-replace | extensionSurfaces.contributions:dashboard:dashboards.analytics.salesByRegion | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/sales-by-region/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/sales-by-region/widget.ts) |
| widgets | `overrides.widgets.dashboard["dashboards.analytics.topCustomers"]` | disable-replace | extensionSurfaces.contributions:dashboard:dashboards.analytics.topCustomers | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/top-customers/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/top-customers/widget.ts) |
| widgets | `overrides.widgets.dashboard["dashboards.analytics.topProducts"]` | disable-replace | extensionSurfaces.contributions:dashboard:dashboards.analytics.topProducts | [node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/top-products/widget.ts](../../../node_modules/@open-mercato/core/src/modules/dashboards/widgets/dashboard/top-products/widget.ts) |

## Owned contract — module metadata

| ID | Metadata | Source |
|---|---|---|
| dashboards | name=dashboards; version=0.1.0 | [node_modules/@open-mercato/core/src/modules/dashboards/index.ts:3](../../../node_modules/@open-mercato/core/src/modules/dashboards/index.ts#L3) |

## Setup

| ID | Metadata | Source |
|---|---|---|
| dashboards:setup | hooks=onTenantCreated, seedDefaults; roles=admin, employee | [node_modules/@open-mercato/core/src/modules/dashboards/setup.ts:5](../../../node_modules/@open-mercato/core/src/modules/dashboards/setup.ts#L5) |

## DI registrations (rich)

| Token | Kind | Lifetime | Injection | Provider | Source |
|---|---|---|---|---|---|
| analyticsRegistry | function | singleton | — | — | [node_modules/@open-mercato/core/src/modules/dashboards/di.ts:7](../../../node_modules/@open-mercato/core/src/modules/dashboards/di.ts#L7) |
