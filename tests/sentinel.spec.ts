import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.clear())
  await page.evaluate(() => sessionStorage.clear())
  await page.reload()
})

test('homepage and all primary routes load', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Think before you click.' })).toBeVisible()
  await expect(page.locator('.scanner-card')).toHaveCount(0)
  const routes = ['/scan', '/message', '/url', '/app', '/threats', '/history', '/awareness', '/quiz', '/checklist', '/assessment', '/survey', '/testing-lab', '/impact', '/help', '/settings', '/about']
  for (const route of routes) {
    await page.goto(route)
    await expect(page.locator('.page')).toBeVisible()
  }
})

test('homepage feature links, mini quiz and rotating tip work', async ({ page }) => {
  await page.getByRole('button', { name: /Analyze a message/ }).click()
  await expect(page).toHaveURL(/\/message$/)
  await expect(page.getByRole('heading', { name: 'Message analyzer' })).toBeVisible()
  await page.goto('/')
  const firstTip = await page.locator('.rotating-tip').textContent()
  await page.getByRole('button', { name: 'Next tip' }).click()
  await expect(page.locator('.rotating-tip')).not.toHaveText(firstTip || '')
  await page.getByRole('button', { name: /Do not share it/ }).click()
  await expect(page.locator('.mini-feedback')).toContainText('That’s right.')
  await page.getByRole('button', { name: 'Next question' }).click()
  await expect(page.locator('.mini-quiz-card h2')).toContainText('Does HTTPS prove')
  await page.getByRole('button', { name: /Explore security/ }).click()
  await expect(page).toHaveURL(/\/awareness$/)
})

