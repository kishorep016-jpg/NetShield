import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { Link, NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom'
import {
  AlertTriangle, AppWindow, ArrowLeft, ArrowRight, BarChart3, Check,
  CheckCircle2, ChevronDown, ClipboardCheck, Download, ExternalLink, FileText,
  GraduationCap, History, Home, Info, Link2, LifeBuoy, Menu, Moon, MessageSquareText, MoonStar,
  Activity, Users,
  RefreshCw, Search, Settings, ShieldCheck, Sun, Trash2, Upload, X,
} from 'lucide-react'
import { analyzeApp, analyzeMessage, analyzeUrl } from './detection'
import { clearHistory, deleteScan, getHistory, getSetting, saveScan, setSetting } from './storage'
import { AwarenessAssessmentPage, CommunitySurveyPage, DetectionLabPage, ImpactDashboardPage, IndiaHelpPage } from './community'
import { clearCommunityData, completeLesson, getCompletedLessons, getCommunityDataForBackup, importCommunityData } from './communityStorage'
import type { AppFormData, ScanResult } from './types'
import './App.css'

const ThreatChart = lazy(() => import('./ThreatChart'))

const scanExamples = {
  message: [
    'Delivery update: Your parcel is scheduled to arrive on Thursday between 2:00 and 4:00 PM. You can reschedule through the carrier’s official app.',
    'Today only: an unfamiliar partner offers a free gift through this limited-time promotion. Claim it before the offer expires.',
    'Bank security alert: Your bank account will be blocked today. Verify your account and enter your password at https://secure-bank-example.invalid:8443/verify to restore access.',
    'CBI NOTICE: Your Aadhaar is linked to an illegal parcel and a digital arrest warrant has been issued. Pay ₹25,000 immediately to avoid arrest. Keep this confidential and do not tell your family.',
  ],
  url: [
    'https://www.gov.uk/',
    'https://promo.member.limited-time-offer.example.invalid/verify',
    'https://secure-bank-example.invalid:8443/verify',
    'http://paypal-paypa1-login-account-update.example.invalid/login?redirect=https%3A%2F%2Fbank.example.invalid',
  ],
} as const

const navSections = [
  { title: 'OVERVIEW', items: [{ to: '/', label: 'Home', icon: Home }, { to: '/scan', label: 'Scan', icon: Search }] },
  { title: 'SECURITY', items: [{ to: '/message', label: 'Message Analyzer', icon: MessageSquareText }, { to: '/url', label: 'URL Analyzer', icon: Link2 }, { to: '/app', label: 'App Safety', icon: AppWindow }, { to: '/threats', label: 'Threat Intelligence', icon: BarChart3 }, { to: '/history', label: 'Scan History', icon: History }] },
  { title: 'LEARNING', items: [{ to: '/awareness', label: 'Awareness Centre', icon: FileText }, { to: '/quiz', label: 'Security Quiz', icon: ClipboardCheck }, { to: '/checklist', label: 'Safety Checklist', icon: CheckCircle2 }] },
  { title: 'COMMUNITY', items: [{ to: '/assessment', label: 'Awareness Assessment', icon: GraduationCap }, { to: '/survey', label: 'Community Survey', icon: Users }, { to: '/testing-lab', label: 'Detection Testing Lab', icon: Activity }, { to: '/impact', label: 'Project Impact', icon: BarChart3 }, { to: '/help', label: 'Cybercrime Help', icon: LifeBuoy }] },
  { title: 'SYSTEM', items: [{ to: '/settings', label: 'Settings', icon: Settings }, { to: '/about', label: 'About', icon: Info }] },
]

const pageTitles: Record<string, string> = {
  '/': 'Home', '/scan': 'Unified scanner', '/message': 'Message analyzer', '/url': 'URL analyzer',
  '/app': 'App safety', '/threats': 'Threat intelligence', '/history': 'Scan history',
  '/awareness': 'Awareness centre', '/quiz': 'Security quiz', '/checklist': 'Safety checklist',
  '/assessment': 'Awareness assessment', '/survey': 'Community survey', '/testing-lab': 'Detection testing lab', '/impact': 'Project impact', '/help': 'Cybercrime help centre',
  '/settings': 'Settings', '/about': 'About NETSHIELD',
}

function App() {
  const [dark, setDark] = useState(() => String(getSetting('theme', 'light')) === 'dark')
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  useEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])

  const toggleTheme = () => {
    const next = !dark
    setDark(next)
    setSetting('theme', next ? 'dark' : 'light')
  }

  return (
    <div className="app-shell">
      {mobileOpen && <button className="mobile-backdrop" aria-label="Close navigation" onClick={() => setMobileOpen(false)} />}
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`}>
        <div className="brand">
          <Link to="/" className="brand-home" aria-label="Go to homepage" onClick={() => setMobileOpen(false)}>
            <span className="brand-mark"><ShieldCheck size={20} /></span>
            <span><strong>NETSHIELD</strong><small>Stay Alert. Stay Protected.</small></span>
          </Link>
          <button className="icon-button close-mobile" onClick={() => setMobileOpen(false)} aria-label="Close menu"><X size={18} /></button>
        </div>
        <nav className="nav" aria-label="Primary navigation">
          {navSections.map((section) => (
            <div className="nav-section" key={section.title}>
              <div className="nav-title">{section.title}</div>
              {section.items.map((item) => (
                <NavLink key={item.to} to={item.to} end={item.to === '/'} onClick={() => setMobileOpen(false)} className={({ isActive }) => `nav-item ${isActive ? 'active' : ''}`}>
                  <item.icon size={18} strokeWidth={1.8} /><span>{item.label}</span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>
        <div className="sidebar-footer">
          <span className="status-dot" /> Local analysis active
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <button className="icon-button menu-button" onClick={() => setMobileOpen(true)} aria-label="Open menu"><Menu size={20} /></button>
          <div className="breadcrumb">
            <span>NETSHIELD</span><span>/</span><strong>{pageTitles[location.pathname] || 'Analysis report'}</strong>
          </div>
          <button className="theme-button" onClick={toggleTheme} aria-label={`Switch to ${dark ? 'light' : 'dark'} theme`}>
            {dark ? <Sun size={17} /> : <Moon size={17} />}<span>{dark ? 'Light' : 'Dark'}</span>
          </button>
        </header>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/scan" element={<ScannerPage key="unified" initialType="message" unified />} />
          <Route path="/message" element={<ScannerPage key="message" initialType="message" />} />
          <Route path="/url" element={<ScannerPage key="url" initialType="url" />} />
          <Route path="/app" element={<ScannerPage key="app" initialType="app" />} />
          <Route path="/result/:id" element={<ResultPage />} />
          <Route path="/threats" element={<ThreatPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/awareness" element={<AwarenessPage />} />
          <Route path="/quiz" element={<QuizPage />} />
          <Route path="/checklist" element={<ChecklistPage />} />
          <Route path="/assessment" element={<AwarenessAssessmentPage />} />
          <Route path="/survey" element={<CommunitySurveyPage />} />
          <Route path="/testing-lab" element={<DetectionLabPage />} />
          <Route path="/impact" element={<ImpactDashboardPage />} />
          <Route path="/help" element={<IndiaHelpPage />} />
          <Route path="/settings" element={<SettingsPage dark={dark} toggleTheme={toggleTheme} />} />
          <Route path="/about" element={<AboutPage />} />
        </Routes>
      </main>
    </div>
  )
}

function ScannerPage({ initialType, unified = false }: { initialType: 'message' | 'url' | 'app'; unified?: boolean }) {
  const [type, setType] = useState(initialType)
  const location = useLocation()
  useEffect(() => {
    if (location.hash === '#digital-arrest') {
      requestAnimationFrame(() => document.getElementById('digital-arrest')?.scrollIntoView({ behavior: 'smooth' }))
    }
  }, [location.hash])
  const title = unified ? 'Unified security scanner' : initialType === 'message' ? 'Message analyzer' : initialType === 'url' ? 'URL analyzer' : 'Application safety'
  const description = unified
    ? 'Choose a message, website address or app permission profile to assess.'
    : initialType === 'message'
      ? 'Inspect suspicious SMS, emails, chat messages and social-engineering attempts.'
      : initialType === 'url'
        ? 'Inspect a URL locally. NetShield never opens or fetches the address.'
        : 'Review app permissions and their combinations; this is not APK malware scanning.'
  return <div className="page">
    <div className="page-heading"><div><div className="eyebrow">{unified ? 'ONE PLACE · THREE SCANNERS' : 'LOCAL PRELIMINARY ASSESSMENT'}</div><h1>{title}</h1><p>{description}</p></div></div>
    <ScanWorkspace type={type} setType={setType} unified={unified} />
    {!unified && <ScannerContext type={initialType} />}
  </div>
}

function HomePage() {
  const [tipIndex, setTipIndex] = useState(0)
  const navigate = useNavigate()
  const historyCount = getHistory().length
  const lessonsCount = getCompletedLessons().length
  const tips = [
    'Pause when a message creates urgency. Verify through a channel you find independently.',
    'Never share an OTP or UPI PIN with a caller, even if they claim to be support.',
    'HTTPS encrypts a connection; it does not prove that the website is genuine.',
    'An official agency will not demand money on a video call to avoid arrest.',
  ]
  const miniQuestions = [
    { question: 'A caller demands an OTP to release a refund. What is safest?', options: ['Share it if they sound official', 'Do not share it; verify independently'], correct: 1, explanation: 'Never disclose an OTP to a caller. Contact the provider using its official app or contact details.' },
    { question: 'Does HTTPS prove a website belongs to your bank?', options: ['Yes, HTTPS proves ownership', 'No, it only encrypts the connection'], correct: 1, explanation: 'HTTPS does not establish that a site is authentic. Check the domain independently.' },
    { question: 'A stranger asks you to pay to avoid a video-call arrest. What should you do?', options: ['Pay the requested amount', 'Disconnect and verify independently'], correct: 1, explanation: 'Do not pay based on an arrest threat. Verify through official channels.' },
  ]
  const [miniIndex, setMiniIndex] = useState(0)
  const [miniAnswer, setMiniAnswer] = useState<number | null>(null)
  const advanceMiniQuiz = () => {
    setMiniIndex((index) => (index + 1) % miniQuestions.length)
    setMiniAnswer(null)
  }
  const scrollTo = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  const miniQuestion = miniQuestions[miniIndex]
  return (
    <div className="page home-page">
      <section className="landing-hero">
        <div className="landing-copy">
          <div className="eyebrow hero-eyebrow">STAY ALERT. STAY PROTECTED.</div>
          <h1>Make room for<br />a safer <em>decision.</em></h1>
          <p>Take a clearer second look at suspicious messages, links and app permissions—with private, browser-local checks and honest limits.</p>
          <div className="landing-actions">
            <button className="primary-button" onClick={() => navigate('/scan')}>Start a local check <ArrowRight size={16} /></button>
            <button className="secondary-button" onClick={() => navigate('/awareness')}>Explore the field guide <ArrowRight size={16} /></button>
          </div>
          <div className="hero-assurances"><span><ShieldCheck size={15} />Stays in this browser</span><span>No live threat feed or verdicts</span></div>
        </div>
        <aside className="landing-art" aria-label="Three checks to make before acting on a suspicious message">
          <div className="signal-board">
            <div className="signal-board-top"><span><i className="status-dot" />PRIVATE BY DEFAULT</span><small>FIELD NOTE · 01</small></div>
            <div className="signal-board-heading"><div className="eyebrow">A MOMENT TO VERIFY</div><h2>Before you act,<br />take a second look.</h2></div>
            <ol className="signal-list">
              <li><span className="signal-step">01</span><span className="signal-icon"><MessageSquareText size={17} /></span><span><strong>Notice the pressure</strong><small>Urgency, secrecy, money requests</small></span><ArrowRight size={15} /></li>
              <li><span className="signal-step">02</span><span className="signal-icon"><Link2 size={17} /></span><span><strong>Check what you can verify</strong><small>Sender, address, app permissions</small></span><ArrowRight size={15} /></li>
              <li><span className="signal-step">03</span><span className="signal-icon"><ShieldCheck size={17} /></span><span><strong>Choose your next step</strong><small>Pause or verify through an official channel</small></span><ArrowRight size={15} /></li>
            </ol>
            <div className="signal-board-foot"><span>YOUR CONTENT ISN'T UPLOADED</span><span>ON-DEVICE CHECKS</span></div>
          </div>
        </aside>
      </section>

      <section className="home-section" id="security-tools">
        <div className="section-heading"><div><div className="eyebrow">A TOOL FOR THE MOMENT</div><h2>Start with what you want to check.</h2><p>Focused tools, practical learning and no claims beyond what a local check can tell you.</p></div><button className="text-link" onClick={() => navigate('/scan')}>Open unified scanner <ArrowRight size={15} /></button></div>
        <div className="landing-feature-grid">
          <FeatureCard tone="unified" label="ONE PLACE" icon={<ShieldCheck />} title="Unified scanner" text="Bring a message, a website address or an app-permission profile into one local workflow." action="Choose a check" onClick={() => navigate('/scan')} />
          <FeatureCard tone="message" label="MESSAGE ANALYSIS" icon={<MessageSquareText />} title="Suspicious messages" text="Review urgency, impersonation, money pressure and requests for credentials." action="Analyze a message" onClick={() => navigate('/message')} />
          <FeatureCard tone="url" label="URL ANALYSIS" icon={<Link2 />} title="Website addresses" text="Inspect hostnames and common warning signs without visiting the destination." action="Inspect an address" onClick={() => navigate('/url')} />
          <FeatureCard tone="app" label="APPLICATION SAFETY" icon={<AppWindow />} title="App permissions" text="Consider an app’s source and permission combinations, with clear limits." action="Review app safety" onClick={() => navigate('/app')} />
          <FeatureCard tone="learning" label="CYBERSECURITY LEARNING" icon={<GraduationCap />} title="Build safer habits" text="Explore practical scam guides, short quizzes and a personal safety checklist." action="Open the field guide" onClick={() => navigate('/awareness')} />
        </div>
      </section>

      <section className="how-it-works">
        <div className="how-heading"><div className="eyebrow">A USEFUL SECOND LOOK</div><h2>Signals to consider.<br />Not a verdict to trust.</h2><p>NetShield helps organize what to notice—your judgment and independent verification still matter.</p></div>
        <div className="how-steps">
          <article><span>01</span><div><h3>Bring a question</h3><p>Paste a message or address, or describe an app and its requested permissions.</p></div></article>
          <article><span>02</span><div><h3>Review the signals</h3><p>See the patterns a local heuristic notices, along with evidence and limitations.</p></div></article>
          <article><span>03</span><div><h3>Decide with care</h3><p>Pause, check through a channel you find independently, and use official help when needed.</p></div></article>
        </div>
      </section>

      <section className="home-mid-grid">
        <article className="mini-quiz-card">
          <div className="eyebrow">QUICK SECURITY CHECK · {miniIndex + 1}/{miniQuestions.length}</div>
          <h2>{miniQuestion.question}</h2>
          <div className="mini-quiz-options">{miniQuestion.options.map((option, index) => <button key={option} className={miniAnswer === index ? (index === miniQuestion.correct ? 'right' : 'wrong') : ''} onClick={() => setMiniAnswer(index)} disabled={miniAnswer !== null}>{option}</button>)}</div>
          {miniAnswer !== null && <div className="mini-feedback"><strong>{miniAnswer === miniQuestion.correct ? 'That’s right.' : 'Not quite.'}</strong><p>{miniQuestion.explanation}</p><button className="text-link" onClick={advanceMiniQuiz}>Next question <ArrowRight size={14} /></button></div>}
        </article>
        <article className="tip-card">
          <div className="eyebrow">A MOMENT OF AWARENESS</div><h2>One useful reminder</h2>
          <p key={tipIndex} className="rotating-tip">{tips[tipIndex]}</p>
          <button className="secondary-button" onClick={() => setTipIndex((index) => (index + 1) % tips.length)}>Next tip <RefreshCw size={14} /></button>
        </article>
      </section>

      <section className="home-impact-strip" aria-label="Your local activity">
        <div><strong>{historyCount}</strong><span>scans saved in this browser</span></div>
        <div><strong>{lessonsCount}</strong><span>lessons marked complete</span></div>
        <small>Personal local activity only. These numbers are not community-wide statistics.</small>
      </section>

      <section className="awareness-why">
        <div><div className="eyebrow">WHY AWARENESS MATTERS</div><h2>Confidence comes from knowing what to check.</h2></div>
        <p>Scams often rely on pressure, trust and confusion. NetShield helps you pause, understand the warning signs and verify claims independently. Its scores are preliminary guidance—not a verdict.</p>
        <button className="secondary-button" onClick={() => scrollTo('security-tools')}>Explore the checks <ArrowRight size={15} /></button>
      </section>

      <section className="home-emergency">
        <div><div className="eyebrow">NEED TO REPORT FINANCIAL CYBER FRAUD?</div><h2>Act promptly. Use official channels.</h2><p>Contact your bank or payment provider and call India’s cybercrime helpline.</p></div>
        <a className="emergency-number" href="tel:1930">1930</a>
        <a className="primary-button" href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer">Open reporting portal <ExternalLink size={15} /></a>
      </section>
    </div>
  )
}

function FeatureCard({ icon, title, text, action, label, tone, onClick }: { icon: React.ReactNode; title: string; text: string; action: string; label: string; tone: string; onClick: () => void }) {
  return <button className={`landing-feature-card feature-${tone}`} onClick={onClick}><span className="feature-kicker">{label}</span><div className="feature-icon">{icon}</div><h3>{title}</h3><p>{text}</p><span className="feature-action">{action}<ArrowRight size={14} /></span></button>
}

function ScannerContext({ type }: { type: 'message' | 'url' | 'app' }) {
  if (type === 'message') return <div className="scanner-context" id="digital-arrest"><section className="panel"><div className="eyebrow">MESSAGE SIGNALS</div><h2>Look for pressure, impersonation and requests</h2><p>Analysis checks contextual patterns such as urgent threats, requests for OTPs or payment, suspicious links and social engineering. A single keyword is not proof of fraud.</p></section><section className="digital-arrest-note"><AlertTriangle size={20} /><div><strong>Digital arrest reminder</strong><p>Indian law enforcement does not arrest people through video calls or demand money to avoid arrest. End suspicious calls and verify independently through official channels.</p></div></section></div>
  if (type === 'url') return <div className="scanner-context"><section className="panel"><div className="eyebrow">SAFE URL INSPECTION</div><h2>We inspect the text, not the website</h2><p>Submitted addresses are parsed locally. NetShield never visits or fetches them. HTTPS means the connection is encrypted; it does not prove that a website is genuine.</p></section></div>
  return <div className="scanner-context"><section className="panel"><div className="eyebrow">PERMISSIONS NEED CONTEXT</div><h2>What sensitive permissions can expose</h2><div className="permission-explanations"><p><strong>SMS &amp; notifications</strong><span>May expose one-time codes and private messages.</span></p><p><strong>Accessibility &amp; overlays</strong><span>Can allow broad interaction with screens or deceptive overlays.</span></p><p><strong>Contacts &amp; files</strong><span>Can expose personal records and stored documents.</span></p><p><strong>Camera, microphone &amp; location</strong><span>Access should make sense for the app’s actual purpose.</span></p></div><p className="app-limitation">This is a manual permission assessment. It does not scan APK files or certify installed apps.</p></section></div>
}

function ScanWorkspace({ type, setType, unified = false }: { type: 'message' | 'url' | 'app'; setType: (type: 'message' | 'url' | 'app') => void; unified?: boolean }) {
  const navigate = useNavigate()
  const [input, setInput] = useState('')
  const [error, setError] = useState('')
  const exampleIndexes = useRef({ message: 0, url: 0 })
  const [app, setApp] = useState<AppFormData>({ name: '', packageName: '', source: '', officialStore: 'unknown', publisher: '', permissions: [], description: '' })
  const permissions = ['SMS access', 'Accessibility service', 'Contacts', 'Microphone', 'Camera', 'Location', 'Notification access', 'Display over other apps', 'Device administrator', 'Call logs', 'Install unknown apps', 'Read notifications', 'File access']

  const runScan = () => {
    let result: ScanResult
    if (type === 'message') {
      if (!input.trim()) { setError('Enter a suspicious message to analyze.'); return }
      result = analyzeMessage(input)
    } else if (type === 'url') {
      if (!input.trim()) { setError('Enter a URL or website address.'); return }
      result = analyzeUrl(input)
    } else {
      if (!app.name.trim() && !app.packageName.trim()) { setError('Enter an application name or package name.'); return }
      result = analyzeApp(app)
    }
    setError('')
    saveScan(result)
    navigate(`/result/${result.id}`, { state: { result } })
  }

  const paste = async () => {
    try { setInput(await navigator.clipboard.readText()) } catch { setError('Clipboard permission was not available. Paste manually instead.') }
  }

  const loadExample = () => {
    if (type === 'app') return
    const examples = scanExamples[type]
    const index = exampleIndexes.current[type]
    setInput(examples[index])
    exampleIndexes.current[type] = (index + 1) % examples.length
    setError('')
  }

  return (
    <section className="scanner-card">
      {unified && <div className="scanner-tabs" role="tablist" aria-label="Scanner type">
        <button className={type === 'message' ? 'active' : ''} onClick={() => { setType('message'); setError('') }}><MessageSquareText size={16} />Message</button>
        <button className={type === 'url' ? 'active' : ''} onClick={() => { setType('url'); setError('') }}><Link2 size={16} />URL</button>
        <button className={type === 'app' ? 'active' : ''} onClick={() => { setType('app'); setError('') }}><AppWindow size={16} />Application</button>
      </div>}
      {type !== 'app' ? (
        <div className="scanner-body">
          <label htmlFor="scan-input">{type === 'message' ? 'Suspicious message' : 'Website address'} <span>{input.length}/5000</span></label>
          <textarea id="scan-input" aria-describedby="scan-guidance" maxLength={5000} value={input} onChange={(e) => setInput(e.target.value)} placeholder={type === 'message' ? 'Paste an SMS, email or WhatsApp message here…' : 'https://example.com'} />
          <p className="scan-guidance" id="scan-guidance">{type === 'message' ? 'Include the surrounding context and sender wording. You can redact names, phone numbers and account details first.' : 'Paste the address as text. NetShield inspects it locally and never visits the destination.'}</p>
          {error && <div className="form-error" role="alert"><AlertTriangle size={15} />{error}</div>}
          <div className="scanner-actions">
            <button className="secondary-button" onClick={() => setInput('')}><RefreshCw size={15} />Clear</button>
            {type === 'message' || type === 'url' ? <button className="secondary-button" onClick={paste}><Upload size={15} />Paste</button> : null}
            <button className="sample-button" onClick={loadExample}>Try example</button>
            <button className="primary-button" onClick={runScan}>Analyze <ArrowRight size={16} /></button>
          </div>
        </div>
      ) : (
        <div className="app-form">
          <div className="form-grid">
            <label>Application name<input value={app.name} onChange={(e) => setApp({ ...app, name: e.target.value })} placeholder="e.g. SecurePay Helper" /></label>
            <label>Package name<input value={app.packageName} onChange={(e) => setApp({ ...app, packageName: e.target.value })} placeholder="com.example.app" /></label>
            <label>Download source<input value={app.source} onChange={(e) => setApp({ ...app, source: e.target.value })} placeholder="Website, APK link or app store" /></label>
            <label>Official app store
              <select value={app.officialStore} onChange={(e) => setApp({ ...app, officialStore: e.target.value as AppFormData['officialStore'] })}>
                <option value="unknown">Unknown</option><option value="yes">Yes</option><option value="no">No / unknown source</option>
              </select>
            </label>
            <label>Developer / publisher<input value={app.publisher} onChange={(e) => setApp({ ...app, publisher: e.target.value })} placeholder="Publisher name" /></label>
            <label>Suspicious behavior<textarea value={app.description} onChange={(e) => setApp({ ...app, description: e.target.value })} placeholder="Describe unexpected overlays, messages or remote access…" /></label>
          </div>
          <fieldset><legend>Requested permissions</legend><div className="permission-grid">
            {permissions.map((permission) => (
              <label className="check-label" key={permission}>
                <input type="checkbox" checked={app.permissions.includes(permission)} onChange={(e) => setApp({ ...app, permissions: e.target.checked ? [...app.permissions, permission] : app.permissions.filter((p) => p !== permission) })} />
                <span>{permission}</span>
              </label>
            ))}
          </div></fieldset>
          {error && <div className="form-error" role="alert"><AlertTriangle size={15} />{error}</div>}
          <div className="scanner-actions"><button className="primary-button" onClick={runScan}>Assess application <ArrowRight size={16} /></button></div>
        </div>
      )}
      <div className="privacy-line"><ShieldCheck size={14} /> Your analysis runs locally in your browser. Submitted content is not sent to an external AI service.</div>
    </section>
  )
}

function ResultPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { id } = location.pathname.match(/[^/]+$/)?.[0] ? { id: location.pathname.split('/').pop() } : { id: '' }
  const result = (location.state as { result?: ScanResult } | null)?.result || getHistory().find((item) => item.id === id)
  if (!result) return <div className="page"><EmptyState title="Result not found" text="This result is no longer available." action="Start a new scan" onAction={() => navigate('/scan')} /></div>

  const copy = () => navigator.clipboard.writeText(JSON.stringify(result, null, 2))
  const print = () => window.print()

  return (
    <div className="page result-page">
      <div className="report-header">
        <button className="back-button" onClick={() => navigate(-1)}><ArrowLeft size={16} />Back</button>
        <div className="report-actions">
          <button className="secondary-button" onClick={copy}><Check size={15} />Copy report</button>
          <button className="secondary-button" onClick={print}><Download size={15} />Print / PDF</button>
          <button className="primary-button" onClick={() => navigate(`/${result.type === 'message' ? 'message' : result.type === 'url' ? 'url' : 'app'}`)}><RefreshCw size={15} />Rescan</button>
        </div>
      </div>
      <section className="result-summary">
        <div>
          <div className="eyebrow">RISK ASSESSMENT</div>
          <h1>{result.score}<small>/100</small></h1>
          <span className={`risk-badge risk-${result.classification.toLowerCase().replace(' ', '-')}`}>{result.classification}</span>
        </div>
        <div className="meter-wrap">
          <div className="meter-label"><span>Risk level</span><strong>{result.confidence} confidence</strong></div>
          <div className="risk-meter" role="meter" aria-label="Heuristic risk score" aria-valuemin={0} aria-valuemax={100} aria-valuenow={result.score}><div style={{ width: `${result.score}%` }} /></div>
          <div className="meter-scale"><span>0</span><span>20</span><span>40</span><span>60</span><span>80</span><span>100</span></div>
          <p className="score-disclaimer">A local heuristic score—not the probability of fraud or proof that something is safe.</p>
        </div>
      </section>
      {result.digitalArrestProbability !== undefined && result.digitalArrestProbability > 0 && (
        <section className="digital-alert">
          <AlertTriangle size={22} />
          <div><strong>Digital arrest risk: {result.digitalArrestProbability}%</strong><p>Indian law enforcement agencies do not place people under arrest through video calls or demand money to avoid arrest. End suspicious calls and verify independently.</p></div>
        </section>
      )}
      <div className="report-grid">
        <section className="report-panel"><h2>Detected patterns</h2>{result.categories.length ? result.categories.map((category) => <span className="category-chip" key={category}>{category}</span>) : <p>No significant categories detected.</p>}</section>
        <section className="report-panel"><h2>Evidence</h2>
          {result.evidence.map((item, index) => (
            <div className={`evidence-item ${item.severity}`} key={`${item.label}-${index}`}><div className="evidence-icon">{item.severity === 'critical' ? <AlertTriangle size={16} /> : item.severity === 'warning' ? <Info size={16} /> : <ShieldCheck size={16} />}</div><div><strong>{item.label}</strong><p>{item.detail}</p>{item.snippet && <code>{item.snippet}</code>}</div></div>
          ))}
        </section>
        <section className="report-panel"><h2>Recommended actions</h2><ol className="recommendations">{result.recommendations.map((item) => <li key={item}><CheckCircle2 size={16} /><span>{item}</span></li>)}</ol></section>
        <section className="report-panel limitations"><h2>Limitations</h2>{result.limitations.map((item) => <p key={item}>• {item}</p>)}</section>
      </div>
    </div>
  )
}

function ThreatPage() {
  const history = getHistory()
  const navigate = useNavigate()
  const [days, setDays] = useState('30')
  const [category, setCategory] = useState('All')
  const [now] = useState(() => Date.now())
  const filtered = useMemo(() => {
    const cutoff = now - Number(days) * 86400000
    return history.filter((item) => new Date(item.createdAt).getTime() >= cutoff && (category === 'All' || item.categories.includes(category)))
  }, [history, days, category, now])
  const categories = [...new Set(history.flatMap((item) => item.categories))]
  const high = filtered.filter((item) => item.score >= 60).length
  const critical = filtered.filter((item) => item.score >= 80).length
  const counts = categories.map((name) => ({ name, value: filtered.filter((item) => item.categories.includes(name)).length })).filter((item) => item.value > 0)
  const most = counts.sort((a, b) => b.value - a.value)[0]?.name || 'None'

  return (
    <div className="page">
      <div className="page-heading"><div><div className="eyebrow">LOCAL SECURITY OVERVIEW</div><h1>Threat intelligence</h1><p>Statistics generated only from scans saved in this browser.</p></div>
        <div className="filter-row"><select value={days} onChange={(e) => setDays(e.target.value)}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="365">Last year</option></select><select value={category} onChange={(e) => setCategory(e.target.value)}><option>All</option>{categories.map((item) => <option key={item}>{item}</option>)}</select></div>
      </div>
      {filtered.length ? <>
        <div className="stat-grid">
          <Stat label="Total scans" value={filtered.length} />
          <Stat label="High-risk scans" value={high} />
          <Stat label="Critical-risk scans" value={critical} />
          <Stat label="Top category" value={most} />
        </div>
        <div className="dashboard-grid">
          <section className="panel"><div className="panel-heading"><div><h2>Threat category breakdown</h2><p>Actual scan detections</p></div></div>
            <div className="chart-wrap"><Suspense fallback={<div className="chart-loading">Loading local chart…</div>}><ThreatChart data={counts} /></Suspense></div>
          </section>
          <section className="panel"><div className="panel-heading"><h2>Recent activity</h2></div><ActivityList items={filtered.slice(0, 6)} /></section>
        </div>
      </> : <EmptyState title="No scan data for this filter" text="Run a local scan or adjust the date and category filters." action="Start a scan" onAction={() => navigate('/scan')} />}
    </div>
  )
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return <article className="stat-card"><span>{label}</span><strong>{value}</strong></article>
}

function HistoryPage() {
  const [history, setHistory] = useState(getHistory)
  const [query, setQuery] = useState('')
  const [risk, setRisk] = useState('All')
  const [sort, setSort] = useState('date')
  const navigate = useNavigate()
  const filtered = history.filter((item) =>
    `${item.title} ${item.inputPreview} ${item.categories.join(' ')}`.toLowerCase().includes(query.toLowerCase()) &&
    (risk === 'All' || item.classification === risk)
  ).sort((a, b) => sort === 'score' ? b.score - a.score : new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
  const remove = (id: string) => { deleteScan(id); setHistory(getHistory()) }
  const clear = () => { clearHistory(); setHistory([]) }
  const download = (format: 'json' | 'csv') => {
    const content = format === 'json' ? JSON.stringify(history, null, 2) : ['Date,Type,Title,Score,Classification,Categories','\n', ...history.map((item) => [item.createdAt,item.type,`"${item.title.replace(/"/g, '""')}"`,item.score,item.classification,`"${item.categories.join('; ')}"`].join(',')).join('\n')].join('')
    const blob = new Blob([content], { type: format === 'json' ? 'application/json' : 'text/csv' })
    const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = `netshield-history.${format}`; a.click(); URL.revokeObjectURL(url)
  }
  return (
    <div className="page">
      <div className="page-heading"><div><div className="eyebrow">PRIVATE LOCAL DATA</div><h1>Scan history</h1><p>{history.length} saved {history.length === 1 ? 'result' : 'results'} in this browser.</p></div><div className="filter-row"><button className="secondary-button" onClick={() => download('csv')}><Download size={15} />CSV</button><button className="secondary-button" onClick={() => download('json')}><Download size={15} />JSON</button>{history.length > 0 && <button className="danger-button" onClick={clear}><Trash2 size={15} />Clear all</button>}</div></div>
      <div className="history-toolbar"><div className="search-box"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search history…" /></div><select value={risk} onChange={(e) => setRisk(e.target.value)}><option>All</option><option>Low Risk</option><option>Caution</option><option>Suspicious</option><option>High Risk</option><option>Critical Risk</option></select><select value={sort} onChange={(e) => setSort(e.target.value)}><option value="date">Newest first</option><option value="score">Highest score</option></select></div>
      {filtered.length ? <div className="history-table"><div className="table-head"><span>Scan</span><span>Result</span><span>Date</span><span></span></div>{filtered.map((item) => (
        <div className="table-row" key={item.id}><div><span className="scan-type">{item.type}</span><strong>{item.title}</strong><small>{item.inputPreview}</small></div><div><strong>{item.score}/100</strong><span className={`risk-badge small risk-${item.classification.toLowerCase().replace(' ', '-')}`}>{item.classification}</span></div><time>{new Date(item.createdAt).toLocaleString()}</time><div className="row-actions"><button className="icon-button" aria-label="View result" onClick={() => navigate(`/result/${item.id}`, { state: { result: item } })}><ArrowRight size={16} /></button><button className="icon-button" aria-label="Delete result" onClick={() => remove(item.id)}><Trash2 size={16} /></button></div></div>
      ))}</div> : <EmptyState title="No scan history" text="Your saved local analyses will appear here." action="Run your first scan" onAction={() => navigate('/scan')} />}
    </div>
  )
}

