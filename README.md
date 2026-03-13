# HomeDive Frontend

Frontend application for the HomeDive platform, built with Next.js.

## Local development

From the platform root, start the full containerised stack with:

```bash
./scripts/run.sh
```

If you only need frontend dependencies locally inside this repo:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Docker

Build the image:

```bash
docker build -t homedive .
```

Run the container:

```bash
docker run -p 3000:3000 --rm homedive
```

## Data dependencies

Tile and constituency data are produced in `services/data`. Build those artefacts from the platform root before running flows that depend on them.

## Tests and checks

```bash
npm run lint
npm run format:check
npm run test:unit
npm run test:integration
npm run test:e2e
```

## Utility scripts

Rename HQ images using:

```bash
python3 scripts/rename_images.py
```