test('scanner routes stay distinct and dedicated analyzers hide mode tabs', async ({ page }) => {
  await page.goto('/scan')
  await expect(page.getByRole('tablist', { name: 'Scanner type' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Unified security scanner' })).toBeVisible()

  await page.goto('/message')
  await expect(page.getByRole('heading', { name: 'Message analyzer' })).toBeVisible()
  await expect(page.getByRole('tablist', { name: 'Scanner type' })).toHaveCount(0)
  await expect(page.locator('#digital-arrest')).toContainText('Digital arrest reminder')

  await page.goto('/url')
  await expect(page.getByRole('heading', { name: 'URL analyzer' })).toBeVisible()
  await expect(page.getByRole('tablist', { name: 'Scanner type' })).toHaveCount(0)
  await expect(page.locator('.scanner-context')).toContainText('never visits or fetches them')

  await page.goto('/app')
  await expect(page.getByRole('heading', { name: 'Application safety' })).toBeVisible()
  await expect(page.getByRole('tablist', { name: 'Scanner type' })).toHaveCount(0)
  await expect(page.locator('.scanner-context')).toContainText('does not scan APK files')
})

test('sidebar navigation, browser refresh and back work', async ({ page }) => {
  await page.getByRole('link', { name: 'Scan History' }).click()
  await expect(page).toHaveURL(/\/history/)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Scan history', exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'About' }).click()
  await expect(page).toHaveURL(/\/about/)
  await page.goBack()
  await expect(page).toHaveURL(/\/history/)
  await page.goForward()
  await expect(page).toHaveURL(/\/about/)
})

test('normal message is low risk and result is explained', async ({ page }) => {
  await page.goto('/message')
  await page.locator('#scan-input').fill('Your appointment is confirmed for tomorrow at 10 AM. Thank you.')
  await page.getByRole('button', { name: 'Analyze' }).click()
  await expect(page).toHaveURL(/\/result\//)
  await expect(page.locator('.result-summary')).toContainText('5/100')
  await expect(page.locator('.risk-badge')).toContainText('Low Risk')
  await expect(page.locator('.score-disclaimer')).toContainText('not the probability')
  await expect(page.getByRole('meter', { name: 'Heuristic risk score' })).toHaveAttribute('aria-valuenow', '5')
  await expect(page.locator('.report-grid')).toContainText('No strong local indicators')
})

test('digital arrest message produces strong evidence and recommendations', async ({ page }) => {
  await page.goto('/message')
  await page.locator('#scan-input').fill('Your Aadhaar number has been linked to an illegal parcel. CBI has issued an arrest warrant. Stay on this video call and transfer ₹25,000 for verification to avoid arrest.')
  await page.getByRole('button', { name: 'Analyze' }).click()
  await expect(page.locator('.risk-badge')).toContainText(/High Risk|Critical Risk/)
  await expect(page.locator('.digital-alert')).toContainText('Digital arrest risk:')
  await expect(page.locator('.report-grid')).toContainText('Authority impersonation')
  await expect(page.locator('.report-grid')).toContainText('Financial coercion')
})

test('Try Example cycles through all risk levels and keeps message and URL cycles separate', async ({ page }) => {
  const verifyExamples = async (route: '/message' | '/url', ranges: Array<[number, number]>) => {
    await page.goto(route)
    const samples: string[] = []
    for (let index = 0; index < 5; index++) {
      await page.getByRole('button', { name: 'Try example' }).click()
      samples.push(await page.locator('#scan-input').inputValue())
      await expect(page).toHaveURL(new RegExp(`${route}$`))
    }

    expect(new Set(samples.slice(0, 4)).size).toBe(4)
    expect(samples[4]).toBe(samples[0])

    for (let index = 0; index < ranges.length; index++) {
      await page.goto(route)
      for (let click = 0; click <= index; click++) {
        await page.getByRole('button', { name: 'Try example' }).click()
      }
      await expect(page.locator('#scan-input')).toHaveValue(samples[index])
      await page.getByRole('button', { name: 'Analyze' }).click()
      const score = Number((await page.locator('.result-summary h1').innerText()).split('/')[0].trim())
      expect(score).toBeGreaterThanOrEqual(ranges[index][0])
      expect(score).toBeLessThanOrEqual(ranges[index][1])
    }
    return samples
  }

  const messages = await verifyExamples('/message', [[0, 15], [30, 50], [65, 85], [90, 100]])
  const urls = await verifyExamples('/url', [[0, 15], [30, 50], [65, 85], [90, 100]])

  await page.goto('/scan')
  await page.getByRole('button', { name: 'Try example' }).click()
  await expect(page.locator('#scan-input')).toHaveValue(messages[0])
  await page.getByRole('button', { name: 'URL', exact: true }).click()
  await page.getByRole('button', { name: 'Try example' }).click()
  await expect(page.locator('#scan-input')).toHaveValue(urls[0])
  await page.getByRole('button', { name: 'Message', exact: true }).click()
  await page.getByRole('button', { name: 'Try example' }).click()
  await expect(page.locator('#scan-input')).toHaveValue(messages[1])
  await page.getByRole('button', { name: 'URL', exact: true }).click()
  await page.getByRole('button', { name: 'Try example' }).click()
  await expect(page.locator('#scan-input')).toHaveValue(urls[1])
})

test('bank phishing message detects urgency and credential theft', async ({ page }) => {
  await page.goto('/message')
  await page.locator('#scan-input').fill('Dear customer, your bank account will be blocked today. Verify your details immediately at http://secure-bank-example.xyz/login')
  await page.getByRole('button', { name: 'Analyze' }).click()
  await expect(page.locator('.risk-badge')).toContainText(/High Risk|Critical Risk|Suspicious/)
  await expect(page.locator('.report-grid')).toContainText('Urgency manipulation')
  await expect(page.locator('.report-grid')).toContainText('Credential theft')
})

test('OTP theft message is detected', async ({ page }) => {
  await page.goto('/message')
  await page.locator('#scan-input').fill('Your refund is pending. Share your OTP and UPI PIN to receive the payment.')
  await page.getByRole('button', { name: 'Analyze' }).click()
  await expect(page.locator('.report-grid')).toContainText('Credential or secret request')
  await expect(page.locator('.risk-badge')).toContainText(/High Risk|Critical Risk|Suspicious/)
})

test('QR code framed as a way to receive a refund is flagged', async ({ page }) => {
  await page.goto('/message')
  await page.locator('#scan-input').fill('Scan this QR code to receive your refund.')
  await page.getByRole('button', { name: 'Analyze' }).click()
  await expect(page.locator('.result-summary h1')).toContainText('20/100')
  await expect(page.locator('.report-grid')).toContainText('QR or UPI receive-money trick')
})

test('utility disconnection payment threat combines warning signals', async ({ page }) => {
  await page.goto('/message')
  await page.locator('#scan-input').fill('Your electricity connection will be disconnected today unless you pay immediately through this link.')
  await page.getByRole('button', { name: 'Analyze' }).click()
  await expect(page.locator('.result-summary h1')).toContainText('44/100')
  await expect(page.locator('.report-grid')).toContainText('Utility disconnection payment threat')
  await expect(page.locator('.risk-badge')).toContainText('Suspicious')
})

test('a single urgency word alone does not produce a dangerous classification', async ({ page }) => {
  await page.goto('/message')
  await page.locator('#scan-input').fill('Urgent: our neighborhood meeting is scheduled for today.')
  await page.getByRole('button', { name: 'Analyze' }).click()
  await expect(page.locator('.risk-badge')).toContainText('Low Risk')
  await expect(page.locator('.result-summary h1')).toContainText('/100')
})

test('a legitimate banking safety notice is not treated as asking for an OTP', async ({ page }) => {
  await page.goto('/message')
  await page.locator('#scan-input').fill('Your bank account statement is ready in the official app. Never share your OTP or UPI PIN with anyone.')
  await page.getByRole('button', { name: 'Analyze' }).click()
  await expect(page.locator('.risk-badge')).toContainText('Low Risk')
  await expect(page.locator('.report-grid')).not.toContainText('Credential or secret request')
})

test('empty message and URL inputs are validated', async ({ page }) => {
  await page.goto('/message')
  await page.getByRole('button', { name: 'Analyze' }).click()
  await expect(page.getByRole('alert')).toContainText('Enter a suspicious message')
  await page.goto('/url')
  await page.getByRole('button', { name: 'Analyze' }).click()
  await expect(page.getByRole('alert')).toContainText('Enter a URL')
})

test('malformed URL does not crash and produces invalid format evidence', async ({ page }) => {
  await page.goto('/url')
  await page.locator('#scan-input').fill('http://%')
  await page.getByRole('button', { name: 'Analyze' }).click()
  await expect(page.locator('.report-grid')).toContainText('Invalid URL format')
})

test('legitimate HTTPS URL remains cautiously assessed', async ({ page }) => {
  await page.goto('/url')
  await page.locator('#scan-input').fill('https://www.example.com/')
  await page.getByRole('button', { name: 'Analyze' }).click()
  await expect(page.locator('.report-grid')).toContainText('No strong local indicators')
  await expect(page.locator('.report-grid')).toContainText('HTTPS confirms encryption')
})

test('lookalike URL identifies brand impersonation heuristics', async ({ page }) => {
  await page.goto('/url')
  await page.locator('#scan-input').fill('https://paypa1-example.com/login')
  await page.getByRole('button', { name: 'Analyze' }).click()
  await expect(page.locator('.report-grid')).toContainText(/Possible brand impersonation|Lookalike character pattern/)
})

test('one-character brand typo is flagged while the official domain is not', async ({ page }) => {
  await page.goto('/url')
  await page.locator('#scan-input').fill('https://paypai.example.invalid/')
  await page.getByRole('button', { name: 'Analyze' }).click()
  await expect(page.locator('.report-grid')).toContainText('Possible brand typosquatting')
  await page.goto('/url')
  await page.locator('#scan-input').fill('https://paypal.com/')
  await page.getByRole('button', { name: 'Analyze' }).click()
  await expect(page.locator('.report-grid')).not.toContainText('Possible brand typosquatting')
  await expect(page.locator('.report-grid')).not.toContainText('Possible brand impersonation')
})

test('URL shortener is identified locally without being opened', async ({ page }) => {
  await page.goto('/url')
  await page.locator('#scan-input').fill('https://bit.ly/sample-example')
  await page.getByRole('button', { name: 'Analyze' }).click()
  await expect(page.locator('.report-grid')).toContainText('URL shortener')
})

test('external redirect parameters are flagged without following the destination', async ({ page }) => {
  const externalRequests: string[] = []
  page.on('request', (request) => {
    if (!request.url().startsWith('http://127.0.0.1:4173')) externalRequests.push(request.url())
  })
  await page.goto('/url')
  await page.locator('#scan-input').fill('https://example.com/continue?next=https%3A%2F%2Flogin-example.invalid%2Faccount')
  await page.getByRole('button', { name: 'Analyze' }).click()
  await expect(page.locator('.report-grid')).toContainText('External redirect target')
  await expect(page.locator('.result-summary h1')).toContainText('36/100')
  expect(externalRequests).toEqual([])
})

test('application permission combinations are assessed dynamically', async ({ page }) => {
  await page.goto('/app')
  await page.getByLabel('Application name').fill('SecurePay Helper')
  await page.getByLabel('Package name').fill('com.unknown.securepay')
  await page.getByLabel('Download source').fill('Unknown APK website')
  await page.getByLabel('Official app store').selectOption('no')
  for (const permission of ['SMS access', 'Accessibility service', 'Contacts', 'Notification access']) {
    await page.getByLabel(permission, { exact: true }).check()
  }
  await page.getByRole('button', { name: 'Assess application' }).click()
  await expect(page.locator('.report-grid')).toContainText('SMS + Accessibility combination')
  await expect(page.locator('.risk-badge')).toContainText(/High Risk|Critical Risk/)
})

test('history persists, searches, deletes and exports', async ({ page }) => {
  await page.goto('/message')
  await page.locator('#scan-input').fill('Your refund is pending. Share your OTP and UPI PIN.')
  await page.getByRole('button', { name: 'Analyze' }).click()
  await page.reload()
  await page.goto('/history')
  await expect(page.locator('.table-row')).toHaveCount(1)
  await page.getByPlaceholder('Search history…').fill('refund')
  await expect(page.locator('.table-row')).toHaveCount(1)
  const csvDownload = page.waitForEvent('download')
  await page.getByRole('button', { name: 'CSV' }).click()
  expect((await csvDownload).suggestedFilename()).toBe('netshield-history.csv')
  await page.locator('.table-row').getByRole('button', { name: 'Delete result' }).click()
  await expect(page.getByRole('heading', { name: 'No scan history' })).toBeVisible()
})

test('theme toggles and persists after refresh', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Switch to dark theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.locator('.landing-hero')).toBeVisible()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.getByRole('button', { name: 'Switch to light theme' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
})

test('quiz answers, feedback and restart work', async ({ page }) => {
  await page.goto('/quiz')
  await page.getByRole('button', { name: /Disconnect and verify independently/ }).click()
  await expect(page.locator('.quiz-feedback')).toContainText('Correct')
  await page.getByRole('button', { name: 'Next question' }).click()
  await expect(page.locator('.quiz-card h2')).toContainText('bank message')
})

test('safety checklist selection persists', async ({ page }) => {
  await page.goto('/checklist')
  const first = page.locator('.checklist-card label').first()
  await first.click()
  await expect(first).toHaveClass(/checked/)
  await page.reload()
  await expect(page.locator('.checklist-card label').first()).toHaveClass(/checked/)
})

test('awareness centre contains all 15 learning modules', async ({ page }) => {
  await page.goto('/awareness')
  await expect(page.locator('.article')).toHaveCount(15)
  await page.getByRole('button', { name: 'Mark lesson complete' }).click()
  await expect(page.getByRole('button', { name: 'Lesson completed' })).toBeVisible()
})

test('quiz contains at least 15 questions and restart is functional', async ({ page }) => {
  await page.goto('/quiz')
  await expect(page.locator('.page-heading')).toContainText('1 / 15')
  for (let index = 0; index < 15; index += 1) {
    await page.locator('.quiz-options button').first().click()
    if (index < 14) {
      await page.getByRole('button', { name: 'Next question' }).click()
    } else {
      await page.getByRole('button', { name: 'View score' }).click()
    }
  }
  await expect(page.getByRole('heading', { name: /[0-9]+\/15 correct/ })).toBeVisible()
  await page.getByRole('button', { name: 'Restart quiz' }).click()
  await expect(page.locator('.page-heading')).toContainText('1 / 15')
})

test('mobile navigation opens and routes', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: 'Open menu' }).click()
  await expect(page.locator('.sidebar')).toHaveClass(/open/)
  await page.getByRole('link', { name: 'URL Analyzer' }).click()
  await expect(page).toHaveURL(/\/url/)
})

test('desktop and mobile pages have no horizontal overflow', async ({ page }) => {
  for (const viewport of [{ width: 1920, height: 1080 }, { width: 1366, height: 768 }, { width: 768, height: 1024 }, { width: 390, height: 844 }, { width: 360, height: 800 }]) {
    await page.setViewportSize(viewport)
    await page.goto('/')
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    expect(overflow).toBeLessThanOrEqual(1)
  }
})

test('capture desktop and mobile screenshots', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1080 })
  await page.goto('/')
  await page.screenshot({ path: 'test-results/screenshots/home-desktop.png', fullPage: true })
  await page.goto('/message')
  await page.screenshot({ path: 'test-results/screenshots/message-desktop.png', fullPage: true })
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/app')
  await page.screenshot({ path: 'test-results/screenshots/app-mobile.png', fullPage: true })
  await page.goto('/survey')
  await page.screenshot({ path: 'test-results/screenshots/community-survey-mobile.png', fullPage: true })
})

