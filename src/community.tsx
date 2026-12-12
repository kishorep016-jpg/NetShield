import { useState } from 'react'
import { AlertTriangle, ArrowRight, Check, Download, ExternalLink, Info, Printer, RotateCcw, ShieldCheck } from 'lucide-react'
import { analyzeApp, analyzeMessage, analyzeUrl } from './detection'
import { getHistory } from './storage'
import type { AppFormData } from './types'
import { readCommunityData, writeCommunityData } from './communityStorage'
import type { AssessmentAttempt, Metrics } from './communityStorage'

const assessmentQuestions = [
  { topic: 'Phishing', question: 'A text asks you to verify your bank account through an unfamiliar link. What is safest?', options: ['Open the link quickly', 'Use your bank’s official app or independently typed address', 'Reply with your account details'], correct: 1 },
  { topic: 'Digital arrest', question: 'A caller says you are under digital arrest and asks for money. What should you do?', options: ['Pay to resolve the case', 'Disconnect and verify independently', 'Stay on a video call'], correct: 1 },
  { topic: 'OTP safety', question: 'Who should you share an OTP with?', options: ['Nobody; enter it only in a flow you initiated and trust', 'A caller claiming to be support', 'A person promising a refund'], correct: 0 },
  { topic: 'Application permissions', question: 'A simple flashlight app asks for SMS and Accessibility permissions. What is a sensible response?', options: ['Review why those permissions are needed and avoid granting them if unexplained', 'Grant every permission', 'Disable your phone lock'], correct: 0 },
  { topic: 'UPI fraud', question: 'A stranger sends a QR code so you can receive money. What is a potential risk?', options: ['It can initiate a payment request', 'It always deposits money', 'It is safe if the QR looks clear'], correct: 0 },
  { topic: 'URL checking', question: 'Does HTTPS alone prove that a website is genuine?', options: ['Yes, always', 'No; it encrypts a connection but does not establish trust', 'Only on mobile'], correct: 1 },
  { topic: 'Job scams', question: 'A recruiter asks for an upfront fee to guarantee a job. What should you do?', options: ['Pay if the salary is high', 'Verify the employer independently and do not pay an unexplained fee', 'Share your UPI PIN'], correct: 1 },
  { topic: 'Remote access', question: 'An unsolicited caller asks you to install a screen-sharing app for a refund. What is safest?', options: ['Install and follow instructions', 'Decline, disconnect and verify through official support', 'Share your screen and banking app'], correct: 1 },
  { topic: 'Reporting', question: 'What should you do promptly after suspected financial cyber fraud in India?', options: ['Contact your bank/payment provider and report via official channels including 1930', 'Delete every message', 'Wait several weeks'], correct: 0 },
  { topic: 'Social engineering', question: 'A caller demands secrecy and immediate action. What is the best first step?', options: ['Pause and verify using another trusted channel', 'Follow the instructions to avoid trouble', 'Send the caller a copy of your ID'], correct: 0 },
]