function ActivityList({ items }: { items: ScanResult[] }) {
  const navigate = useNavigate()
  return <div className="activity-list">{items.map((item) => <button key={item.id} onClick={() => navigate(`/result/${item.id}`, { state: { result: item } })}><span className={`activity-dot score-${item.score >= 60 ? 'high' : 'low'}`} /><div><strong>{item.title}</strong><small>{item.categories[0] || 'No strong category'} · {new Date(item.createdAt).toLocaleDateString()}</small></div><strong>{item.score}</strong></button>)}</div>
}

const articles = [
  ['What is phishing?', 'Phishing is an attempt to make a person reveal sensitive information or take unsafe action through a deceptive message, link or impersonation.', 'Urgency, unknown links, unexpected requests and mismatched sender details.', 'A bank message asks you to log in immediately through a link supplied in a text.', 'Open the bank app or enter the official address yourself. Never use the supplied link to verify an account.', 'If credentials were entered, contact the provider through official channels, change the password from a trusted device and secure related accounts.'],
  ['How digital arrest scams operate', 'Scammers combine fake case references, authority claims and video calls to create fear, then demand money for a false “verification”.', 'CBI or police claims, threats, video-call instructions and requests to stay connected.', 'An unknown caller says an Aadhaar is linked to an illegal parcel and demands money.', 'Disconnect, do not transfer money and verify through independently obtained official contact details.', 'If money was sent, contact the bank/payment provider promptly, call 1930 and retain screenshots and transaction references.'],
  ['UPI and payment fraud prevention', 'Fraudsters often misuse refund, cashback or verification narratives to cause recipients to reveal PINs or approve payment requests.', 'Receiving money normally does not require a PIN; payment requests and advance fees are warning signs.', 'A sender claims to send a refund but asks for an OTP or UPI PIN.', 'Never share credentials or approve a collect request you did not initiate.', 'Contact your bank/payment provider immediately, report suspected financial cyber fraud through 1930 and preserve transaction details.'],
  ['OTP and credential theft', 'A short-lived OTP or password gives an attacker access to account recovery and payment processes.', 'Unexpected OTP requests, login warnings and requests to read a code aloud.', 'A caller says they are from a delivery company and requests the OTP sent to your phone.', 'Do not share codes. Contact the service through its official app or website.', 'Change compromised credentials, revoke unfamiliar sessions, contact the service provider and monitor account activity.'],
  ['Malicious APK applications', 'Sideloaded apps can impersonate legitimate services and request broad access to files, messages or accessibility controls.', 'APK links, unknown publishers, excessive permissions and unofficial app stores.', 'A “refund checker” requires SMS, notification and accessibility access.', 'Avoid sideloaded apps; uninstall suspicious software and revoke permissions.', 'Disconnect the app from sensitive access, uninstall it if safe to do so and contact relevant account providers if data may be exposed.'],
  ['QR-code and remote-access scams', 'A QR code or remote-control app can trigger a payment or give a scammer control of a device.', 'Requests to scan a QR to receive money or install screen-sharing software.', 'Someone asks you to open a remote-access app to “verify” a refund.', 'Never provide remote access to a caller or scan a payment QR that would deduct money.', 'End remote sessions, contact your bank if payments may be affected and change exposed account credentials from another trusted device.'],
  ['How fake police officers impersonate authorities', 'Scammers copy official language and names of agencies to make a fabricated investigation appear authentic.', 'Spontaneous calls, secrecy, court or agency references and threats to isolate the recipient.', 'A caller says a case officer will add a senior official to a video call.', 'Do not accept arrest claims on video. Verify by calling an independently obtained official number.', 'Preserve call/message details, tell a trusted person and report suspected cybercrime through official channels.'],
  ['Fake job offers', 'Fake recruiters attract applicants with unusually easy work or high pay, then request fees or identity documents.', 'Advance fees, payment to unlock work, crypto deposits and requests for banking credentials.', 'A message offers a daily wage after an immediate WhatsApp interview and requests a registration fee.', 'Research the employer, never pay to apply and verify roles through the company website.', 'If identity or payment details were shared, contact the relevant provider, secure accounts and report suspected fraud.'],
  ['Fake delivery and parcel scams', 'Attackers use shipment notifications to send counterfeit links or ask for a rescheduling fee.', 'Unexpected parcels, urgent fees, short links and requests to install a tracking app.', 'A message says a parcel will be returned unless a fee is paid through an unfamiliar link.', 'Track shipments only through the official carrier app or website.', 'If you paid or entered credentials, contact your payment provider and the carrier through known official channels.'],
  ['Dangerous Android permissions', 'Permissions allow apps to access data or control device behavior. A risk depends on the app’s purpose and permission combinations.', 'Accessibility access, notification reading, overlays and device administrator status.', 'A simple wallpaper app requests SMS, contacts and accessibility permissions.', 'Review permissions in system settings and remove access not needed for the app’s function.', 'Revoke permissions, uninstall the app if appropriate and change credentials that may have been exposed.'],
  ['Remote access application scams', 'Scammers persuade victims to install apps that expose the screen or allow device control.', 'Requests to install AnyDesk, TeamViewer or similar tools during a supposed refund or verification call.', 'A support caller asks the recipient to share a live screen and enter a payment PIN.', 'Never install remote-control software for an unsolicited caller. Disconnect and secure accounts.', 'End the remote session, remove the tool, contact your bank if relevant and change credentials using a trusted device.'],
  ['Fake banking applications', 'Fraudulent banking apps may mimic logos and screens while collecting passwords or approvals.', 'Unknown publishers, sideloaded APKs, excessive permissions and unexpected login requests.', 'An app asks for notification access and SMS permissions before activating a bank account.', 'Download banking apps only from official stores and confirm the publisher.', 'Contact your bank, secure online banking credentials and report suspicious transfers immediately.'],
  ['Social engineering techniques', 'Social engineering manipulates emotions such as fear, urgency, trust or greed instead of relying on technical exploits.', 'Threats, secrecy, authority, familiarity, sympathy and unexpected rewards.', 'A message from a supposed family member asks for an immediate transfer while claiming to be unavailable.', 'Pause, verify through another known contact method and avoid acting under pressure.', 'Stop responding, inform a trusted person and report financial loss or attempted fraud through official channels.'],
  ['Safe browsing practices', 'Safe browsing starts with verification and caution around unfamiliar domains, downloads and login pages.', 'Misspellings, unusual TLDs, unexpected certificates and forms requesting unnecessary secrets.', 'A login page appears after clicking a shortened link supplied by an unknown sender.', 'Type known addresses yourself, avoid sideloaded files and use bookmarked official sites.', 'Close the page without further interaction; if credentials were entered, change them via the official site and review sessions.'],
  ['How to report cybercrime in India', 'Prompt reporting improves the chance of stopping financial fraud and preserves information for official investigation.', 'Financial fraud, UPI loss, identity theft, digital arrest threats and phishing links.', 'A victim loses money after approving a fraudulent payment request.', 'Call 1930 promptly for financial cyber fraud and report through cybercrime.gov.in with available evidence.', 'Contact the bank/payment provider immediately, preserve evidence and follow the current directions from the official reporting portal.'],
]