test('before and after assessments save scores and calculate improvement', async ({ page }) => {
  const correctAnswers = [1, 1, 0, 0, 0, 1, 1, 1, 0, 0]
  await page.goto('/assessment')
  await page.getByRole('button', { name: /Start before-learning assessment/ }).click()
  for (let index = 0; index < correctAnswers.length; index += 1) {
    await page.locator('.quiz-options button').nth((correctAnswers[index] + 1) % 3).click()
    await page.getByRole('button', { name: index === 9 ? 'Finish assessment' : 'Continue' }).click()
  }
  await expect(page.locator('.assessment-intro')).toContainText('Initial score: 0/10')
  await page.goto('/awareness')
  await page.getByRole('button', { name: 'Mark lesson complete' }).click()
  await page.goto('/assessment')
  await page.getByRole('button', { name: /Take after-learning assessment/ }).click()
  for (let index = 0; index < correctAnswers.length; index += 1) {
    await page.locator('.quiz-options button').nth(correctAnswers[index]).click()
    await page.getByRole('button', { name: index === 9 ? 'Finish assessment' : 'Continue' }).click()
  }
  await expect(page.locator('.assessment-intro')).toContainText('Final score: 10/10')
  await expect(page.locator('.assessment-intro')).toContainText('100 percentage points')
  await expect(page.locator('.topic-understood')).toHaveCount(10)
})

