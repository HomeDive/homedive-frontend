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

- Production backend API calls go through same-origin `/api/*` via CloudFront.
- Local backend API base URL is configured via env (`NEXT_PUBLIC_API_BASE_URL`).
- Constituency vector tiles are served from `/tiles/{z}/{x}/{y}.pbf` via CloudFront/S3 in production.
- `/search/<id>/` has no route: ids are created at runtime and CloudFront rewrites the path to
  `/search/index.html`. `next dev` returns 404 there, so validate the results page and its map with
  `node scripts/serve-static.mjs` in the platform repo after building the export.
- Node 20 is the supported version (see `.nvmrc`); the test suite fails on newer runtimes.
- The map uses `mapbox-gl`, which has no `addProtocol`. Map sources must resolve over plain http(s); custom schemes such as `pmtiles://` silently fail to load.
- Keep `.env.example` up to date with every env var the frontend uses. Keep Terraform variables and defaults aligned with those env vars wherever frontend infrastructure depends on them.

### Environment variable reads

All environment variables must be read through the helpers in `src/lib/requiredEnv.ts`. Never use raw `process.env` reads for app config.

- **Required string:** `requireEnv('VAR_NAME', process.env.VAR_NAME)` — throws if missing.
- **Optional boolean:** `readOptionalBooleanEnv('VAR_NAME', process.env.VAR_NAME)` — returns `false` if unset, throws if value is not `'true'` or `'false'`.
- **Optional group (all-or-nothing):** `requireOptionalEnvGroup({ VAR_A: process.env.VAR_A, VAR_B: process.env.VAR_B })` — returns typed object if any are set (and requires all), or `null` if none are set.

## UI/Behavior Conventions

- Reuse existing UI components and flows where possible.
  - Example: constituency modal behavior should match search results page behavior.
- All user-facing notifications must use the existing toast notification system; do not introduce parallel notification patterns.
- Keep browser-console logging minimal/off for users; prefer controlled logging utilities.

## API usage, constants & comments

### Prefer constants lists

- Create constants for repeated values (API paths, request body keys, shared config); avoid inlining them in multiple places.
- Centralise API URLs and request/response shapes so there is a single source of truth and call sites stay consistent.

### Request modifications in the API helper

- Keep request modifications (auth headers, credentials, backend base URL handling) in `src/lib/api.ts`. Callers (pages, components) should call `/api/...` through `apiFetch`.

### Don't misuse endpoints

- Before adding or changing a call to an API route (e.g. `fetch("/api/...")`), **search the repo** for other uses of that endpoint. This will avoid misuse of backend endpoints.
- Use the **same** method, body shape, and key names as existing call sites. Inconsistent usage (e.g. one place sending `{ query }`, another `{ userQuery }` to the same route) is a bug.
- Prefer shared constants or helpers for the request body (and optionally response handling) so the contract is defined once and reused.

### Comments

- Keep generated code light on comments. Add comments only where they explain non-obvious behaviour or constraints, not to restate what the code does.

## Typography & Color Rule

When I say "brand 200", "label large", "neutral 500", etc. - I'm referring to the exact CSS classes `brand-200`, `label-large`, `neutral-500` from our design system. Always use the hyphenated class names, never create new ones.

## Typography Rules

### STRICT RULE: Only use predefined typography classes from `/src/styles/typography/`

### Available Classes

- **Display:** `display-x-large`, `display-large`, `display-medium`, `display-small`, `display-x-small`
- **Headings:** `heading-large`, `heading-medium`, `heading-small`
- **Body:** `body-large`, `body-medium`, `body-small`, `body-x-small`
- **Labels:** `label-large`, `label-medium`, `label-small`, `label-x-small`

### When I say

- `label/small` or `label-small` -> use CSS class `label-small`
- `display/large` or `display-large` -> use CSS class `display-large`
- `body/medium` or `body-medium` -> use CSS class `body-medium`
- etc. (same pattern for all typography)

### NEVER

- Create custom font styles, sizes, or typography CSS
- Guess at text styling
- Use inline styles for typography
- Override font-family, font-size, line-height, font-weight, or letter-spacing

### IF CONFUSED

Ask me to clarify which typography class to use instead of guessing or creating custom styles.

Example:

```tsx
// Correct
<h1 className="heading-large">Title</h1>
<p className="label-small">Caption</p>

// Wrong - never do this
<h1 style={{ fontSize: '20px' }}>Title</h1>
<p className="text-sm">Caption</p>
```

## Import Safety Rule

### CRITICAL: Always update imports when renaming or moving files

### When renaming files or folders

1. **Search for all imports** of the old filename/path before making changes
2. **Update ALL import statements** that reference the renamed file
3. **Verify no broken imports** remain after the change
4. **Check both relative imports** (`./filename`) and absolute imports (`src/components/filename`)

### When moving files to different folders

1. **Find all files** that import from the old location
2. **Update the import paths** to match the new folder structure
3. **Test that imports still work** after the move

### NEVER

- Rename or move files without updating their imports
- Assume VS Code will automatically fix all imports
- Leave broken import statements

### IF UNSURE

Search the entire codebase for the old filename before making changes, then ask me to confirm which files need import updates.

### Tasks this applies to

File refactoring, folder reorganization, component renaming, moving files between directories

Example of what to check:

```tsx
// Before renaming FeatureIcons.tsx to feature-icons.tsx
// Search for: "FeatureIcons" or "./FeatureIcons" or "components/icons/FeatureIcons"
// Update all found imports to use the new name
import FeatureIcons from './feature-icons';
```

## Data Expectations

Frontend reads the constituency vector tiles through `/tiles/{z}/{x}/{y}.pbf`. It consumes backend APIs through `/api/*`.

## Commits and pre-commit hook

Commits trigger a pre-commit hook that runs the test suite. The hook must be allowed to complete; do not circumvent it (e.g. with `--no-verify` or any other means).

## Change Policy

- Prefer minimal-disruption changes and component reuse.
- Keep styling and interaction patterns consistent with current pages/components.
- Avoid introducing new parallel patterns when a shared component already exists.
