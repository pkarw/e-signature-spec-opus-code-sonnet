import { expect, test } from '@playwright/test'
import { apiRequest, getAuthToken } from '@open-mercato/core/helpers/integration/api'
import { expectId, readJsonSafe } from '@open-mercato/core/helpers/integration/generalFixtures'

type AgreementCreateResponse = { id?: string }
type EnvelopeCreateResponse = {
  envelope?: { id?: string }
  signingLinks?: Array<{ recipientId?: string; url?: string }>
}

/**
 * TC-AGREEMENTS-003: the public signing page at a narrow (375px) viewport,
 * and a fully keyboard-driven sign flow.
 *
 * Backfills the narrow-width/keyboard UI evidence gap noted as open in
 * every phase's progress section this session (Phase 1 through 4) — the
 * interactive browser tool used during manual verification had a
 * `resize_window` limitation that never actually changed the captured
 * viewport. Playwright's `page.setViewportSize` has no such limitation, so
 * this closes the gap for the module's one genuinely public-facing,
 * unauthenticated surface (`/sign/[token]`) rather than every backend page
 * — that surface carries the most risk of the two, since it is reached by
 * recipients on arbitrary devices with no staff supervision.
 */
test.describe('TC-AGREEMENTS-003: public signing page at 375px, keyboard-only', () => {
  test('no horizontal overflow at 375px, and the full sign flow completes via keyboard alone', async ({ page, request }) => {
    test.slow()

    const stamp = Date.now()
    const title = `QA Agreements 003 ${stamp}`
    const token = await getAuthToken(request, 'admin')
    let agreementId: string | null = null

    try {
      const createRes = await apiRequest(request, 'POST', '/api/agreements/agreements', {
        token,
        data: { title, bodyHtml: '<p>Narrow-viewport and keyboard-flow QA fixture.</p>' },
      })
      expect(createRes.status()).toBe(201)
      agreementId = expectId((await readJsonSafe<AgreementCreateResponse>(createRes))?.id, 'agreement should have an id')

      const publishRes = await apiRequest(request, 'POST', `/api/agreements/agreements/${agreementId}/publish`, { token, data: {} })
      expect(publishRes.status()).toBe(201)

      const envelopeRes = await apiRequest(request, 'POST', '/api/agreements/envelopes', {
        token,
        data: {
          agreementId,
          subject: title,
          expiresInDays: 30,
          recipients: [{ fullName: 'QA Keyboard Signer', email: `qa-agreements-003-${stamp}@example.com` }],
          sendImmediately: false,
        },
      })
      expect(envelopeRes.status()).toBe(201)
      const envelopeBody = await readJsonSafe<EnvelopeCreateResponse>(envelopeRes)
      const signingUrl = envelopeBody?.signingLinks?.[0]?.url
      expect(typeof signingUrl === 'string' && signingUrl.length > 0, 'envelope create should return a signing link').toBe(true)
      const signPath = new URL(signingUrl as string).pathname

      // --- 375px: no horizontal overflow ---
      await page.setViewportSize({ width: 375, height: 812 })
      await page.goto(signPath, { waitUntil: 'domcontentloaded' })
      await expect(page.getByText('QA Keyboard Signer', { exact: false })).toBeVisible()

      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow, 'the signing page must not overflow horizontally at 375px').toBeLessThanOrEqual(1)

      // --- Keyboard-only sign flow, still at 375px ---
      // Focus the checkbox directly rather than blind-counting Tabs from page
      // load — the exact number of Tab stops before the first interactive
      // element depends on browser/focus-ring state, not on this page's own
      // tab order. Every following step (checkbox -> tab triggers -> input ->
      // submit button) uses only relative Tab/Enter/Space from a known point.
      await page.getByRole('checkbox').focus()
      await page.keyboard.press('Space') // check consent
      // Radix's Checkbox renders `<button role="checkbox" aria-checked>`, not a native input.
      await expect(page.getByRole('checkbox')).toBeChecked()

      await page.keyboard.press('Tab') // "Type your name" trigger
      await page.keyboard.press('Tab') // "Draw your signature" trigger
      await page.keyboard.press('Tab') // typed-name input
      await page.keyboard.type('QA Keyboard Signer')

      await page.keyboard.press('Tab') // Sign document button
      const focusedText = await page.evaluate(() => document.activeElement?.textContent?.trim() ?? '')
      expect(focusedText, 'Tab from the name field should land on the Sign document button').toMatch(/sign document/i)

      await page.keyboard.press('Enter')
      await expect(page.getByText(/you signed this document/i)).toBeVisible({ timeout: 10_000 })

      // --- 1440px: same completed state renders without layout breakage ---
      await page.setViewportSize({ width: 1440, height: 900 })
      await expect(page.getByText(/you signed this document/i)).toBeVisible()
      const wideOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(wideOverflow, 'the signed-confirmation page must not overflow horizontally at 1440px').toBeLessThanOrEqual(1)
    } finally {
      if (agreementId) {
        await apiRequest(request, 'DELETE', '/api/agreements/agreements', { token, data: { id: agreementId } }).catch(() => undefined)
      }
    }
  })
})
