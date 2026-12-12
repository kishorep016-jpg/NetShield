import type { AppFormData, Evidence, RiskClass, ScanResult } from './types'

const normalize = (value: string) => value.toLowerCase().replace(/\s+/g, ' ').replace(/[^\w\s₹@.:-]/g, ' ')

export function riskClass(score: number): RiskClass {
  if (score >= 80) return 'Critical Risk'
  if (score >= 60) return 'High Risk'
  if (score >= 40) return 'Suspicious'
  if (score >= 20) return 'Caution'
  return 'Low Risk'
}

function makeResult(type: ScanResult['type'], title: string, input: string, score: number, evidence: Evidence[], categories: string[], recommendations: string[], limitations: string[], digitalArrestProbability?: number): ScanResult {
  const capped = Math.max(0, Math.min(100, score))
  const uniqueCategories = [...new Set(categories)]
  const strong = evidence.filter((item) => item.severity === 'critical').length
  const confidence = strong >= 3 ? 'High' : evidence.length >= 2 ? 'Medium' : 'Low'
  return {
    id: crypto.randomUUID(),
    type,
    title,
    inputPreview: input.slice(0, 160),
    score: capped,
    classification: riskClass(capped),
    categories: uniqueCategories,
    evidence,
    recommendations,
    limitations,
    confidence,
    createdAt: new Date().toISOString(),
    digitalArrestProbability,
  }
}

const messageRules: Array<{ phrase: RegExp; label: string; category: string; detail: string; weight: number; severity: Evidence['severity'] }> = [
  { phrase: /(act immediately|right now|immediately|today|final warning|urgent|within (1|one|two|24)|24 hours|do not disconnect)/i, label: 'Urgency manipulation', category: 'Urgency and threats', detail: 'Creates time pressure so the recipient acts before verifying the claim.', weight: 10, severity: 'warning' },
  { phrase: /\b(cbi|ed|police|court|arrest warrant|law enforcement|government department|bank official|telecom authority)\b/i, label: 'Authority impersonation', category: 'Authority impersonation', detail: 'Uses a credible institution or officer role to add false authority.', weight: 17, severity: 'critical' },
  { phrase: /(digital arrest|video call|stay on this call|do not disconnect|arrest you|avoid arrest)/i, label: 'Digital arrest technique', category: 'Digital arrest scam', detail: 'A common pattern in extortion calls falsely claiming a person is under arrest.', weight: 24, severity: 'critical' },
  { phrase: /(aadhar|aadhaar|pan.{0,20}(illegal|suspicious|linked|misuse)|money laundering|illegal parcel)/i, label: 'Identity or case fabrication', category: 'Digital arrest scam', detail: 'Claims about Aadhaar, PAN or criminal cases are used to make a fabricated threat feel credible.', weight: 18, severity: 'critical' },
  { phrase: /(transfer|pay|payment|verification fee|processing fee|send money|₹\s*\d)/i, label: 'Financial coercion', category: 'Financial manipulation', detail: 'Requests or pressures the recipient to transfer money or pay a fee.', weight: 16, severity: 'critical' },
  { phrase: /\b(send|share|provide|tell|reveal|enter|submit|reply with|we need your|give us)\b.{0,30}\b(otp|upi pin|password|login credentials|banking details|account details)\b|\b(otp|upi pin|password)\b.{0,20}\b(share|send|tell|provide)\b/i, label: 'Credential or secret request', category: 'Credential theft', detail: 'Legitimate providers do not ask users to share passwords, OTPs or UPI PINs.', weight: 22, severity: 'critical' },
  { phrase: /(account.{0,20}(blocked|suspended|closed)|blocked today|bank account will)/i, label: 'Account suspension threat', category: 'Phishing indicators', detail: 'Threatens account loss to create fear and urgency.', weight: 14, severity: 'warning' },
  { phrase: /(congratulations|you won|claim your prize|free gift|lottery|unexpected reward)/i, label: 'Prize or reward lure', category: 'Reward fraud', detail: 'Unexpected prizes commonly lure recipients into sharing data or paying a fee.', weight: 14, severity: 'warning' },
  { phrase: /\b(?:limited[- ]time|exclusive|flash)\b.{0,30}\b(?:offer|promotion|deal|sale)\b|\b(?:offer|promotion|deal|sale)\b.{0,30}\b(?:expires?|today|immediately|urgent)\b/i, label: 'Urgent promotional offer', category: 'Promotional lures', detail: 'Unfamiliar promotions paired with time pressure can push recipients to act before checking the offer.', weight: 12, severity: 'warning' },
  { phrase: /\b(job offer|work from home|recruiter|registration fee|joining fee|guaranteed return|double your money|investment profit)\b/i, label: 'Job or investment lure', category: 'Job and investment fraud', detail: 'Unsolicited job or investment claims can use fees or unrealistic returns to solicit money or personal data.', weight: 14, severity: 'warning' },
  { phrase: /\b(verify|update|confirm)\b.{0,30}\b(details|account|bank|login|credentials)\b/i, label: 'Verification lure', category: 'Credential theft', detail: 'Requests personal or account verification outside a trusted channel.', weight: 12, severity: 'warning' },
  { phrase: /(install|download|apk|sideload|unknown source|remote access|anydesk|teamviewer)/i, label: 'Remote or unknown app request', category: 'Malicious applications', detail: 'Asking to install unknown software or grant remote access can enable device control.', weight: 18, severity: 'critical' },
  { phrase: /(keep this secret|do not tell|confidential|family.{0,15}(threat|arrest))/i, label: 'Secrecy or emotional pressure', category: 'Social engineering', detail: 'Isolation and secrecy prevent the recipient from checking with trusted people.', weight: 12, severity: 'warning' },
  { phrase: /\b(?:scan|approve|accept|authorize)\b.{0,50}\b(?:qr code|upi|collect request|payment request)\b.{0,50}\b(?:receive|refund|cashback|money|payment)\b|\b(?:receive|refund|cashback)\b.{0,50}\b(?:scan|qr code|upi collect|payment request)\b/i, label: 'QR or UPI receive-money trick', category: 'Payment fraud', detail: 'A QR scan or payment approval is framed as a way to receive money; it may instead authorize a payment.', weight: 20, severity: 'warning' },
  { phrase: /\b(?:electricity|power|water|gas)\b.{0,50}\b(?:disconnect(?:ed|ion)?|cut off|suspend(?:ed|ion)?|shut off)\b.{0,50}\b(?:pay|payment|link|fee|immediately|now)\b|\b(?:disconnect(?:ed|ion)?|cut off|suspend(?:ed|ion)?|shut off)\b.{0,50}\b(?:electricity|power|water|gas)\b.{0,50}\b(?:pay|payment|link|fee|immediately|now)\b/i, label: 'Utility disconnection payment threat', category: 'Utility payment fraud', detail: 'Threats to disconnect a utility unless payment is made through an urgent link are a common impersonation tactic.', weight: 18, severity: 'warning' },
]

