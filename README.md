# Skills Graph

A personal tracker for the Skills you're building and the Activities (courses, projects, other) that build them. The domain language is in [GLOSSARY.md](./GLOSSARY.md), and decisions are recorded in [docs/adr](./docs/adr).

## Run

```sh
npm install
npm run dev        # web on http://localhost:5173, API on 127.0.0.1:3001
```

Data is stored in `data/skills-graph.db` (SQLite). Back up that file to back up everything. Set `DB_PATH` to use a different file.

## Develop

```sh
npm test           # domain rules + API tests (in-memory DB)
npm run typecheck
npm run db:generate  # after editing server/db/schema.ts; migrations apply on server start
```

## Layout

- `shared/domain.ts`: the rules for Score, Level, Weight and Activity Status dates, used by both the server and the UI
- `server/`: Hono API, with the Drizzle schema in `server/db/schema.ts`
- `src/`: React UI
- `drizzle/`: generated SQL migrations