function AwarenessPage() {
  const [open, setOpen] = useState(0)
  const [completed, setCompleted] = useState(getCompletedLessons)
  const markCompleted = (title: string) => {
    completeLesson(title)
    setCompleted((current) => current.includes(title) ? current : [...current, title])
  }
  return (
    <div className="page">
      <div className="page-heading"><div><div className="eyebrow">LEARN AND RECOGNIZE</div><h1>Awareness centre</h1><p>Practical explanations of common cyber scams and safer responses.</p></div></div>
      <div className="article-list">
        {articles.map((article, index) => (
          <article className={`article ${open === index ? 'open' : ''}`} key={article[0]}>
            <button onClick={() => setOpen(open === index ? -1 : index)} aria-expanded={open === index}><div><span>0{index + 1}</span><h2>{article[0]}</h2></div><ChevronDown size={18} /></button>
            {open === index && <div className="article-body"><section><h3>How it works</h3><p>{article[1]}</p></section><section><h3>Warning signs</h3><p>{article[2]}</p></section><div className="example-box"><strong>Illustrative example</strong><p>{article[3]}</p></div><section><h3>How to stay safe</h3><p>{article[4]}</p></section><section><h3>If affected</h3><p>{article[5]}</p></section><button className="secondary-button lesson-complete" onClick={() => markCompleted(article[0])}>{completed.includes(article[0]) ? <><Check size={15} />Lesson completed</> : 'Mark lesson complete'}</button></div>}
          </article>
        ))}
      </div>
      <section className="resources-panel"><h2>Report suspected cybercrime in India</h2><p>These are official resources, not NetShield-affiliated services.</p><div className="resource-links"><a href="https://cybercrime.gov.in/" target="_blank" rel="noreferrer">National Cyber Crime Reporting Portal <ExternalLink size={15} /></a><a href="tel:1930">Cybercrime helpline 1930 <ExternalLink size={15} /></a><a href="https://www.cert-in.org.in/" target="_blank" rel="noreferrer">CERT-In <ExternalLink size={15} /></a><a href="https://www.rbi.org.in/" target="_blank" rel="noreferrer">Reserve Bank of India <ExternalLink size={15} /></a></div></section>
    </div>
  )
}

