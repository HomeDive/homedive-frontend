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
- Tileserver URL is configured via env (`NEXT_PUBLIC_TILESERVER_URL`).

## UI/Behavior Conventions

- Reuse existing UI components and flows where possible.
  - Example: constituency modal behavior should match search results page behavior.
- Surface user-facing failures through existing toast context where appropriate.
- Keep browser-console logging minimal/off for users; prefer controlled logging utilities.

## Data Expectations

Frontend does not read data artifacts directly. It consumes backend APIs and tileserver endpoints.

## Change Policy

- Prefer minimal-disruption changes and component reuse.
- Keep styling and interaction patterns consistent with current pages/components.
- Avoid introducing new parallel patterns when a shared component already exists.

## Git Policy

- Do not commit directly to `main`.
- Do all work on feature branches.
- Pushes to `main` must contain only merge commits (commits created by merging a branch into `main`).
- Merge feature branches into `main` with `--no-ff` so the merge commit is always preserved.
- Agents must never merge into `main` automatically; the user must review and approve first.
- Never bypass `main` policy checks with `--no-verify` or any other bypass mechanism.
- Delete git branches after they are merged into another branch and are no longer needed.