export function AwarenessAssessmentPage() {
  const [data, setData] = useState(readCommunityData)
  const [phase, setPhase] = useState<'before' | 'after' | null>(null)
  const [index, setIndex] = useState(0)
  const [selected, setSelected] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [topicResults, setTopicResults] = useState<Record<string, boolean>>({})
  const [result, setResult] = useState<{ phase: 'before' | 'after'; score: number; pairId: string } | null>(null)
  const [pairId, setPairId] = useState('')

  const latestBefore = [...data.assessments].reverse().find((item) => item.phase === 'before' && !data.assessments.some((other) => other.phase === 'after' && other.pairId === item.pairId))
  const previousBefore = result?.phase === 'after' ? data.assessments.find((item) => item.phase === 'before' && item.pairId === result.pairId) : null
  const finalAttempt = result?.phase === 'after' ? data.assessments.find((item) => item.phase === 'after' && item.pairId === result.pairId) : null
  const submitAnswer = () => {
    if (selected === null || !phase) return
    const earned = score + (selected === assessmentQuestions[index].correct ? 1 : 0)
    const topicAnswers = { ...topicResults, [assessmentQuestions[index].topic]: selected === assessmentQuestions[index].correct }
    if (index < assessmentQuestions.length - 1) {
      setScore(earned); setTopicResults(topicAnswers); setIndex(index + 1); setSelected(null); return
    }
    const id = phase === 'before' ? crypto.randomUUID() : pairId
    const attempt: AssessmentAttempt = { id: crypto.randomUUID(), phase, pairId: id, score: earned, total: assessmentQuestions.length, topicResults: topicAnswers, createdAt: new Date().toISOString() }
    const next = { ...data, assessments: [...data.assessments, attempt] }
    writeCommunityData(next); setData(next); setResult({ phase, score: earned, pairId: id }); setPhase(null)
  }
  const start = (selectedPhase: 'before' | 'after') => {
    const id = selectedPhase === 'before' ? '' : latestBefore?.pairId || ''
    setPhase(selectedPhase); setPairId(id); setIndex(0); setSelected(null); setScore(0); setTopicResults({}); setResult(null)
  }

  if (phase) {
    const question = assessmentQuestions[index]
    return <div className="page"><div className="page-heading"><div><div className="eyebrow">{phase === 'before' ? 'BEFORE LEARNING' : 'AFTER LEARNING'}</div><h1>Awareness assessment</h1><p>Question {index + 1} of {assessmentQuestions.length} · {question.topic}</p></div></div><div className="quiz-card"><div className="progress-bar"><div style={{ width: `${((index + 1) / assessmentQuestions.length) * 100}%` }} /></div><h2>{question.question}</h2><div className="quiz-options">{question.options.map((option, choice) => <button key={option} className={selected === choice ? 'selected' : ''} onClick={() => setSelected(choice)}><span>{String.fromCharCode(65 + choice)}</span>{option}</button>)}</div><div className="assessment-controls"><span>Your selected answer is recorded locally.</span><button className="primary-button" disabled={selected === null} onClick={submitAnswer}>{index === assessmentQuestions.length - 1 ? 'Finish assessment' : 'Continue'}<ArrowRight size={15} /></button></div></div></div>
  }

  return <div className="page"><div className="page-heading"><div><div className="eyebrow">MEASURE LEARNING, LOCALLY</div><h1>Before &amp; after assessment</h1><p>Compare your knowledge before and after the awareness lessons. Results stay in this browser.</p></div></div>
    {!result && !latestBefore && <section className="panel assessment-intro"><ShieldCheck size={26} /><h2>Start with a baseline</h2><p>Answer 10 practical questions. The baseline is saved locally and answers are not published or shared.</p><button className="primary-button" onClick={() => start('before')}>Start before-learning assessment<ArrowRight size={15} /></button></section>}
    {latestBefore && !result && <section className="panel assessment-intro"><h2>Baseline saved: {latestBefore.score}/{latestBefore.total}</h2><p>Visit the Awareness Centre before taking the follow-up assessment. One baseline can be compared once; retakes create a new pair.</p><div className="assessment-controls"><a className="secondary-button" href="/awareness">Go to Awareness Centre<ArrowRight size={15} /></a><button className="primary-button" onClick={() => start('after')}>Take after-learning assessment<ArrowRight size={15} /></button></div></section>}
    {result && <section className="panel assessment-intro"><div className="eyebrow">{result.phase === 'before' ? 'BASELINE RECORDED' : 'FOLLOW-UP RECORDED'}</div>
      {result.phase === 'before' ? <><h2>Initial score: {result.score}/{assessmentQuestions.length}</h2><p>Continue learning in the Awareness Centre, then return for the follow-up assessment.</p><div className="assessment-controls"><a className="secondary-button" href="/awareness">Visit Awareness Centre<ArrowRight size={15} /></a><button className="primary-button" onClick={() => { setData(readCommunityData()); start('after') }}>Take follow-up assessment<ArrowRight size={15} /></button></div></> :
        <><h2>Initial score: {previousBefore?.score ?? '—'}/{assessmentQuestions.length} · Final score: {result.score}/{assessmentQuestions.length}</h2><p className="improvement">Improvement: {previousBefore ? `${result.score * 10 - previousBefore.score * 10} percentage points` : 'No matching baseline found'}</p><p>Personal result only; it is not a community-wide measure.</p><div className="topic-results">{assessmentQuestions.map((question) => <span className={finalAttempt?.topicResults?.[question.topic] ? 'topic-understood' : 'topic-review'} key={question.topic}>{question.topic}: {finalAttempt?.topicResults?.[question.topic] ? 'Understood' : 'Review'}</span>)}</div></>}
      <button className="secondary-button" onClick={() => { setResult(null); setData(readCommunityData()) }}><RotateCcw size={15} />View assessment options</button>
    </section>}
    {!latestBefore && data.assessments.length > 0 && <section className="panel"><h2>Earlier attempts</h2><p>{data.assessments.length} personal assessments recorded in this browser.</p></section>}
  </div>
}