const quizQuestions = [
  ['A caller says you are under digital arrest and demands money on a video call. What should you do?', ['Pay to avoid arrest', 'Disconnect and verify independently', 'Share the OTP shown on your phone'], 1, 'Law enforcement does not arrest people through video calls or demand money to avoid arrest.'],
  ['A bank message asks you to verify details through an unfamiliar link. What is safest?', ['Open the link and verify', 'Ignore only if spelling is poor', 'Use the official app or independently obtained website'], 2, 'Do not rely on links or contact details supplied by an unexpected message.'],
  ['You receive an OTP while buying nothing. What does this suggest?', ['Someone may be trying to access an account', 'The OTP is safe to share', 'Your phone is malfunctioning'], 0, 'Unexpected OTPs can indicate attempted account access or fraud.'],
  ['A site uses HTTPS but is named “bank-login-support.xyz”. What does HTTPS establish?', ['It proves the bank owns the site', 'It only encrypts the connection', 'It makes the site safe'], 1, 'HTTPS does not prove identity or legitimacy.'],
  ['A stranger asks you to scan a QR code to “receive” money. What is a likely risk?', ['It may initiate a payment', 'It always adds funds', 'It cannot affect the account'], 0, 'Payment QR codes can trigger deductions; receiving money does not require sharing a PIN.'],
  ['Which information should you never share over an unsolicited call?', ['Your account username', 'An OTP or UPI PIN', 'The name of your bank app'], 1, 'OTPs and UPI PINs can be used to authorize account access or payments.'],
  ['A delivery message asks for a small fee and provides a shortened link. What is the safest step?', ['Pay immediately', 'Track the parcel through the official carrier app', 'Forward the link to friends'], 1, 'Verify unexpected delivery claims using independently obtained official contact information.'],
  ['An APK is only available through an unknown website. What should you do?', ['Install it and review later', 'Avoid it and use an official app store', 'Disable antivirus first'], 1, 'Sideloaded apps may bypass store review and expose additional risk.'],
  ['What does an SMS + Accessibility permission combination suggest for an unknown finance app?', ['It may manipulate verification flows or intercept messages', 'It is always harmless', 'It only changes the wallpaper'], 0, 'Sensitive permission combinations require careful review and context.'],
  ['A fake recruiter asks for a registration fee. What should you do?', ['Pay because the job sounds attractive', 'Verify the employer independently', 'Share a bank PIN'], 1, 'Legitimate employers generally do not require unknown upfront fees.'],
  ['What is the safest response to a caller claiming to be a police officer and asking for money?', ['Transfer it to avoid arrest', 'Disconnect and verify through an official channel', 'Stay on the call but hide it from family'], 1, 'Video-call arrest threats and demands for money are common scam techniques.'],
  ['A login page displays an unusual domain. Which action is appropriate?', ['Enter credentials because it loads quickly', 'Check the registered domain and use the official app', 'Ignore the browser address bar'], 1, 'The full registered domain is important when verifying a login page.'],
  ['A remote-access agent asks you to install a screen-control app. What should you do?', ['Allow it for any “refund”', 'Do not install and disconnect', 'Send a screenshot of your PIN'], 1, 'Unsolicited remote access can expose accounts and personal data.'],
  ['Where should suspected financial cyber fraud be reported promptly in India?', ['Only to a social-media account', 'The National Cyber Crime Reporting Portal or 1930', 'The sender’s WhatsApp number'], 1, 'Use official reporting resources and preserve evidence.'],
  ['Which statement is true about HTTPS?', ['HTTPS proves a website is legitimate', 'HTTPS only provides encrypted transport', 'HTTPS means no data can be stolen'], 1, 'Encryption does not establish ownership or legitimacy.'],
]

