# HomeDive Frontend

Next.js frontend for HomeDive. In normal development it is run from the platform root in containerised mode with the backend.

## Preferred workflow

From the platform root:

```sh
./scripts/setup.sh
./scripts/build_data.sh
./scripts/run.sh
```

The frontend is available at `http://localhost:3000`.

`./scripts/run.sh` exposes the backend to the browser through `NEXT_PUBLIC_API_BASE_URL`, defaulting to `http://localhost:8000`. Set `FRONTEND_API_BASE_URL` explicitly before running it if the backend is not available there.

## Repo-local development

For focused frontend work inside this repo:

```sh
npm install
npm run dev
```

Open `http://localhost:3000`.

`./scripts/setup.sh` creates `.env.local` from `.env.example` if it does not already exist.

The frontend reads `constituencies.pmtiles` from `/tiles/constituencies.pmtiles` in production through CloudFront. It talks to backend APIs through `/api/*` in production and through `NEXT_PUBLIC_API_BASE_URL` in local development when configured.

## Checks

Repo-local commands:

```sh
npm run lint
npm run format:check
npm run test:unit
npm run test:integration
npm run test:e2e
npm run test:coverage
```

For the shared containerised path, prefer `./scripts/test.sh` from the platform root.

## Image assets

HD source rasters live in `image-masters/`. Generated frontend images live in
`public/images-src/`, which is ignored and rebuilt by `npm run dev` and
`npm run build`.

To regenerate images directly:

```sh
npm run images:generate
```
