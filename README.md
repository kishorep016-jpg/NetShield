# NETSHIELD

**Stay Alert. Stay Protected.**

NetShield is a Cybersecurity Awareness Platform for Identifying and Understanding Digital Threats.

**Academic project title:** NetShield – A Cybersecurity Awareness Platform for Identifying Phishing, Digital Arrest Scams and Malicious Applications.

The platform provides preliminary, browser-local awareness checks for phishing, digital arrest scams, deceptive URLs and potentially risky Android applications.

## Features

- Message, URL and application-safety scanners
- Centralized heuristic risk scoring and evidence reporting
- Printable and copyable scan reports
- Local scan history with JSON/CSV export and backup import
- Threat intelligence summaries based only on saved browser data
- Awareness articles, cybersecurity quiz and personal safety checklist
- Before/after personal awareness assessments with topic feedback
- Voluntary, anonymous community survey stored only in the current browser
- Detection testing lab with computed precision, recall and accuracy on a labeled fictional dataset
- Project impact dashboard separating technical use, personal learning and local survey participation
- India cybercrime help centre with official links and immediate response guidance
- India-specific official reporting resources
- Responsive desktop and mobile interface with persistent light/dark themes

## Technology

- React 19
- TypeScript
- Vite
- React Router
- Tailwind CSS
- Recharts
- Lucide React
- Lightweight CSS transitions and animations

## Development

```bash
npm install
npm run dev
```

Open the local URL printed by Vite.

## Production build

```bash
npm run build
npm run preview
```

The deployable output is created in `dist/`.

## Automated testing

```bash
npx playwright install chromium
npm test
npx playwright show-report
```

The Playwright configuration starts the production preview server, runs Chromium tests and retains traces/screenshots for failures.

## Deploying to Vercel

1. Import the project into Vercel.
2. Use `npm run build` as the build command.
3. Use `dist` as the output directory.
4. The included `vercel.json` rewrites browser routes to `index.html`.

No environment variables or API keys are required.

## Privacy and limitations

Scanned content is analyzed locally in the browser and is not sent to an external AI or threat-intelligence service. History and preferences are stored in browser LocalStorage. Clear or export these values from Settings.

NetShield uses transparent heuristics, not verified malware scanning or legal advice. A low score does not prove authenticity, and a high score does not prove malicious intent. URL inspection does not fetch or open submitted addresses.

Survey responses and impact data are local to the current browser and are not shared across participants. Detection-lab metrics apply only to the fixed, curated examples and threshold shown in the lab; they are not real-world accuracy claims.
