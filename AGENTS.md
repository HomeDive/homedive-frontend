# AGENTS.md - HomeDive Frontend

## Stack

- Next.js 15
- React 19
- TypeScript

## Primary Commands

- Install: `npm install`
- Dev: `npm run dev`
- Build: `npm run build`
- Start: `npm run start`

In platform workflow, frontend is normally run via `../scripts/run.sh` in containerized dev mode.

## Runtime Integration

- Backend API base URL is configured via env (`API_BASE_URL`).
- Tileserver base URL is configured via server env (`TILESERVER_INTERNAL_BASE_URL`).
- Keep `.env.example` up to date with every env var the frontend uses. Keep Terraform variables and defaults aligned with those env vars wherever frontend infrastructure depends on them.

## UI/Behavior Conventions

- Reuse existing UI components and flows where possible.
  - Example: constituency modal behavior should match search results page behavior.
- Surface user-facing failures through existing toast context where appropriate.
- Keep browser-console logging minimal/off for users; prefer controlled logging utilities.

## Data Expectations

Frontend does not read data artifacts directly. It consumes backend APIs and tileserver endpoints.

## Commits and pre-commit hook

Commits trigger a pre-commit hook that runs the test suite. The hook must be allowed to complete; do not circumvent it (e.g. with `--no-verify` or any other means).

## Change Policy

- Prefer minimal-disruption changes and component reuse.
- Keep styling and interaction patterns consistent with current pages/components.
- Avoid introducing new parallel patterns when a shared component already exists.
