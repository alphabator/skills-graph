# AGENTS.md

A single-user, local web app for tracking the Skills one person is building and the Activities that build them. It has a React UI, a Hono API and a local SQLite file. There are no accounts and no auth.

## Before you change anything

- **Use the glossary's terms.** Read [GLOSSARY.md](./GLOSSARY.md) and use its terms in code, UI copy and commit messages. Don't use the words listed under `_Avoid_`. In particular, the thing is an **Activity**, never a "course" (Course is one Activity Type), and a Skill has a **Score**, not "points" or "XP".
- **Read the ADRs.** Read [docs/adr/](./docs/adr) before touching scoring or storage. To change a recorded decision, write a new ADR rather than quietly working around the old one.
- **Update the glossary for domain changes.** If a change adds or renames a domain concept, update `GLOSSARY.md` in the same change. Keep it free of implementation detail.

## Commands

```sh
npm run dev          # web on http://localhost:5173 (proxies /api) + API on 127.0.0.1:3001
npm test             # vitest: domain rules + API tests against an in-memory DB
npm run typecheck    # tsc --noEmit over src, server, shared
npm run build        # typecheck + vite build
npm run db:generate  # generate a migration after editing server/db/schema.ts
```

Before saying a change is done, run `npm run typecheck && npm test`.

## Layout

| Path | What it holds |
| --- | --- |
| `shared/domain.ts` | The **only** place that defines the domain rules: Weight points, Level bands, Score calculation and Activity Status date rules. The API shapes live here too. The server and the UI both import it. |
| `shared/domain.test.ts` | Unit tests for those rules |
| `server/app.ts` | Hono routes, zod input validation and the read models. `createApp(db)` takes a database so tests can use `:memory:`. |
| `server/app.test.ts` | API tests that call `app.request()`. No running server needed. |
| `server/db/schema.ts` | Drizzle schema |
| `server/db/client.ts` | Opens SQLite, turns on `foreign_keys` and WAL, and applies migrations on startup |
| `drizzle/` | Generated SQL migrations. Commit them and never hand-edit an applied migration. |
| `src/api.ts` | Fetch wrapper and TanStack Query hooks |
| `src/pages/*` | One component per route |
| `src/components.tsx` | `PriorityToggle`, `LevelBar`, `QueryState` |

## Domain rules that must hold

- **Score is derived and never stored** ([ADR 0001](./docs/adr/0001-score-is-derived.md)). Score = Initial Score + the sum of Weight points for linked Activities whose status is `completed`. Don't add a `score` column or any running total. The Initial Score is the only Score input a user edits.
- **Weights:** Low = 6, Medium = 12, High = 18. Each Activity–Skill pair has at most one Weight, enforced by a composite primary key.
- **Levels:** Beginner 0–50, Intermediate 51–80, Advanced 81–100, Expert 101+. The Initial Score must be a whole number from 0 to 100, so Expert can only be reached through completed Activities.
- **Activity Status date rules** live in `datesAfterStatusChange` and `validateDates`:
  - Planned has no dates.
  - Started Date is set the first time an Activity leaves Planned, and kept after that.
  - Finished Date is set on entering Completed or Abandoned, kept when moving between those two, and cleared when leaving them.
  - Going back to Planned clears both dates.
- **Deleting** a Skill or an Activity cascades to `activity_skills` only. Deleting a Skill never deletes its Activities.
- **Top Priority** affects only sorting (starred items first) and filtering. It has no limit.

Change these rules in `shared/domain.ts` and its tests first, then update the callers. Don't copy a rule into the server or the UI.

## API conventions

- **Full replacement.** `PUT /api/activities/:id` replaces every field and the whole `skills` link list. Send the full list each time.
- **Date fields.** In an Activity body, a date field that is **omitted** is filled in by the status rules (relative to the saved record). Sending `null` or a value sets the date explicitly, and the server rejects it if it breaks `validateDates`. The UI always sends both dates.
- **Top Priority.** `PATCH /api/{skills,activities}/:id` accepts only `{ topPriority }`.
- **Validation and errors.** Validate every input with zod in `server/app.ts`. Errors come back as `{ error: string }` with status 400 or 404. Links must use `http:` or `https:`.
- **Network.** The server binds to `127.0.0.1` only. Don't change it to `0.0.0.0` without adding auth first.

## Changing the schema

1. Edit `server/db/schema.ts`. If the change involves an enum, edit its value list in `shared/domain.ts`.
2. Run `npm run db:generate -- --name <what-changed>` and review the SQL it produces.
3. Migrations run automatically when the server starts. Add API tests for the new behaviour.

The user's data lives in `data/skills-graph.db`, which git ignores. Never delete or rewrite it. For manual testing, point `DB_PATH` at a throwaway file, for example `DB_PATH=/tmp/sg-test.db npm run dev`.

## Frontend conventions

- **Data fetching.** All server state goes through TanStack Query hooks in `src/api.ts`. Any write can change Scores on other screens, so every mutation runs `invalidateQueries()` on everything.
- **Activity form dates.** The Activity form works out dates from the **saved** status and dates, not from the form's previous state. That way, switching the status back and forth before saving restores the saved dates.
- **Skill cards.** On the Skills list, each card's Skill name link is stretched over the whole card with `::after`, and the star button is layered above it. Don't wrap the card in an `<a>`, because a button can't go inside a link.
- **Styling.** Use plain CSS in `src/styles.css`. There is no component library or CSS framework.

## Gotchas

- **The API starts after the web server.** For about a second after `npm run dev`, Vite starts before the API, so the first `/api` requests can fail with `ECONNREFUSED`. When scripting, poll `127.0.0.1:3001/api/skills` before sending requests.
- **zsh doesn't split unquoted variables into words.** `$FLAGS` with spaces in it is passed as one argument, so use a shell function or an array instead.
- **Browser testing with agent-browser:**
  - Delete actions open a `window.confirm`. Click the button, then run `agent-browser dialog accept`. Don't use `--no-auto-dialog`, because it hangs.
  - `find ... select` isn't supported. Take a snapshot and use `select @ref "<label>"` instead.
  - Clicking elements inside a Skill card reports that they're "covered". That's the stretched link, and it's expected. Click the name link or use real mouse events.
