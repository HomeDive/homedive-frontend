# HomeDive Frontend

Next.js frontend for HomeDive. In normal development it is run from the platform root in containerised mode with the backend, tileserver, and ollama.

## Preferred workflow

From the platform root:

```sh
./scripts/setup.sh
./scripts/build_data.sh
./scripts/run.sh
```

The frontend is available at `http://localhost:3000`.

`./scripts/run.sh` wires the frontend to the backend and tileserver containers. Set `FRONTEND_API_BASE_URL` explicitly before running it. If you disable the backend container, it should point at the host-accessible backend URL.

## Repo-local development

For focused frontend work inside this repo:

```sh
npm install
npm run dev
```

Open `http://localhost:3000`.

`./scripts/setup.sh` creates `.env.local` from `.env.example` if it does not already exist.

The frontend does not read data artefacts directly. It talks to backend APIs and tileserver endpoints via environment-based URLs.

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

## Utility script

Rename HQ images with:

```sh
python3 scripts/rename_images.py
```
