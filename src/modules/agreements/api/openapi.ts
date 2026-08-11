import { z, type ZodTypeAny } from 'zod'
import type { OpenApiRouteDoc } from '@open-mercato/shared/lib/openapi'
import {
  createCrudOpenApiFactory,
  createPagedListResponseSchema as createSharedPagedListResponseSchema,
  type CrudOpenApiOptions,
} from '@open-mercato/shared/lib/openapi/crud'

export const agreementsTag = 'Agreements'

export const agreementsErrorSchema = z.object({
  error: z.string(),
}).passthrough()

export const agreementsOkSchema = z.object({
  ok: z.literal(true),
})

export const agreementsCreatedSchema = z.object({
  id: z.string().uuid(),
})

export function createAgreementsPagedListResponseSchema(itemSchema: ZodTypeAny) {
  return createSharedPagedListResponseSchema(itemSchema, { paginationMetaOptional: true })
}

const buildAgreementsCrudOpenApi = createCrudOpenApiFactory({
  defaultTag: agreementsTag,
  defaultCreateResponseSchema: agreementsCreatedSchema,
  defaultOkResponseSchema: agreementsOkSchema,
  makeListDescription: ({ pluralLower }) =>
    `Returns a paginated collection of ${pluralLower} in the current tenant scope.`,
})

export function createAgreementsCrudOpenApi(options: CrudOpenApiOptions): OpenApiRouteDoc {
  return buildAgreementsCrudOpenApi(options)
}
