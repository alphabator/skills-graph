# AGENTS.md

A personal, single-user app for tracking Skills and the Activities that build them. It runs locally and has no auth.

## Context

- **Words:** [GLOSSARY.md](./GLOSSARY.md) holds the agreed domain language, and [docs/adr/](./docs/adr) records why things are the way they are. Use the glossary's terms. When a change alters a concept, update the glossary. When it overturns a decision, add a new ADR instead of working around the old one.
- **Domain rules:** these live in `shared/domain.ts` so that the server and the UI agree. Keep shared rules there rather than copying them into either side.
- **Checking a change:** run `npm run check && npm run typecheck && npm test`. `npm run format` fixes formatting.

## Data safety

- **The user's data:** it lives in `data/skills-graph.db`. Don't delete, reset or rewrite it.
- **Manual testing:** use a throwaway database, for example `DB_PATH=/tmp/sg-test.db npm run dev`.
- **Network:** the API binds to `127.0.0.1` because there's no auth. Add auth before exposing it any wider.

## Verification checklist

Run through whichever parts apply before calling a change done.

**Every change**

- [ ] Run `npm run check && npm run typecheck && npm test` and make sure all pass (`npm run format` fixes formatting).
- [ ] If the change touched a domain concept or decision, update `GLOSSARY.md` or add an ADR.

**API change**

- [ ] Add or update a test in `server/app.test.ts` that asserts the new behaviour, not just that existing tests still pass.
- [ ] Start the app with a throwaway database and call the changed endpoint through the Vite proxy (`localhost:5173/api/...`). Check both a valid request and a rejected one.
- [ ] If a write can affect Scores, check the affected Skill's `score` and `levelInfo` afterwards.

**Schema change**

- [ ] Run `npm run db:generate` and read the generated SQL.
- [ ] Copy the real database to a temp file (`cp data/skills-graph.db /tmp/sg-migrate.db`) and start the app with `DB_PATH=/tmp/sg-migrate.db`. This confirms the migration applies to existing data. Never test it on the original file.

**UI change**

- [ ] Start the app with a throwaway database and use agent-browser to walk through the changed screen. Do the actual user action (create, edit, toggle, delete), not just a page load.
- [ ] After any write, go to the other screens it affects, such as the Skills list after editing an Activity, and check that they show the new data.
- [ ] Run `agent-browser errors` and `agent-browser console` and confirm there are no page errors.

**Clean up**

- [ ] Run `agent-browser close`, stop the dev servers, and delete the temp databases. Check that ports 3001 and 5173 are free.

## Gotchas

- **API startup:** after `npm run dev`, the API comes up about a second after Vite. When scripting, poll `127.0.0.1:3001/api/skills` before sending requests.
- **zsh:** unquoted variables aren't split into words. Use a shell function or an array for flags.
- **agent-browser:**
  - **Delete confirmations:** delete buttons open a `window.confirm`. Click the button, then run `agent-browser dialog accept`. `--no-auto-dialog` hangs.
  - **Dropdowns:** `find … select` isn't supported. Take a snapshot and run `select @ref "<label>"` instead.
  - **"Covered" warnings on Skill cards:** these are expected. The name link is stretched over the whole card, so click the link or use real mouse events.
