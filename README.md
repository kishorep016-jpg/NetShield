# NetShield

**Stay Alert. Stay Protected.**

NetShield is a Cybersecurity Awareness Platform designed to help users identify, understand, and respond to common digital threats.

**Academic Project Title:** NetShield – A Cybersecurity Awareness Platform for Identifying Phishing, Digital Arrest Scams and Malicious Applications.

The platform provides preliminary, browser-local awareness checks for phishing messages, digital arrest scams, deceptive URLs, and potentially risky Android applications.

## Features

- Message Analyzer for identifying suspicious messages and potential scams.
- URL Analyzer for evaluating suspicious and potentially deceptive links.
- App Safety Analyzer for understanding potentially risky Android application permissions.
- Centralized heuristic risk scoring with evidence and explanations.
- Risk classifications with actionable safety recommendations.
- Printable and copyable scan reports.
- Local scan history with JSON/CSV export and backup import.
- Threat intelligence summaries based on saved browser data.
- Cybersecurity awareness articles and learning resources.
- Interactive cybersecurity quiz and personal safety checklist.
- Before-and-after personal awareness assessments with topic feedback.
- Voluntary anonymous community survey stored in the current browser.
- Detection testing lab with computed precision, recall, and accuracy using a labeled fictional dataset.
- Project impact dashboard separating technical usage, personal learning, and survey participation.
- India cybercrime help centre with official reporting links and response guidance.
- Responsive desktop and mobile interface.
- Persistent light and dark themes.

## Technology Stack

- React 19
- TypeScript
- Vite
- React Router
- Tailwind CSS
- Recharts
- Lucide React
- CSS transitions and animations

## Getting Started

### Prerequisites

- Node.js
- npm

### Installation

Clone the repository:

```bash
git clone https://github.com/kishorep016-jpg/NetShield.git
```

Navigate into the project:

```bash
cd NetShield
```

Install dependencies:

```bash
npm install
```

Start the development server:

```bash
npm run dev
```

Open the local URL provided by Vite in your browser.

## Production Build

Generate the production build:

```bash
npm run build
```

Preview the production build locally:

```bash
npm run preview
```

The production-ready files are generated inside the `dist/` directory.

## Automated Testing

Install Playwright Chromium:

```bash
npx playwright install chromium
```

Run the automated tests:

```bash
npm test
```

View the Playwright report:

```bash
npx playwright show-report
```

The Playwright configuration starts the production preview server and runs the configured Chromium tests.

## Deployment

NetShield can be deployed using Vercel.

1. Import the GitHub repository into Vercel.
2. Select Vite as the framework if automatic detection does not work.
3. Set the build command to `npm run build`.
4. Set the output directory to `dist`.
5. Deploy the application.

The project includes a `vercel.json` configuration for handling browser routes.

No external API keys or environment variables are required for the browser-local features.

## Privacy and Limitations

- Submitted messages and URLs are analyzed locally in the browser.
- Scanned content is not sent to an external AI or threat-intelligence service.
- Scan history and preferences are stored in browser LocalStorage.
- Users can export or clear locally stored information through the available settings.
- Community survey responses are stored only in the current browser and are not automatically shared with other participants.
- Detection-lab metrics apply only to the fixed, curated examples and configured threshold. They should not be interpreted as real-world detection accuracy.
- NetShield uses transparent heuristic-based analysis. It is not a verified malware scanner, antivirus product, or legal advisory service.
- A low risk score does not guarantee that a message or website is safe. A high score does not independently prove malicious intent.
- URL inspection does not fetch or open submitted addresses.

## Academic Project

**Project:** NetShield – Cybersecurity Awareness Platform

**Domain:** Computer Science and Engineering

**Focus Areas:**

- Phishing awareness
- Digital arrest scam awareness
- Malicious application awareness
- Cybersecurity education
- Online safety and responsible digital behaviour

**Tagline:** Stay Alert. Stay Protected.