function QuizPage() {
  const [index, setIndex] = useState(0)
  const [answer, setAnswer] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [finished, setFinished] = useState(false)
  const question = quizQuestions[index]
  const choose = (choice: number) => {
    if (answer !== null) return
    setAnswer(choice)
    if (choice === question[2]) setScore((value) => value + 1)
  }
  const next = () => {
    if (index === quizQuestions.length - 1) setFinished(true)
    else { setIndex(index + 1); setAnswer(null) }
  }
  const restart = () => { setIndex(0); setAnswer(null); setScore(0); setFinished(false) }
  if (finished) return <div className="page"><div className="quiz-card finished"><CheckCircle2 size={38} /><div className="eyebrow">QUIZ COMPLETE</div><h1>{score}/{quizQuestions.length} correct</h1><p>Review official guidance and remain cautious with unexpected requests.</p><button className="primary-button" onClick={restart}><RefreshCw size={15} />Restart quiz</button></div></div>
  return (
    <div className="page"><div className="page-heading"><div><div className="eyebrow">KNOWLEDGE CHECK</div><h1>Security quiz</h1></div><strong>{index + 1} / {quizQuestions.length}</strong></div><div className="quiz-card"><div className="progress-bar"><div style={{ width: `${((index + 1) / quizQuestions.length) * 100}%` }} /></div><h2>{question[0]}</h2><div className="quiz-options">{(question[1] as string[]).map((option, choice) => (
      <button key={option} onClick={() => choose(choice)} className={answer === null ? '' : choice === question[2] ? 'correct' : choice === answer ? 'incorrect' : ''} disabled={answer !== null}><span>{String.fromCharCode(65 + choice)}</span>{option}{answer !== null && choice === question[2] && <Check size={16} />}</button>
    ))}</div>{answer !== null && <div className="quiz-feedback"><strong>{answer === question[2] ? 'Correct' : 'Review this answer'}</strong><p>{question[3]}</p><button className="primary-button" onClick={next}>{index === quizQuestions.length - 1 ? 'View score' : 'Next question'}<ArrowRight size={16} /></button></div>}</div></div>
  )
}

