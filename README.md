# LeetNudge

LeetNudge opens beside a LeetCode problem in Chrome. Work through Notice, Trace, and Plan prompts, record an attempt, and revisit problems from your practice journal.

## Run locally

1. Open `chrome://extensions` in Chrome 116 or newer.
2. Turn on **Developer mode**.
3. Select **Load unpacked**, then pick this repository’s `extension/` folder.
4. Open a LeetCode problem and select LeetNudge from the extensions toolbar.

Practice prompts, attempts, streaks, and reminders run locally. Eight common problems have hand-written hints. Other problems have general reasoning prompts. **Revisit later** puts an attempt due for review after 24 hours. Reminders use the device's local time and skip days with a logged attempt.

To preview the landing page, run `npm run preview` and open `http://localhost:4173`. The runtime extension and site use browser APIs with no code dependencies.

## Optional OpenAI coaching

Set your OpenAI key and model ID in **Settings**, allow access to OpenAI, then switch Coaching to **OpenAI** in Practice. Pressing a hint sends the problem title, available description, and current attempt to OpenAI. LeetNudge obtains descriptions from the active page when its layout exposes them. The browser keeps the key in session storage until it quits or you clear the key. It stores journal entries and reminder settings in extension-local storage.

Offline prompts have no API prerequisites. Model requests are metered by OpenAI and use your account. [Chat Completions API](https://developers.openai.com/api/reference/resources/chat/subresources/completions/methods/create)

## Development checks

- `npm ci` installs the Playwright development dependency.
- `npm test` verifies trace exercises, the journal, problem routes, and mocked provider requests.
- `npm run build` checks JavaScript syntax and copies the two static deliverables into `dist/`.
- `npx playwright install chromium`, then `npm run test:browser`, checks the built site and unpacked extension against a synthetic LeetCode fixture. If Chromium for Testing is already available, set `LEETNUDGE_CHROMIUM` to its executable. Set `LEETNUDGE_SCREENSHOTS` to save the checked screens.

The original [system diagram](SystemDesign.png) describes a hosted version. This implementation uses a Manifest V3 worker and browser storage for a single-user release. No account or hosted service is required. [Chrome Side Panel API](https://developer.chrome.com/docs/extensions/reference/api/sidePanel)
