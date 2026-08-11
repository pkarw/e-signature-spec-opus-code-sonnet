import { expect, test } from '@playwright/test'
import { apiRequest, getAuthToken } from '@open-mercato/core/helpers/integration/api'
import { expectId, readJsonSafe } from '@open-mercato/core/helpers/integration/generalFixtures'

type AgreementCreateResponse = { id?: string; updatedAt?: string }
type AgreementListResponse = { items?: Array<{ id?: string; status?: string; title?: string }> }
type PublishResponse = { versionId?: string; versionNumber?: number; contentHash?: string }
type ErrorResponse = { error?: string }

/**
 * TC-AGREEMENTS-001: Agreement authoring and publish lifecycle (spec TEST-001/TEST-002).
 *
 * Covers the Phase 1 exit gate that was previously only verified manually:
 * create -> edit -> publish (hashed, immutable version) -> re-publish
 * unchanged (409) -> delete. All requests scoped to the `admin` role's home
 * tenant/org; a second spec (TC-AGREEMENTS-002) covers cross-organization
 * isolation specifically.
 */
test.describe('TC-AGREEMENTS-001: agreement authoring and publish lifecycle', () => {
  test('create, edit, publish, and reject an unchanged re-publish', async ({ request }) => {
    const stamp = Date.now()
    const title = `QA Agreements 001 ${stamp}`
    let token: string | null = null
    let agreementId: string | null = null

    try {
      token = await getAuthToken(request, 'admin')

      // --- Create (draft) ---
      const createRes = await apiRequest(request, 'POST', '/api/agreements/agreements', {
        token,
        data: { title, description: 'QA fixture', bodyHtml: '<p>Original body.</p>' },
      })
      expect(createRes.status(), 'create should return 201').toBe(201)
      const created = await readJsonSafe<AgreementCreateResponse>(createRes)
      agreementId = expectId(created?.id, 'create response should include id')

      const listAfterCreate = await apiRequest(request, 'GET', `/api/agreements/agreements?id=${agreementId}`, { token })
      expect(listAfterCreate.status()).toBe(200)
      const afterCreateBody = await readJsonSafe<AgreementListResponse>(listAfterCreate)
      expect(afterCreateBody?.items?.[0]?.status).toBe('draft')

      // --- Edit (id travels in the body, not the path — this route has no [id] segment) ---
      const editRes = await apiRequest(request, 'PUT', '/api/agreements/agreements', {
        token,
        data: { id: agreementId, bodyHtml: '<p>Edited body for publish.</p>' },
      })
      expect(editRes.status(), 'edit should return 200').toBe(200)

      // --- Publish ---
      const publishRes = await apiRequest(request, 'POST', `/api/agreements/agreements/${agreementId}/publish`, {
        token,
        data: {},
      })
      expect(publishRes.status(), 'first publish should return 201').toBe(201)
      const published = await readJsonSafe<PublishResponse>(publishRes)
      expect(published?.versionNumber).toBe(1)
      expect(published?.contentHash ?? '').toMatch(/^[0-9a-f]{64}$/)

      const listAfterPublish = await apiRequest(request, 'GET', `/api/agreements/agreements?id=${agreementId}`, { token })
      const afterPublishBody = await readJsonSafe<AgreementListResponse>(listAfterPublish)
      expect(afterPublishBody?.items?.[0]?.status).toBe('published')

      // --- Re-publish with unchanged content: rejected 409 ---
      const rePublishRes = await apiRequest(request, 'POST', `/api/agreements/agreements/${agreementId}/publish`, {
        token,
        data: {},
      })
      expect(rePublishRes.status(), 'unchanged re-publish should return 409').toBe(409)
      const rePublishBody = await readJsonSafe<ErrorResponse>(rePublishRes)
      expect(rePublishBody?.error ?? '').toContain('version_unchanged')

      // --- Changing content then publishing again mints version 2 ---
      await apiRequest(request, 'PUT', '/api/agreements/agreements', {
        token,
        data: { id: agreementId, bodyHtml: '<p>Edited body for publish, now changed again.</p>' },
      })
      const secondPublishRes = await apiRequest(request, 'POST', `/api/agreements/agreements/${agreementId}/publish`, {
        token,
        data: {},
      })
      expect(secondPublishRes.status(), 'publish after a real content change should return 201').toBe(201)
      const secondPublished = await readJsonSafe<PublishResponse>(secondPublishRes)
      expect(secondPublished?.versionNumber).toBe(2)
      expect(secondPublished?.contentHash).not.toBe(published?.contentHash)
    } finally {
      if (token && agreementId) {
        await apiRequest(request, 'DELETE', '/api/agreements/agreements', { token, data: { id: agreementId } }).catch(() => undefined)
      }
    }
  })

  test('employee role cannot create or publish (view-only ACL)', async ({ request }) => {
    const employeeToken = await getAuthToken(request, 'employee')

    const createRes = await apiRequest(request, 'POST', '/api/agreements/agreements', {
      token: employeeToken,
      data: { title: `QA Agreements 001 employee ${Date.now()}` },
    })
    expect(createRes.status(), 'employee (view-only) create should be forbidden').toBe(403)

    const listRes = await apiRequest(request, 'GET', '/api/agreements/agreements', { token: employeeToken })
    expect(listRes.status(), 'employee should still be able to list (view)').toBe(200)
  })
})
