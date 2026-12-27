# LeetNudge

LeetNudge supports deliberate DSA practice in a Chrome side panel. A learner can choose an existing study sheet, work on a problem from another source or rehearse a timed interview.

Prerequisites, test cases and key ideas are hidden independently until requested. A shared exercise retains its journal entry when the learner changes sheets. The explainer is an explicit choice. Code review uses the attempt the learner provides. The interview asks the learner to clarify, design, implement and verify before the debrief. A solved entry records self-reported progress. Review scheduling rewards recalling an approach without reading the note.

The bundled curriculum and the local journal work without AI or a server. The learner can opt into a local Codex CLI integration or an OpenAI API key. An optional LeetNudge server on Neon Postgres syncs the journal and keeps generated hints and traces permanently, so the model is asked only when the database has no answer. There is no leaderboard. The runtime uses a Manifest V3 service worker, browser storage and an optional native messaging helper. SystemDesign.png shows the current design.
