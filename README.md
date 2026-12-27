# LeetNudge

A Chrome side panel for DSA practice and mock interviews. Work through a problem in your usual editor, ask for a nudge, and keep a record of the reasoning you want to remember.

## Try it locally

1. Use Node 22 or newer. Run `npm ci` and `npm run build`.
2. In Chrome 116 or newer, open `chrome://extensions`, enable Developer mode, click **Load unpacked** and select `dist/extension`. After rebuilding, reload the existing extension in Chrome.
3. Open [Two Sum](https://leetcode.com/problems/two-sum/) and click LeetNudge in the extensions menu. The top selector starts in Offline mode.
4. Click **What to know**, **Test case** or **Key idea** to reveal one note. Click again to cover it. Choose **Notice**, **Trace**, then **Plan** to reveal progressively stronger clues. **Explain** opens the approach and dry run. The original 38 worked examples also include a rationale and complexity analysis. Try a worked trace for supported patterns.
5. Enter your idea or code and choose **Log solved** or **Revisit later**. The journal schedules the first review after 24 hours. Recall increases the interval to 3, 7, 14 and then 30 days. A missed recall resets it to one day.

The build also creates `dist/site/LeetNudge.zip`. Extract it before loading. The ZIP contains the extension alone. Use `npm run preview` for the interactive landing page at [localhost:4173](http://localhost:4173).

## Practice and interviews

- **Sheets** saves your selection locally. Choose [NeetCode 150](https://neetcode.io/practice/practice/neetcode150), [NeetCode 250](https://neetcode.io/practice/practice/neetcode250), [Blind 75](https://neetcode.io/practice/practice/blind75) or [Striver’s 180](https://takeuforward.org/prep-hub/strivers-180-master-dsa-patterns). The bundled Striver snapshot has 179 published exercises. The menu uses the publisher’s name and progress uses the actual number of rows.
- Sheet problems open on LeetCode. Striver entries use corresponding LeetCode problems or takeUforward articles. Some external destinations require membership. LeetNudge tracks progress locally by problem, including overlaps between sheets and platforms. It does not import account history.
- The 349 distinct exercises in the bundled sheets have original offline study notes. Use the **+** beside a problem to inspect its topic and uncover individual notes. The same notes are available in Practice, Journal and the interview recap. The snapshot lives in `extension/catalog.js`. It is independent of the publishers and does not sync automatically. Exercises outside the catalog get general offline prompts.
- **Practice** recognizes supported problem routes on LeetCode, NeetCode, selected takeUforward articles, Codeforces, AtCoder, HackerRank, CodeChef and CSES. Open **Problem statement** to verify or correct extracted text. Dynamic layouts may need a pasted statement. Use **Paste problem** for any other source. Give each pasted exercise a distinct title because its title identifies the journal entry.
- **Interview** runs a 20, 35 or 45 minute round. Capture clarification, design, implementation and testing answers. The clock continues while the panel is closed. The latest round survives reopening until you choose **New round**. AI follow-ups and a final debrief are optional.
- **Lab** offers interactive dry runs, and walks through your own program or approach for the current problem. That walkthrough is written by a model, not executed. **Journal** tracks notes, review dates, current and best streaks and twelve weeks of activity. Set an optional local reminder in Settings.

## Optional server

The server answers from Postgres first (seeded notes, then previously generated answers) and calls the model only on a miss. It also syncs the journal.

1. Create a [Neon](https://neon.tech) project and copy its connection string.
2. Copy `.env.example` to `.env`, set `DATABASE_URL` and, to allow generation, `OPENAI_API_KEY`.
3. Run `npm run server`. It creates the tables and seeds the problems on start.
4. In the extension's Settings enter `http://localhost:8787` and save.

Tables are ordinary logged tables: problems do not change, and unlogged tables are emptied by a crash or a Neon compute suspend. Each install is identified by a random token kept in extension storage; removing the extension loses access to that synced journal. The server binds to localhost by default. Before exposing it, put it behind HTTPS and set `DAILY_GENERATIONS` to a spend you accept, since anyone who can reach it can mint a token. To run the database test set `TEST_DATABASE_URL` to a disposable database: it drops the tables.

## AI providers

### Codex with ChatGPT on Linux Chrome

Install the Codex CLI, sign in with `codex login` and check `codex login status`. From this repository run `npm run coach:install`. The installer registers the local helper for the unpacked `dist/extension` path. For a different unpacked folder, copy the command with its explicit extension ID from Settings. Rerun after moving the checkout or changing Node or CLI paths. Keep the checkout available.

Select **Codex** in the top bar. Each AI action starts an ephemeral Codex CLI invocation in a temporary directory with a read-only sandbox, shell tools and web search disabled. It uses the local sign-in and consumes account usage. The helper uses Chrome native messaging and opens no listening port. The extension receives the response text without receiving Codex credentials.

The user-level registration and launcher are `~/.config/google-chrome/NativeMessagingHosts/app.leetnudge.coach.json` and `app.leetnudge.coach` in the same directory. To unregister, remove those two files. The installer targets the standard Linux Chrome configuration directory.

### OpenAI BYOK

Enter an OpenAI API key and Chat Completions model ID in Settings, save, grant the optional OpenAI permission and select **OpenAI key**. Usage is billed to that API account. The key lives in Chrome session storage until you clear it or the session ends. Settings and model ID persist locally.

### Data handling

Offline practice needs no AI account. Supported site access lets the panel read problem statements. It does not scrape editor code or submit solutions. AI actions share the title, available statement and relevant inputs such as your attempt, follow-up context or interview answers with the selected provider. Check the text and remove sensitive material before sending. The journal, saved custom prompts, latest interview and preferences use extension-local storage. Unlogged practice drafts are held in panel memory. There is no hosted LeetNudge backend.

## Verification

- `npm test` covers the four sheets, route parsing, reviews, trace exercises and mocked model requests.
- `npm run build` checks JavaScript syntax and produces the unpacked extension, landing page and ZIP.
- Install Chromium with `npx playwright install chromium` or set `LEETNUDGE_CHROMIUM` to a compatible Chrome for Testing executable. Run `npm run test:browser` after building. The suite loads the unpacked extension in a temporary profile and uses synthetic LeetCode and Codeforces pages.
- Set `LEETNUDGE_SCREENSHOTS` to a directory to capture screenshots. With the Linux helper registered for this build, `LEETNUDGE_LIVE=1 npm run test:browser` also sends a synthetic Two Sum hint request through the signed-in CLI.