export function analyzeMessage(input: string): ScanResult {
  const text = normalize(input)
  const evidence: Evidence[] = []
  const categories: string[] = []
  let score = 0
  const warnsAgainstSharingSecrets = /\b(never|don t|do not|should not)\s+(share|tell|reveal|provide)\b.{0,35}\b(otp|upi pin|password)\b/i.test(normalize(input))
  const urls = input.match(/https?:\/\/[^\s]+|(?:www\.)?[a-z0-9-]+\.[a-z]{2,}[^\s]*/gi) || []

  for (const rule of messageRules) {
    if (rule.label === 'Credential or secret request' && warnsAgainstSharingSecrets) continue
    if (rule.phrase.test(text) || rule.phrase.test(input)) {
      evidence.push({ label: rule.label, detail: rule.detail, snippet: input.match(rule.phrase)?.[0], severity: rule.severity })
      categories.push(rule.category)
      score += rule.weight
    }
  }
  if (urls.length) {
    const urlRisk = Math.max(0, ...urls.map((url) => analyzeUrl(url).score))
    if (urlRisk >= 20) {
      evidence.push({ label: 'Suspicious embedded link', detail: 'A link found in the message has URL-risk indicators.', snippet: urls[0], severity: urlRisk >= 60 ? 'critical' : 'warning' })
      categories.push('URL deception')
      score += Math.min(18, urlRisk / 4)
    }
  }
  if (/\botp\b/i.test(input) && /\bupi pin\b/i.test(input) && !warnsAgainstSharingSecrets) {
    evidence.push({ label: 'OTP + UPI PIN combination', detail: 'Requests for both an OTP and UPI PIN strongly indicate account or payment fraud.', severity: 'critical' })
    categories.push('Credential theft')
    score += 24
  }
  score = evidence.length === 0 ? 5 : score
  if (score > 0 && evidence.length === 1) score = Math.min(score, 35)
  if (evidence.length === 0) {
    evidence.push({
      label: 'No strong local indicators',
      detail: 'The message did not trigger common urgency, authority, credential, financial or URL-deception patterns.',
      severity: 'info',
    })
  }

  const digitalIndicators = evidence.filter((item) =>
    ['Digital arrest technique', 'Authority impersonation', 'Identity or case fabrication', 'Financial coercion'].includes(item.label)
  ).length
  const digitalProbability = digitalIndicators >= 3 ? Math.min(98, 65 + digitalIndicators * 8) : digitalIndicators >= 2 ? 55 : 0

  const recommendations = [
    'Do not pay, share an OTP, UPI PIN or login password, or install software suggested by the sender.',
    'End the conversation and verify claims using independently obtained official contact information.',
    'Preserve screenshots and report the suspected fraud through official channels.',
  ]
  if (digitalProbability >= 55) recommendations.unshift('Do not continue a video-call arrest claim or transfer money. Indian law enforcement agencies do not demand money to avoid arrest.')

  return makeResult('message', 'Message analysis', input, Math.round(score), evidence, categories, recommendations, [
    'This is an offline heuristic assessment, not confirmation of fraud or malware.',
    'Low risk does not prove that a message or sender is authentic.',
  ], digitalProbability || undefined)
}