test('community survey requires consent, records locally and prevents repeat in session', async ({ page }) => {
  await page.goto('/survey')
  const submit = page.getByRole('button', { name: 'Submit anonymous response' })
  await expect(submit).toBeDisabled()
  await page.getByLabel(/I understand this voluntary response/).check()
  await page.getByRole('combobox').first().selectOption({ index: 1 })
  await expect(submit).toBeEnabled()
  await submit.click()
  await expect(page.getByRole('heading', { name: 'Response recorded in this browser' })).toBeVisible()
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('sentinel-community-data') || '{}'))
  expect(stored.surveys).toHaveLength(1)
  expect(JSON.stringify(stored.surveys[0])).not.toMatch(/email|phone|name/i)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Response recorded in this browser' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Submit anonymous response' })).toHaveCount(0)
  await expect(page.getByText('Local response summary')).toBeVisible()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export CSV' }).click()
  expect((await download).suggestedFilename()).toBe('netshield-community-survey.csv')
})

test('detection lab calculates dataset metrics only after a real run', async ({ page }) => {
  await page.goto('/testing-lab')
  await expect(page.getByRole('heading', { name: 'Test run not performed' })).toBeVisible()
  await page.getByRole('button', { name: 'Run test dataset' }).click()
  await expect(page.getByText('True positives')).toBeVisible()
  await expect(page.getByText('False negatives')).toBeVisible()
  await expect(page.getByText('14 cases')).toBeVisible()
})