const checklistItems = [
  'Use two-factor authentication on important accounts',
  'Keep the operating system and applications updated',
  'Review application permissions monthly',
  'Avoid APK files from unknown sources',
  'Never share OTPs or UPI PINs',
  'Verify suspicious callers using official contact details',
  'Enable account alerts and sign-in notifications',
  'Backup important data securely',
]

function ChecklistPage() {
  const [checked, setChecked] = useState<string[]>(() => getSetting('checklist', [] as string[]))
  const toggle = (item: string) => {
    const next = checked.includes(item) ? checked.filter((value) => value !== item) : [...checked, item]
    setChecked(next); setSetting('checklist', next)
  }
  return <div className="page"><div className="page-heading"><div><div className="eyebrow">PERSONAL SECURITY ROUTINE</div><h1>Safety checklist</h1><p>{checked.length} of {checklistItems.length} actions completed.</p></div></div><div className="checklist-card"><div className="progress-bar"><div style={{ width: `${(checked.length / checklistItems.length) * 100}%` }} /></div>{checklistItems.map((item) => <label key={item} className={checked.includes(item) ? 'checked' : ''}><input type="checkbox" checked={checked.includes(item)} onChange={() => toggle(item)} /><span className="custom-check">{checked.includes(item) && <Check size={14} />}</span><span>{item}</span></label>)}</div></div>
}