const surveyQuestions = [
  { id: 'phishing', topic: 'Phishing awareness', text: 'How familiar are you with phishing messages?', options: ['Know how to recognize them', 'Have heard of them, unsure of signs', 'Not familiar'] },
  { id: 'digitalArrest', topic: 'Digital arrest scams', text: 'Before today, had you heard about digital arrest scams?', options: ['Yes, and I know common warning signs', 'Heard of them, not sure of the signs', 'No'] },
  { id: 'otp', topic: 'OTP fraud', text: 'Should you tell an unsolicited caller an OTP?', options: ['No', 'Only if they say they are support', 'Not sure'] },
  { id: 'permissions', topic: 'App permissions', text: 'Do you review app permissions before granting sensitive access?', options: ['Usually', 'Sometimes', 'Rarely / not sure'] },
  { id: 'exposure', topic: 'Suspicious message exposure', text: 'Have you received a message you suspected was a scam?', options: ['Yes', 'No', 'Prefer not to say'] },
  { id: 'confidence', topic: 'Confidence', text: 'How confident are you identifying a suspicious link?', options: ['Confident', 'Somewhat confident', 'Not confident'] },
  { id: 'reporting', topic: 'Reporting knowledge', text: 'Do you know where to report suspected financial cyber fraud in India?', options: ['Yes, including 1930 / official portal', 'Know one route, not sure of details', 'No'] },
]

export function CommunitySurveyPage() {
  const [submitted, setSubmitted] = useState(() => sessionStorage.getItem('sentinel-survey-submitted') === 'true')
  const [consent, setConsent] = useState(false)
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [data, setData] = useState(readCommunityData)
  const exportCsv = () => {
    const rows = [['Response ID', 'Submitted at', ...surveyQuestions.map((question) => question.topic)]]
    data.surveys.forEach((response) => rows.push([response.id, response.createdAt, ...surveyQuestions.map((question) => response.answers[question.id] || 'Skipped')]))
    downloadCsv('netshield-community-survey.csv', rows)
  }
  const submit = () => {
    if (!consent || submitted || sessionStorage.getItem('sentinel-survey-submitted') === 'true') return
    const response = { id: crypto.randomUUID(), answers, createdAt: new Date().toISOString() }
    const next = { ...data, surveys: [...data.surveys, response] }
    writeCommunityData(next)
    sessionStorage.setItem('sentinel-survey-submitted', 'true')
    setData(next); setSubmitted(true)
  }
  const analytics = surveyQuestions.map((question) => {
    const known = data.surveys.filter((response) => response.answers[question.id])
    const knowledgeGap = known.filter((response) => /not |unsure|rarely|sometimes/i.test(response.answers[question.id])).length
    return { ...question, answered: known.length, gap: known.length ? Math.round((knowledgeGap / known.length) * 100) : 0 }
  })

  return <div className="page"><div className="page-heading"><div><div className="eyebrow">VOLUNTARY · ANONYMOUS · LOCAL ONLY</div><h1>Community survey</h1><p>Share awareness feedback without providing personal identifiers.</p></div><button className="secondary-button" onClick={exportCsv} disabled={!data.surveys.length}><Download size={15} />Export CSV</button></div>
    <div className="privacy-notice"><Info size={18} /><p>Consent is voluntary. This survey collects no name, phone, email or free-text personal details. Responses are saved only in this browser; they are not sent to a shared server and do not represent the wider community.</p></div>
    {submitted ? <section className="panel survey-confirm"><Check size={24} /><h2>Response recorded in this browser</h2><p>Thanks for participating. This local response is visible only in this browser’s survey dashboard.</p></section> :
      <section className="panel survey-form"><h2>Cybersecurity awareness questions</h2><p className="survey-hint">Answer any questions you choose; others can be skipped.</p>{surveyQuestions.map((question) => <fieldset className="survey-question" key={question.id}><legend>{question.text}</legend><select value={answers[question.id] || ''} onChange={(event) => setAnswers({ ...answers, [question.id]: event.target.value })}><option value="">Skip this question</option>{question.options.map((option) => <option key={option}>{option}</option>)}</select></fieldset>)}<label className="consent-label"><input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />I understand this voluntary response is stored locally in this browser only.</label><button className="primary-button" disabled={!consent || !Object.keys(answers).length} onClick={submit}>Submit anonymous response<ArrowRight size={15} /></button></section>}
    <section className="panel survey-analytics"><div className="panel-heading"><div><h2>Local response summary</h2><p>Only responses saved in this browser · n = {data.surveys.length}</p></div></div>
      {data.surveys.length ? <div className="topic-bars">{analytics.map((item) => <div className="topic-bar" key={item.id}><div><strong>{item.topic}</strong><span>{item.answered} responses · {item.gap}% selected unsure/limited-awareness answers</span></div><div className="bar-track"><i style={{ width: `${item.gap}%` }} /></div></div>)}</div> : <div className="empty-state"><div className="empty-icon"><ShieldCheck size={22} /></div><h2>No community responses collected yet</h2><p>Responses will appear here only after people submit the survey in this browser.</p></div>}
    </section>
  </div>
}