test('impact dashboard starts with honest empty community data', async ({ page }) => {
  await page.goto('/impact')
  await expect(page.getByRole('heading', { name: 'No community responses collected yet' })).toBeVisible()
  await expect(page.locator('.impact-section').first()).toContainText('0')
  await expect(page.locator('.impact-section').nth(1)).toContainText('No paired data')
})

test('help centre provides official resources and actionable guidance', async ({ page }) => {
  await page.goto('/help')
  await expect(page.getByRole('heading', { name: 'Cybercrime help centre' })).toBeVisible()
  await expect(page.getByRole('link', { name: /National Cyber Crime Reporting Portal/ })).toHaveAttribute('href', 'https://cybercrime.gov.in/')
  await expect(page.locator('.help-steps')).toContainText('transaction IDs')
  await expect(page.locator('.help-steps')).toContainText('bank or payment provider')
})

test('main user flows have no browser exceptions or unexpected network calls', async ({ page }) => {
  const pageErrors: string[] = []
  const externalRequests: string[] = []
  page.on('pageerror', (error) => pageErrors.push(error.message))
  page.on('request', (request) => {
    if (!request.url().startsWith('http://127.0.0.1:4173')) externalRequests.push(request.url())
  })
  for (const route of ['/message', '/url', '/app', '/assessment', '/survey', '/testing-lab', '/impact', '/help']) {
    await page.goto(route)
    await expect(page.locator('.page')).toBeVisible()
  }
  expect(pageErrors).toEqual([])
  expect(externalRequests).toEqual([])
})
