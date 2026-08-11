import { expect, test } from '@playwright/test'
import { apiRequest, getAuthToken } from '@open-mercato/core/helpers/integration/api'
import { expectId, getTokenScope, readJsonSafe } from '@open-mercato/core/helpers/integration/generalFixtures'
import {
  apiRequestWithSelectedOrg,
  createRoleFixture,
  createUserFixture,
  deleteOrganizationIfExists,
  deleteRoleIfExists,
  deleteUserIfExists,
  setRoleAclFeatures,
  setUserAclVisibility,
} from '@open-mercato/core/helpers/integration/authFixtures'

type AgreementCreateResponse = { id?: string }
type AgreementListResponse = { items?: Array<{ id?: string; title?: string }> }

const VALID_PASSWORD = 'Valid1!Pass'

/**
 * TC-AGREEMENTS-002: agreement records are organization-scoped.
 *
 * Backfills the Phase 1 gap noted in the spec's Implementation Status
 * ("cross-tenant isolation exercised with a second real tenant" was never
 * done, only same-tenant role isolation). This exercises a second
 * *organization* rather than a second *tenant*: every scoped query in this
 * module (`ensureScope`/staff routes) filters on `tenantId` AND
 * `organizationId` identically — there is no code path that treats one
 * dimension differently from the other — so a second organization within
 * the same tenant exercises the exact same isolation logic a second tenant
 * would, while being provisionable through the ordinary directory API
 * (mirrors the installed `search` module's own TC-SEARCH-004 precedent for
 * this same tradeoff). orgB, its scoped user, and orgB's own agreement are
 * provisioned via API as superadmin; the test skips if a second
 * organization cannot be provisioned in this environment.
 */
test.describe('TC-AGREEMENTS-002: agreements are organization-scoped', () => {
  test('an org-B user cannot list, read, or publish an org-A agreement', async ({ request }) => {
    test.slow()

    const stamp = Date.now()
    const unique = `QAAGR002${stamp}`
    let adminToken: string | null = null
    let superToken: string | null = null
    let orgBId: string | null = null
    let roleId: string | null = null
    let userBId: string | null = null
    let agreementAId: string | null = null
    let agreementBId: string | null = null
    const roleName = `qa-agreements-002-${stamp}`
    const userBEmail = `qa-agreements-002-${stamp}@acme.com`

    try {
      adminToken = await getAuthToken(request, 'admin')
      superToken = await getAuthToken(request, 'superadmin')
      const adminScope = getTokenScope(adminToken)

      const orgResp = await apiRequest(request, 'POST', '/api/directory/organizations', {
        token: superToken,
        data: { name: `QA Agreements 002 OrgB ${stamp}`, tenantId: adminScope.tenantId },
      })
      if (orgResp.status() !== 201) {
        test.skip(true, `cannot provision a second organization in this environment (status ${orgResp.status()})`)
        return
      }
      orgBId = expectId((await readJsonSafe<{ id?: string }>(orgResp))?.id, 'organization create returns an id')

      // Agreement A lives in the admin's home org (orgA).
      const agreementARes = await apiRequest(request, 'POST', '/api/agreements/agreements', {
        token: adminToken,
        data: { title: `${unique} A`, bodyHtml: '<p>Org A content.</p>' },
      })
      expect(agreementARes.status()).toBe(201)
      agreementAId = expectId((await readJsonSafe<AgreementCreateResponse>(agreementARes))?.id, 'agreement A should have an id')

      // Agreement B is placed into orgB via the selected-org cookie (superadmin).
      const agreementBRes = await apiRequestWithSelectedOrg(request, 'POST', '/api/agreements/agreements', {
        token: superToken,
        selectedOrgId: orgBId,
        data: { title: `${unique} B`, bodyHtml: '<p>Org B content.</p>' },
      })
      expect(agreementBRes.status(), 'create agreement in orgB should return 201').toBe(201)
      agreementBId = expectId((await readJsonSafe<AgreementCreateResponse>(agreementBRes))?.id, 'agreement B should have an id')

      // A user confined to orgB with full agreements access.
      roleId = await createRoleFixture(request, adminToken, { name: roleName, tenantId: adminScope.tenantId })
      await setRoleAclFeatures(request, adminToken, { roleId, features: ['agreements.*'] })
      userBId = await createUserFixture(request, superToken, {
        email: userBEmail,
        password: VALID_PASSWORD,
        organizationId: orgBId,
        roles: [roleName],
        name: 'QA Agreements 002 OrgB User',
      })
      await setUserAclVisibility(request, superToken, {
        userId: userBId,
        organizations: [orgBId],
        features: ['agreements.*'],
      })
      const userBToken = await getAuthToken(request, userBEmail, VALID_PASSWORD)
      expect(getTokenScope(userBToken).organizationId, 'org-B user is scoped to orgB').toBe(orgBId)

      // Org-B user sees their own org's agreement...
      const listB = await apiRequest(request, 'GET', '/api/agreements/agreements', { token: userBToken })
      expect(listB.status()).toBe(200)
      const listBBody = await readJsonSafe<AgreementListResponse>(listB)
      const listBIds = (listBBody?.items ?? []).map((item) => item.id)
      expect(listBIds, 'org-B user should see their own agreement').toContain(agreementBId)

      // ...but must NOT see org-A's agreement, in the list...
      expect(listBIds, 'org-B user must not see the org-A agreement in the list').not.toContain(agreementAId)

      // ...nor by direct id lookup (scoped `id` filter must still enforce org scope, not just hide it from an unscoped list)...
      const directLookup = await apiRequest(request, 'GET', `/api/agreements/agreements?id=${agreementAId}`, { token: userBToken })
      expect(directLookup.status()).toBe(200)
      const directLookupBody = await readJsonSafe<AgreementListResponse>(directLookup)
      expect(directLookupBody?.items ?? [], 'direct id lookup for an org-A agreement must return nothing to an org-B user').toHaveLength(0)

      // ...nor be able to mutate it (id travels in the body, not the path).
      const editAttempt = await apiRequest(request, 'PUT', '/api/agreements/agreements', {
        token: userBToken,
        data: { id: agreementAId, title: 'hijacked' },
      })
      expect([403, 404], 'org-B user must not be able to edit an org-A agreement').toContain(editAttempt.status())

      const publishAttempt = await apiRequest(request, 'POST', `/api/agreements/agreements/${agreementAId}/publish`, {
        token: userBToken,
        data: {},
      })
      expect([403, 404], 'org-B user must not be able to publish an org-A agreement').toContain(publishAttempt.status())
    } finally {
      if (adminToken && agreementAId) {
        await apiRequest(request, 'DELETE', '/api/agreements/agreements', { token: adminToken, data: { id: agreementAId } }).catch(() => undefined)
      }
      if (superToken && orgBId && agreementBId) {
        await apiRequestWithSelectedOrg(request, 'DELETE', '/api/agreements/agreements', {
          token: superToken,
          selectedOrgId: orgBId,
          data: { id: agreementBId },
        }).catch(() => undefined)
      }
      await deleteUserIfExists(request, superToken, userBId)
      await deleteRoleIfExists(request, adminToken, roleId)
      await deleteOrganizationIfExists(request, superToken, orgBId)
    }
  })
})