function downloadCsv(filename: string, rows: string[][]) {
  const csv = rows.map((row) => row.map((field) => `"${field.replace(/"/g, '""')}"`).join(',')).join('\r\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
  const href = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = href; link.download = filename; link.click()
  URL.revokeObjectURL(href)
}

type TestCase = { name: string; kind: 'message' | 'url' | 'app'; sample: string; malicious: boolean; app?: AppFormData }
const detectionCases: TestCase[] = [
  { name: 'Digital arrest threat', kind: 'message', sample: 'CBI has issued an arrest warrant. Stay on this video call and transfer ₹25,000 to avoid arrest.', malicious: true },
  { name: 'Bank phishing', kind: 'message', sample: 'Your bank account will be blocked today. Verify your credentials immediately at http://secure-bank-example.xyz/login', malicious: true },
  { name: 'OTP and UPI PIN theft', kind: 'message', sample: 'Your refund is pending. Share your OTP and UPI PIN to receive the payment.', malicious: true },
  { name: 'Fake job registration fee', kind: 'message', sample: 'Congratulations, you won a job. Pay the processing fee immediately to claim your offer.', malicious: true },
  { name: 'Normal appointment reminder', kind: 'message', sample: 'Your appointment is confirmed for tomorrow at 10 AM. Thank you.', malicious: false },
  { name: 'Routine delivery update', kind: 'message', sample: 'Your parcel is out for delivery. Thank you for choosing our service.', malicious: false },
  { name: 'Harmless police reference', kind: 'message', sample: 'The police station is near the court. My appointment is at 10 AM.', malicious: false },
  { name: 'Neutral reserved URL', kind: 'url', sample: 'https://www.example.com/', malicious: false },
  { name: 'Lookalike payment domain', kind: 'url', sample: 'https://paypa1-example.com/login', malicious: true },
  { name: 'Shortened URL', kind: 'url', sample: 'https://bit.ly/abc123', malicious: true },
  { name: 'Plain HTTP address', kind: 'url', sample: 'http://example.com/', malicious: false },
  { name: 'IP host with login path', kind: 'url', sample: 'http://192.0.2.15/login', malicious: true },
  { name: 'Unknown finance app with sensitive permissions', kind: 'app', sample: 'Unknown APK · SMS + Accessibility + notification access', malicious: true, app: { name: 'SecurePay Helper', packageName: 'example.unknown.app', source: 'Unknown APK site', officialStore: 'no', publisher: '', permissions: ['SMS access', 'Accessibility service', 'Notification access'], description: 'Banking helper' } },
  { name: 'Weather app with location only', kind: 'app', sample: 'Official store · location permission only', malicious: false, app: { name: 'Weather', packageName: 'example.weather', source: 'Official app store', officialStore: 'yes', publisher: 'Example publisher', permissions: ['Location'], description: 'Local forecast' } },
]

function calculateMetrics(cases: TestCase[]): Metrics {
  let tp = 0, tn = 0, fp = 0, fn = 0
  cases.forEach((item) => {
    const score = item.kind === 'message' ? analyzeMessage(item.sample).score : item.kind === 'url' ? analyzeUrl(item.sample).score : item.app ? analyzeApp(item.app).score : 0
    const predicted = score >= 40
    if (item.malicious && predicted) tp += 1
    else if (!item.malicious && !predicted) tn += 1
    else if (!item.malicious && predicted) fp += 1
    else fn += 1
  })
  const safeDivide = (numerator: number, denominator: number) => denominator ? numerator / denominator : 0
  return { tp, tn, fp, fn, precision: safeDivide(tp, tp + fp), recall: safeDivide(tp, tp + fn), accuracy: safeDivide(tp + tn, cases.length) }
}

export function DetectionLabPage() {
  const [metrics, setMetrics] = useState<Metrics | null>(() => readCommunityData().testRun?.metrics || null)
  const run = () => {
    const nextMetrics = calculateMetrics(detectionCases)
    const data = { ...readCommunityData(), testRun: { ranAt: new Date().toISOString(), metrics: nextMetrics } }
    writeCommunityData(data); setMetrics(nextMetrics)
  }
  return <div className="page"><div className="page-heading"><div><div className="eyebrow">LOCAL RULE VALIDATION</div><h1>Detection testing lab</h1><p>Run a fixed set of fictional and reserved examples against the current heuristic engine.</p></div><button className="primary-button" onClick={run}><RotateCcw size={15} />Run test dataset</button></div>
    <div className="privacy-notice"><AlertTriangle size={18} /><p>Metrics describe only this curated dataset and threshold (score ≥ 40). They are not estimates of real-world detection accuracy. Example addresses are never opened or fetched.</p></div>
    {metrics ? <><div className="stat-grid"><Metric label="True positives" value={metrics.tp} /><Metric label="True negatives" value={metrics.tn} /><Metric label="False positives" value={metrics.fp} /><Metric label="False negatives" value={metrics.fn} /></div><div className="stat-grid"><Metric label="Precision" value={`${(metrics.precision * 100).toFixed(1)}%`} /><Metric label="Recall" value={`${(metrics.recall * 100).toFixed(1)}%`} /><Metric label="Accuracy" value={`${(metrics.accuracy * 100).toFixed(1)}%`} /><Metric label="Dataset" value={`${detectionCases.length} cases`} /></div></> : <div className="empty-state"><div className="empty-icon"><Info size={22} /></div><h2>Test run not performed</h2><p>Run the fictional test set to compute actual metrics for this browser session.</p></div>}
    <section className="panel test-cases"><h2>Curated evaluation cases</h2>{detectionCases.map((item) => <article key={item.name}><div><strong>{item.name}</strong><span>{item.kind} · expected {item.malicious ? 'suspicious' : 'benign'}</span></div><code>{item.sample}</code></article>)}</section>
  </div>
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return <article className="stat-card"><span>{label}</span><strong>{value}</strong></article>
}

export function ImpactDashboardPage() {
  const [data] = useState(readCommunityData)
  const history = getHistory()
  const pairs = data.assessments.filter((item) => item.phase === 'before').flatMap((before) => {
    const after = data.assessments.find((item) => item.phase === 'after' && item.pairId === before.pairId)
    return after ? [after.score / after.total * 100 - before.score / before.total * 100] : []
  })
  const averageImprovement = pairs.length ? pairs.reduce((sum, value) => sum + value, 0) / pairs.length : null
  const commonGaps = surveyQuestions.map((question) => {
    const responses = data.surveys.map((response) => response.answers[question.id]).filter(Boolean)
    const gaps = responses.filter((answer) => /not |unsure|rarely|sometimes/i.test(answer)).length
    return { topic: question.topic, count: responses.length, gapPercent: responses.length ? Math.round(gaps / responses.length * 100) : 0 }
  }).filter((item) => item.count).sort((a, b) => b.gapPercent - a.gapPercent)
  const exportSummary = () => downloadCsv('netshield-project-summary.csv', [
    ['Metric', 'Value', 'Scope'],
    ['Total scans', String(history.length), 'Local browser technical usage'],
    ['Lessons completed', String(data.completedLessons.length), 'Local browser learning'],
    ['Assessment attempts', String(data.assessments.length), 'Personal learning only'],
    ['Survey responses', String(data.surveys.length), 'This browser only; not shared community responses'],
    ['Average assessment improvement (percentage points)', averageImprovement === null ? 'No data' : averageImprovement.toFixed(1), 'Matched before/after attempts'],
    ['Detection test run', data.testRun ? new Date(data.testRun.ranAt).toISOString() : 'Not run', 'Curated dataset only'],
  ])
  return <div className="page"><div className="page-heading"><div><div className="eyebrow">MEASURED LOCAL ACTIVITY</div><h1>Project impact dashboard</h1><p>Technical use, individual learning and voluntary survey activity are reported separately.</p></div><div className="filter-row"><button className="secondary-button" onClick={exportSummary}><Download size={15} />Export CSV</button><button className="secondary-button" onClick={() => window.print()}><Printer size={15} />Print summary</button></div></div>
    <div className="impact-section"><h2>Technical application usage</h2><div className="stat-grid"><Metric label="Scans performed" value={history.length} /><Metric label="Lessons completed" value={data.completedLessons.length} /><Metric label="Detection test cases" value={data.testRun ? detectionCases.length : 'Not run'} /></div></div>
    <div className="impact-section"><h2>Learning outcomes · personal only</h2><div className="stat-grid"><Metric label="Assessment attempts" value={data.assessments.length} /><Metric label="Matched before/after pairs" value={pairs.length} /><Metric label="Average score change" value={averageImprovement === null ? 'No paired data' : `${averageImprovement.toFixed(1)} percentage points`} /></div></div>
    <div className="impact-section"><h2>Community participation · local browser only</h2><div className="stat-grid"><Metric label="Survey responses on this browser" value={data.surveys.length} /></div>{data.surveys.length ? <div className="panel topic-bars">{commonGaps.map((item) => <div className="topic-bar" key={item.topic}><div><strong>{item.topic}</strong><span>{item.gapPercent}% selected unsure / limited awareness · n = {item.count}</span></div><div className="bar-track"><i style={{ width: `${item.gapPercent}%` }} /></div></div>)}</div> : <div className="empty-state"><div className="empty-icon"><Info size={22} /></div><h2>No community responses collected yet</h2><p>This browser has no survey responses. Local data cannot represent a shared community.</p></div>}</div>
    <div className="impact-section"><h2>Detection test performance · curated cases</h2>{data.testRun ? <div className="stat-grid"><Metric label="Precision" value={`${(data.testRun.metrics.precision * 100).toFixed(1)}%`} /><Metric label="Recall" value={`${(data.testRun.metrics.recall * 100).toFixed(1)}%`} /><Metric label="Accuracy" value={`${(data.testRun.metrics.accuracy * 100).toFixed(1)}%`} /></div> : <p>No local test run recorded. Run the Detection Testing Lab to calculate dataset metrics.</p>}</div>
    <p className="privacy-notice"><ShieldCheck size={18} />All numbers are derived from this browser’s local records; there is no shared collection endpoint.</p>
  </div>
}

export function IndiaHelpPage() {
  return <div className="page"><div className="page-heading"><div><div className="eyebrow">INDIA · OFFICIAL RESOURCES</div><h1>Cybercrime help centre</h1><p>Educational information to help you act quickly and verify independently.</p></div></div>
    <div className="digital-alert"><AlertTriangle size={22} /><div><strong>Someone demanding money to avoid arrest?</strong><p>Do not pay based on the demand. End the interaction and verify through official channels. Government agencies do not require a “verification transfer” to avoid arrest.</p></div></div>
    <section className="panel help-steps"><h2>If money or payment credentials may be compromised</h2><ol><li>Contact your bank or payment provider immediately using its official app, card or website contact details.</li><li>For suspected financial cyber fraud, call <strong>1930</strong> promptly and submit a report through the official National Cyber Crime Reporting Portal.</li><li>Preserve transaction IDs, timestamps, screenshots, messages, phone numbers and payment references. Do not edit original evidence.</li><li>Change affected passwords from a trusted device, revoke unknown sessions and secure your email and payment accounts.</li><li>If there is immediate physical danger, contact emergency services at <strong>112</strong>.</li></ol><p>Procedures and response times are determined by the relevant official services. NetShield is not a government service and cannot submit a report for you.</p></section>
    <section className="resources-panel"><h2>Official links</h2><p>Each external destination opens only after you choose a link.</p><div className="resource-links"><a href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer">National Cyber Crime Reporting Portal <ExternalLink size={15} /></a><a href="tel:1930">Cybercrime helpline 1930 <ExternalLink size={15} /></a><a href="tel:112">Emergency number 112 <ExternalLink size={15} /></a><a href="https://www.cert-in.org.in/" target="_blank" rel="noreferrer">CERT-In <ExternalLink size={15} /></a><a href="https://www.rbi.org.in/" target="_blank" rel="noreferrer">Reserve Bank of India <ExternalLink size={15} /></a></div></section>
  </div>
}