function isOneEditTypo(left: string, right: string) {
  if (Math.abs(left.length - right.length) > 1 || left === right) return false
  let leftIndex = 0
  let rightIndex = 0
  let edits = 0

  while (leftIndex < left.length && rightIndex < right.length) {
    if (left[leftIndex] === right[rightIndex]) {
      leftIndex += 1
      rightIndex += 1
      continue
    }

    edits += 1
    if (edits > 1) return false
    if (left.length === right.length) {
      const transposed = left[leftIndex] === right[rightIndex + 1] && left[leftIndex + 1] === right[rightIndex]
      leftIndex += transposed ? 2 : 1
      rightIndex += transposed ? 2 : 1
    } else if (left.length > right.length) {
      leftIndex += 1
    } else {
      rightIndex += 1
    }
  }

  return true
}

export function analyzeUrl(rawInput: string): ScanResult {
  const raw = rawInput.trim()
  let normalized = raw
  if (!/^https?:\/\//i.test(normalized)) normalized = `https://${normalized}`
  let url: URL
  try {
    url = new URL(normalized)
  } catch {
    return makeResult('url', 'URL inspection', raw, 45, [{ label: 'Invalid URL format', detail: 'The value could not be parsed as a valid web address.', severity: 'warning' }], ['Invalid URL'], ['Check the spelling and format before opening the link.'], ['Local parsing was not able to validate the address.'])
  }

  let score = 0
  const evidence: Evidence[] = []
  const categories: string[] = []
  const host = url.hostname.toLowerCase()
  const labels = host.split('.')

  if (url.protocol === 'http:') {
    evidence.push({ label: 'Unencrypted HTTP', detail: 'HTTP does not protect information in transit.', severity: 'warning' }); categories.push('Insecure connection'); score += 12
  }
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(host)) {
    evidence.push({ label: 'IP address instead of domain', detail: 'An IP address may indicate an unofficial or infrastructure-hosted destination.', severity: 'warning' }); categories.push('URL deception'); score += 18
  }
  if (labels.length > 4) {
    evidence.push({ label: 'Excessive subdomains', detail: 'Many subdomains can obscure the actual registered domain.', severity: 'warning' }); categories.push('Domain structure'); score += 10
  }
  if (host.includes('xn--') || /[\u0080-\uFFFF]/.test(host)) {
    evidence.push({ label: 'Punycode or internationalized domain', detail: 'Unicode or punycode domains can create lookalike characters.', severity: 'warning' }); categories.push('Homoglyph risk'); score += 16
  }
  if ((host.match(/-/g) || []).length >= 2) {
    evidence.push({ label: 'Excessive hyphens', detail: 'Hyphen-heavy domains are commonly used in deceptive login addresses.', severity: 'warning' }); categories.push('URL deception'); score += 10
  }
  const suspiciousTlds = ['.xyz', '.top', '.zip', '.click', '.country', '.work', '.support', '.live']
  if (suspiciousTlds.some((tld) => host.endsWith(tld))) {
    evidence.push({ label: 'Uncommon or higher-risk TLD', detail: 'The top-level domain is not proof of maliciousness, but is used frequently by short-lived scam sites.', severity: 'warning' }); categories.push('URL deception'); score += 12
  }
  const shorteners = ['bit.ly', 'tinyurl.com', 't.co', 'goo.gl', 'ow.ly', 'is.gd', 'cutt.ly']
  if (shorteners.some((item) => host === item || host.endsWith(`.${item}`))) {
    evidence.push({ label: 'URL shortener', detail: 'The final destination is hidden until the short link is expanded.', severity: 'warning' }); categories.push('URL deception'); score += 14
  }
  const brands = ['paypal', 'paytm', 'google', 'amazon', 'microsoft', 'apple', 'bank', 'facebook', 'instagram']
  for (const brand of brands) {
    if (host.includes(brand) && host !== `${brand}.com` && !host.endsWith(`.${brand}.com`)) {
      evidence.push({ label: 'Possible brand impersonation', detail: `The hostname includes "${brand}", but may not belong to the legitimate brand.`, snippet: host, severity: 'critical' }); categories.push('Brand impersonation'); score += 24
    }
  }
  const knownLookalike = /(paypa1|micros0ft|amaz0n|g00gle|0tp|secure-bank|account-update|login-example)/i.test(host)
  if (!knownLookalike && !brands.some((brand) => host.includes(brand))) {
    const similarLabel = labels.find((label) => brands.some((brand) => brand.length >= 5 && isOneEditTypo(label, brand)))
    if (similarLabel) {
      const similarBrand = brands.find((brand) => brand.length >= 5 && isOneEditTypo(similarLabel, brand))
      if (similarBrand) {
        evidence.push({ label: 'Possible brand typosquatting', detail: `The domain label "${similarLabel}" is one character or one adjacent transposition away from "${similarBrand}".`, snippet: host, severity: 'critical' })
        categories.push('Brand impersonation')
        score += 24
      }
    }
  }
  if (/paypa1|micros0ft|amaz0n|g00gle|0tp|secure-bank|account-update|login-example/i.test(host)) {
    evidence.push({ label: 'Lookalike character pattern', detail: 'The hostname contains substitutions or wording patterns associated with lookalike domains.', severity: 'critical' }); categories.push('Homoglyph risk'); score += 20
  }
  if (url.username || url.password) {
    evidence.push({ label: 'Embedded credentials', detail: 'Credentials embedded in a URL are unusual and unsafe.', severity: 'critical' }); categories.push('URL deception'); score += 22
  }
  if (url.port && !['80', '443'].includes(url.port)) {
    evidence.push({ label: 'Unusual port', detail: 'The address uses a non-standard network port.', severity: 'warning' }); categories.push('Unusual URL format'); score += 12
  }
  if (/login|verify|update|secure|password|otp|payment|bank/i.test(`${url.pathname}${url.search}`)) {
    evidence.push({ label: 'Sensitive path or query', detail: 'The path or query contains terms often used by login or payment-themed scams.', severity: 'warning' }); categories.push('Phishing indicators'); score += 10
  }
  const redirectParameters = new Set(['redirect', 'redirect_url', 'redirect_uri', 'continue', 'next', 'return', 'return_url', 'url', 'target', 'destination', 'dest', 'goto'])
  for (const [parameter, value] of url.searchParams.entries()) {
    if (!redirectParameters.has(parameter.toLowerCase())) continue
    let destination: URL
    try {
      destination = new URL(value, url.origin)
    } catch {
      continue
    }
    if ((destination.protocol === 'http:' || destination.protocol === 'https:') && destination.hostname !== host) {
      evidence.push({ label: 'External redirect target', detail: 'A redirect-style parameter points to a different host, which can hide the final destination.', snippet: `${parameter}=${destination.hostname}`, severity: 'warning' })
      categories.push('Redirect deception')
      score += 18
      break
    }
  }
  if (/(%[0-9a-f]{2}){2}/i.test(raw)) {
    evidence.push({ label: 'Encoded URL content', detail: 'Repeated URL encoding can conceal destination details.', severity: 'warning' }); categories.push('Unusual URL format'); score += 8
  }
  if (evidence.length === 0) {
    evidence.push({ label: 'No strong local indicators', detail: 'The address parsed normally and triggered no common heuristic pattern.', severity: 'info' })
  }

  return makeResult('url', 'URL security inspection', raw, score, evidence, categories, [
    'Do not open or submit sensitive information unless you can verify the destination independently.',
    'Inspect the full address and check for the real registered domain.',
    'HTTPS confirms encryption, not trustworthiness or safety.',
  ], [
    'Local URL inspection cannot establish whether a website is actually malicious.',
    'A domain not flagged here may still be fraudulent, compromised or newly registered.',
  ])
}