function SettingsPage({ dark, toggleTheme }: { dark: boolean; toggleTheme: () => void }) {
  const [historyEnabled, setHistoryEnabled] = useState(() => getSetting('historyEnabled', true))
  const [defaultScanner, setDefaultScanner] = useState(() => getSetting('defaultScanner', 'message'))
  const [importError, setImportError] = useState('')
  const toggleHistory = () => { const next = !historyEnabled; setHistoryEnabled(next); setSetting('historyEnabled', next) }
  const exportData = () => {
    const data = { history: getHistory(), settings: JSON.parse(localStorage.getItem('sentinel-settings') || '{}'), community: getCommunityDataForBackup() }
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }); const url = URL.createObjectURL(blob); const a = document.createElement('a'); a.href = url; a.download = 'netshield-backup.json'; a.click(); URL.revokeObjectURL(url)
  }
  const importData = (file?: File) => {
    if (!file) return
    const reader = new FileReader()
    reader.onload = () => {
      try {
        const data = JSON.parse(String(reader.result))
        if (!Array.isArray(data.history)) throw new Error()
        localStorage.setItem('sentinel-history', JSON.stringify(data.history))
        if (data.settings) localStorage.setItem('sentinel-settings', JSON.stringify(data.settings))
        if (data.community) importCommunityData(data.community)
        setImportError('')
      } catch { setImportError('This backup format is not supported.') }
    }
    reader.readAsText(file)
  }
  const clearData = () => {
    clearHistory()
    localStorage.removeItem('sentinel-settings')
    clearCommunityData()
  }
  return <div className="page"><div className="page-heading"><div><div className="eyebrow">APPLICATION PREFERENCES</div><h1>Settings</h1></div></div><div className="settings-grid">
    <section className="settings-card"><h2>Appearance</h2><div className="setting-row"><div><strong>Theme</strong><p>Choose the interface appearance.</p></div><button className="secondary-button" onClick={toggleTheme}>{dark ? <Sun size={15} /> : <MoonStar size={15} />}{dark ? 'Light mode' : 'Dark mode'}</button></div></section>
    <section className="settings-card"><h2>Scanning</h2><div className="setting-row"><div><strong>Save scan history</strong><p>Keep analysis results in this browser.</p></div><button className={`toggle ${historyEnabled ? 'on' : ''}`} onClick={toggleHistory} aria-label="Toggle scan history"><span /></button></div><div className="setting-row"><div><strong>Default scanner</strong><p>Preferred starting scan mode.</p></div><select value={defaultScanner} onChange={(e) => { setDefaultScanner(e.target.value); setSetting('defaultScanner', e.target.value) }}><option value="message">Message</option><option value="url">URL</option><option value="app">Application</option></select></div></section>
    <section className="settings-card"><h2>Local data</h2><div className="setting-actions"><button className="secondary-button" onClick={exportData}><Download size={15} />Export backup</button><label className="secondary-button"><Upload size={15} />Import backup<input type="file" accept=".json,application/json" onChange={(e) => importData(e.target.files?.[0])} /></label><button className="danger-button" onClick={clearData}><Trash2 size={15} />Clear local data</button></div>{importError && <div className="form-error">{importError}</div>}</section>
  </div></div>
}

