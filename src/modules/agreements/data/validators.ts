import { z } from 'zod'

export const agreementStatusSchema = z.enum(['draft', 'published', 'archived'])

export const agreementBodyHtmlSchema = z.string().max(200_000).nullable()

export const agreementCreateSchema = z.object({
  title: z.string().min(1).max(200),
  description: z.string().max(2000).nullable().optional(),
  bodyHtml: agreementBodyHtmlSchema.optional(),
})

export const agreementUpdateSchema = z.object({
  id: z.string().uuid(),
  title: z.string().min(1).max(200).optional(),
  description: z.string().max(2000).nullable().optional(),
  bodyHtml: agreementBodyHtmlSchema.optional(),
  /** Optional expected `updated_at` for command-level optimistic locking. */
  expected_updated_at: z.string().min(1).optional(),
})

export const agreementListSchema = z.object({
  id: z.string().uuid().optional(),
  status: agreementStatusSchema.optional(),
  title: z.string().optional(),
  page: z.coerce.number().min(1).default(1),
  pageSize: z.coerce.number().min(1).max(100).default(50),
  sortField: z.enum(['title', 'status', 'created_at', 'updated_at']).optional().default('updated_at'),
  sortDir: z.enum(['asc', 'desc']).optional().default('desc'),
})

export const agreementPublishSchema = z.object({
  id: z.string().uuid(),
  expected_updated_at: z.string().min(1).optional(),
})

export type AgreementCreateInput = z.infer<typeof agreementCreateSchema>
export type AgreementUpdateInput = z.infer<typeof agreementUpdateSchema>
export type AgreementListQuery = z.infer<typeof agreementListSchema>
export type AgreementPublishInput = z.infer<typeof agreementPublishSchema>
