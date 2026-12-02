# GraphQL PostgreSQL Lab

A standalone portfolio version of a GraphQL API for a demo organization: users, managers, team leads, departments, positions, and scheduling and leave policies. The original MongoDB learning project is separate. This version loads only fabricated records.

## Run locally

Prerequisites: Node.js 24, npm, and Docker Compose.

```sh
npm ci --prefix backend
npm ci --prefix frontend
cp backend/.env.example backend/.env.local
docker compose up -d --wait db
npm run dev
```

- Web UI: http://127.0.0.1:5173/ (query lab), `/users` (catalog), `/created` (creation forms).
- GraphQL API: http://127.0.0.1:3000/graphql. GraphiQL: http://127.0.0.1:3000/graphiql.
- PostgreSQL: local port `55432`, with a dedicated Docker volume for this demo.
- To run alongside the original UI and API: `API_PORT=3001 FRONTEND_PORT=5174 npm run dev`.
- The database runs both SQL files on first initialization of the demo volume. Stop it with `docker compose down` (this keeps demo data). To reset, remove only this demo project's Compose volume when you no longer need its data.

## Try it

```graphql
query {
  user(email: "taylor@example.test") {
    name
    division { divisionName }
    manager { name directReports { name } }
    teamLead { name }
    roundingPoliciesID { policiesName }
    policiePTO { policieName }
  }
}
```

Use addresses ending in `@example.test` in creation forms. To create a manager or team lead, use an active demo user's email; `taylor@example.test` and `sam@example.test` are free for those mutations in a fresh demo.

## Design

- Fastify and Mercurius serve the GraphQL schema; React and TypeScript provide the client.
- PostgreSQL owns relationships and integrity through UUID keys, foreign keys, junction tables and uniqueness constraints. SQL views expose relationship IDs and the existing GraphQL date format without storing duplicate values in documents.
- Repositories bind filter values as SQL parameters. Mutations run on a single transaction client; the database enforces duplicate protection.
- The project is a locally hosted demo, not a production HR system. Use only synthetic data; do not deploy it as a public API without adding authentication and authorization.

## Check the project

```sh
npm run typecheck
npm run build:frontend
npm test
```

The tests send actual GraphQL requests to Fastify using an isolated in-memory PostgreSQL engine (PGlite). They exercise the same SQL schema, seed and repository, without Docker or any existing database.