export function analyzeApp(data: AppFormData): ScanResult {
  let score = 0
  const evidence: Evidence[] = []
  const categories: string[] = []
  const permissions = data.permissions

  const permissionWeights: Record<string, number> = {
    'SMS access': 12,
    'Accessibility service': 20,
    'Contacts': 8,
    'Microphone': 10,
    'Camera': 8,
    'Location': 8,
    'Notification access': 12,
    'Display over other apps': 15,
    'Device administrator': 18,
    'Call logs': 12,
    'Install unknown apps': 18,
    'Read notifications': 15,
    'File access': 10,
  }
  permissions.forEach((permission) => {
    if (permissionWeights[permission]) score += permissionWeights[permission]
  })

  if (data.source && !/official|play store|app store/i.test(data.source)) {
    evidence.push({ label: 'Unofficial or unknown download source', detail: 'Applications obtained outside an official store have a higher supply-chain risk.', severity: 'warning' })
    categories.push('Unknown application source'); score += 18
  }
  if (data.officialStore === 'no') {
    evidence.push({ label: 'Not installed through an official store', detail: 'This reduces the benefit of store review and signing controls.', severity: 'warning' })
    categories.push('Unknown application source'); score += 12
  }
  if (permissions.includes('SMS access') && permissions.includes('Accessibility service')) {
    evidence.push({ label: 'SMS + Accessibility combination', detail: 'This combination can enable interception or manipulation of banking and verification flows.', severity: 'critical' }); categories.push('Dangerous permission combination'); score += 24
  }
  if (permissions.includes('Notification access') && permissions.includes('Display over other apps')) {
    evidence.push({ label: 'Notification access + screen overlay', detail: 'This combination can help create deceptive overlays over trusted applications.', severity: 'critical' }); categories.push('Dangerous permission combination'); score += 22
  }
  if (permissions.includes('Accessibility service') && permissions.includes('Device administrator')) {
    evidence.push({ label: 'Accessibility + Device administrator', detail: 'The app may attempt broad control or make removal difficult.', severity: 'critical' }); categories.push('Remote-control risk'); score += 22
  }
  if (permissions.includes('SMS access') && permissions.includes('Call logs')) {
    evidence.push({ label: 'Broad communication access', detail: 'Combined SMS and call-log access can expose sensitive communications and contacts.', severity: 'warning' }); categories.push('Excessive permissions'); score += 12
  }
  if (permissions.length >= 6) {
    evidence.push({ label: 'Broad permission set', detail: 'The application requests more permissions than a typical simple utility may need.', severity: 'warning' }); categories.push('Excessive permissions'); score += 10
  }
  if (data.publisher) {
    evidence.push({ label: 'Developer information supplied', detail: 'Verify the publisher identity, application history and listed contact details independently.', severity: 'info' })
  }
  if (/bank|payment|upi|kyc|loan/i.test(`${data.name} ${data.description}`) && permissions.some((p) => ['Accessibility service', 'SMS access', 'Notification access'].includes(p))) {
    evidence.push({ label: 'Banking impersonation + sensitive control', detail: 'A banking-themed app requesting broad control or verification access is especially risky.', severity: 'critical' }); categories.push('Financial app impersonation'); score += 20
  }
  if (evidence.length === 0) evidence.push({ label: 'No strong local indicators', detail: 'The supplied details triggered no common dangerous combination.', severity: 'info' })

  return makeResult('app', data.name || 'Application safety assessment', `${data.name || 'Application'} — ${data.packageName || 'Package not provided'}`, score, evidence, categories, [
    'Do not install or continue granting permissions to the application if it is from an unknown source.',
    'Review permissions in system settings and revoke access that is not essential.',
    'Verify the publisher and download source independently before use.',
  ], [
    'This is a manual heuristic assessment, not malware scanning.',
    'No APK code was executed or inspected.',
  ])
}
