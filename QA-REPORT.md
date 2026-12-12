# NETSHIELD QA Report

## Automated test result

- Final result: 29 tests passed, 0 failed
- Runner: Playwright Chromium
- HTML report: `playwright-report/index.html`
- Screenshots: `test-results/screenshots/`
- Failure traces: retained in `test-results/` for future failed cases

## Initial verified findings

The baseline suite found 13 passing tests and 4 failing tests:

1. The `/scan` route lacked the standard `.page` wrapper, causing route visibility inconsistency.
2. The normal appointment test was false-positive matched by a substring authority rule.
3. OTP and UPI PIN combinations were not strong enough to represent a high-risk financial/credential pattern.
4. One heading assertion was ambiguous because “Scan history” and “No scan history” both matched.

## Issues fixed

- Added the standard page wrapper to the `/scan` route.
- Tightened the “ED” authority rule to require a whole word.
- Tightened the credential verification rule to require a related target noun.
- Added a dedicated OTP + UPI PIN combination rule.
- Added “No strong local indicators” evidence for normal messages.
- Routed threat-intelligence empty-state actions through React Router.
- Added all 15 awareness modules and all 15 quiz questions.
- Added before/after awareness assessments with local score pairing and topic feedback.
- Added consent-based anonymous survey, session duplicate protection, local analytics and CSV export.
- Added a curated test lab that computes confusion-matrix counts, precision, recall and accuracy from actual engine output.
- Added project impact dashboard with separate usage, learning and local-survey sections.
- Added India cybercrime help centre with official reporting links and actionable response steps.
- Added local lesson-completion tracking and included community data in backup import/export.
- Added protections against falsely flagging preventive OTP advice.
- Cleared all local NetShield settings with the Clear local data action.

## Coverage

Navigation, nested-route refresh, contextual message analysis, digital arrest detection, URL parsing, application permissions, history persistence, deletion, theme persistence, checklist and lesson completion, before/after assessments, anonymous survey consent and duplicate prevention, CSV export, computed detector metrics, honest empty impact states, India help links, mobile navigation, console/network monitoring and 360–1920 px overflow checks.

## Remaining limitations

- Playwright coverage is browser-level; there is no server or external threat feed.
- APK files are not executed or statically parsed.
- URL analysis is heuristic and does not fetch external addresses.
- The Playwright suite does not claim live malware, legal or deployment verification.

## Final commands

```bash
npm test
npm run lint
npm run build
npx playwright show-report
```