function AboutPage() {
  return (
    <div className="page about-page">
      <section className="about-hero"><div className="brand-mark large"><ShieldCheck size={28} /></div><div><div className="eyebrow">STAY ALERT. STAY PROTECTED.</div><h1>NETSHIELD</h1><p>NetShield is a Cybersecurity Awareness Platform for Identifying and Understanding Digital Threats. It helps people recognize phishing, deceptive URLs, digital arrest scams and potentially risky applications through preliminary, browser-local checks.</p><p className="about-academic-title">NetShield – A Cybersecurity Awareness Platform for Identifying Phishing, Digital Arrest Scams and Malicious Applications.</p></div></section>
      <div className="about-grid">
        <section className="report-panel"><h2>Project overview</h2><p>NetShield encourages safer online behavior by explaining suspicious signals instead of presenting unexplained risk scores.</p></section>
        <section className="report-panel"><h2>Main capabilities</h2><p>Message and URL heuristics, application permission assessment, local scan history, educational resources and printable reports.</p></section>
        <section className="report-panel"><h2>Detection methodology</h2><p>Reusable rules detect urgency, authority impersonation, financial coercion, credential requests and dangerous permission combinations. Related signals are combined in a centralized score.</p></section>
        <section className="report-panel"><h2>Privacy approach</h2><p>Submitted content is analyzed locally. Scan history remains in browser storage until the user disables or clears it. No external AI or threat-intelligence service is required.</p></section>
        <section className="report-panel"><h2>Limitations</h2><p>Heuristic results are not verified malware verdicts, legal advice or proof that a message or website is authentic. Unknown items may be safe, and flagged items may require independent review.</p></section>
        <section className="report-panel"><h2>Technology</h2><p>React, TypeScript, Vite, React Router, Recharts, Lucide React, lightweight CSS animations and browser storage.</p></section>
      </div>
      <p className="affiliation-note">NetShield is not affiliated with the Indian government or law enforcement agencies.</p>
    </div>
  )
}

function EmptyState({ title, text, action, onAction }: { title: string; text: string; action: string; onAction: () => void }) {
  return <div className="empty-state"><div className="empty-icon"><Search size={22} /></div><h2>{title}</h2><p>{text}</p><button className="primary-button" onClick={onAction}>{action}<ArrowRight size={16} /></button></div>
}

export default App
