import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '..');
const mastersRoot = path.join(repoRoot, 'image-masters');
const outputRoot = path.join(repoRoot, 'public', 'images-src');

const webpOptions = {
  quality: 76,
  effort: 5,
};

// Loader cards are tiny (84x56 displayed) and inlined as base64 data URIs into
// the intro animation, so they are kept at a lower quality to minimise the
// inlined payload while staying crisp at 2x.
const loaderQuality = 60;

// Written by generateLoaderDataModule so the intro animation can render the
// loader cards from inlined data URIs with no network request.
const loaderDataModulePath = path.join(
  repoRoot,
  'src',
  'generated',
  'loaderImages.ts',
);

const constituencyVariants = [
  {
    name: 'mini',
    rendered:
      '80-84px by 52-56px mini cards, loader shuffle cards, compare headers, methodology header',
    width: 168,
    height: 112,
    sourceQuality: 'lq',
  },
  {
    name: 'compare-mini',
    rendered: '64px by 80px compare intro cards',
    width: 128,
    height: 160,
    sourceQuality: 'lq',
  },
  {
    name: 'card',
    rendered: 'result cards around 330-440px by 160-240px',
    width: 880,
    height: 480,
    sourceQuality: 'hq',
  },
  {
    name: 'modal',
    rendered: 'constituency modal at 280px by 160px',
    width: 560,
    height: 320,
    sourceQuality: 'hq',
  },
];

const uiImages = [
  {
    source: 'ui/loader/load1.png',
    output: 'ui/loader/load1.webp',
    rendered: 'intro loader card at 84px by 56px',
    width: 168,
    height: 112,
    quality: loaderQuality,
  },
  {
    source: 'ui/loader/load2.png',
    output: 'ui/loader/load2.webp',
    rendered: 'intro loader card at 84px by 56px',
    width: 168,
    height: 112,
    quality: loaderQuality,
  },
  {
    source: 'ui/loader/load3.png',
    output: 'ui/loader/load3.webp',
    rendered: 'intro loader card at 84px by 56px',
    width: 168,
    height: 112,
    quality: loaderQuality,
  },
  {
    source: 'ui/loader/load4.png',
    output: 'ui/loader/load4.webp',
    rendered: 'intro loader card at 84px by 56px',
    width: 168,
    height: 112,
    quality: loaderQuality,
  },
  {
    source: 'ui/loader/load5.png',
    output: 'ui/loader/load5.webp',
    rendered: 'intro loader card at 84px by 56px',
    width: 168,
    height: 112,
    quality: loaderQuality,
  },
  {
    source: 'ui/jack-img.png',
    output: 'ui/portraits/jack.webp',
    rendered: 'about page portrait at 56px by 56px',
    width: 112,
    height: 112,
  },
  {
    source: 'ui/hen-img.png',
    output: 'ui/portraits/hen.webp',
    rendered: 'about page portrait at 56px by 56px',
    width: 112,
    height: 112,
  },
  {
    source: 'ui/empty-heart.png',
    output: 'ui/saved/empty-heart.webp',
    rendered: 'saved empty state at 320px wide',
    width: 640,
  },
  {
    source: 'ui/saved-file.png',
    output: 'ui/saved/saved-file.webp',
    rendered: 'saved page hero icon at 64px wide',
    width: 128,
  },
];

const passthroughImages = [
  {
    source: 'og/homedive-og.jpg',
    output: 'og/homedive-og.jpg',
    rendered: 'social preview image at required 1200px by 630px',
    width: 1200,
    height: 630,
    format: 'jpeg',
    quality: 82,
  },
];

const staleReferenceChecks = [
  /\/HQ-images\//,
  /\/LQ-images\//,
  /\/assets\/(?:hen-img|jack-img|empty-heart|saved-file)\.png/,
  /\/loader\/load[1-5]\.png/,
  /['"`]\/homedive-og\.jpg/,
];

const staleReferenceRoots = [
  path.join(repoRoot, 'src'),
  path.join(repoRoot, 'README.md'),
  path.join(repoRoot, 'AGENTS.md'),
];

async function listFiles(dir) {
  try {
    const entries = await fs.readdir(dir, { withFileTypes: true });
    return entries
      .filter((entry) => entry.isFile())
      .map((entry) => path.join(dir, entry.name));
  } catch (error) {
    if (error.code === 'ENOENT') {
      throw new Error(`Missing image source directory: ${dir}`);
    }
    throw error;
  }
}

async function collectTextFiles(targetPath) {
  const stat = await fs.stat(targetPath);

  if (stat.isFile()) {
    return [targetPath];
  }

  const entries = await fs.readdir(targetPath, { withFileTypes: true });
  const nestedFiles = await Promise.all(
    entries.map((entry) => collectTextFiles(path.join(targetPath, entry.name))),
  );
  return nestedFiles.flat();
}

async function assertNoStalePublicImageReferences() {
  const files = (
    await Promise.all(staleReferenceRoots.map(collectTextFiles))
  ).flat();
  const failures = [];

  for (const filePath of files) {
    if (!/\.(css|md|ts|tsx)$/.test(filePath)) continue;

    const contents = await fs.readFile(filePath, 'utf8');
    for (const pattern of staleReferenceChecks) {
      if (pattern.test(contents)) {
        failures.push(path.relative(repoRoot, filePath));
        break;
      }
    }
  }

  if (failures.length > 0) {
    throw new Error(
      `Stale public image references found:\n${failures
        .sort()
        .map((filePath) => `- ${filePath}`)
        .join('\n')}`,
    );
  }
}

async function statIfExists(filePath) {
  try {
    return await fs.stat(filePath);
  } catch (error) {
    if (error.code === 'ENOENT') {
      return null;
    }
    throw error;
  }
}

async function shouldGenerate(sourcePath, outputPath) {
  const [sourceStat, outputStat] = await Promise.all([
    fs.stat(sourcePath),
    statIfExists(outputPath),
  ]);
  return {
    shouldWrite: !outputStat || outputStat.mtimeMs < sourceStat.mtimeMs,
    sourceBytes: sourceStat.size,
    outputBytes: outputStat?.size ?? 0,
  };
}

async function writeResizedImage({
  sourcePath,
  outputPath,
  width,
  height,
  format = 'webp',
  quality,
}) {
  await fs.mkdir(path.dirname(outputPath), { recursive: true });

  let pipeline = sharp(sourcePath).resize({
    width,
    height,
    fit: 'cover',
    position: 'centre',
    withoutEnlargement: true,
  });

  if (format === 'jpeg') {
    pipeline = pipeline.jpeg({ quality, mozjpeg: true });
  } else {
    pipeline = pipeline.webp({
      ...webpOptions,
      quality: quality ?? webpOptions.quality,
    });
  }

  await pipeline.toFile(outputPath);
}

function constituencyCodeFromFile(filePath, suffix) {
  const filename = path.basename(filePath);
  return filename.endsWith(suffix) ? filename.slice(0, -suffix.length) : null;
}

async function generateConstituencies(summary) {
  const sourceDirs = {
    hq: path.join(mastersRoot, 'constituencies', 'HQ-images'),
    lq: path.join(mastersRoot, 'constituencies', 'LQ-images'),
  };

  for (const variant of constituencyVariants) {
    const sourceDir = sourceDirs[variant.sourceQuality];
    const suffix = `_${variant.sourceQuality.toUpperCase()}.webp`;
    const files = await listFiles(sourceDir);

    for (const sourcePath of files) {
      const code = constituencyCodeFromFile(sourcePath, suffix);
      if (!code) continue;

      const outputPath = path.join(
        outputRoot,
        'constituencies',
        variant.name,
        `${code}.webp`,
      );
      const stats = await shouldGenerate(sourcePath, outputPath);
      summary.sourceBytes += stats.sourceBytes;

      if (stats.shouldWrite) {
        await writeResizedImage({
          sourcePath,
          outputPath,
          width: variant.width,
          height: variant.height,
        });
      }

      const outputStat = await fs.stat(outputPath);
      summary.outputBytes += outputStat.size;
      summary.generated += stats.shouldWrite ? 1 : 0;
      summary.checked += 1;
      summary.byVariant[variant.name] =
        (summary.byVariant[variant.name] ?? 0) + 1;
    }
  }
}

async function generateStaticImages(summary, images) {
  for (const image of images) {
    const sourcePath = path.join(mastersRoot, image.source);
    const outputPath = path.join(outputRoot, image.output);
    const stats = await shouldGenerate(sourcePath, outputPath);
    summary.sourceBytes += stats.sourceBytes;

    if (stats.shouldWrite) {
      await writeResizedImage({
        sourcePath,
        outputPath,
        width: image.width,
        height: image.height,
        format: image.format,
        quality: image.quality,
      });
    }

    const outputStat = await fs.stat(outputPath);
    summary.outputBytes += outputStat.size;
    summary.generated += stats.shouldWrite ? 1 : 0;
    summary.checked += 1;
    summary.byVariant[image.output] =
      (summary.byVariant[image.output] ?? 0) + 1;
  }
}

// Inline the generated loader webps as base64 data URIs so the intro animation
// shows the cards from the first frame, with no cold-cache network race.
async function generateLoaderDataModule() {
  const loaderEntries = uiImages
    .filter((image) => image.output.startsWith('ui/loader/load'))
    .sort((a, b) => a.output.localeCompare(b.output));

  const dataUris = [];
  for (const entry of loaderEntries) {
    const buffer = await fs.readFile(path.join(outputRoot, entry.output));
    dataUris.push(`data:image/webp;base64,${buffer.toString('base64')}`);
  }

  const contents =
    '// AUTO-GENERATED by scripts/generate-images.mjs. Do not edit by hand.\n' +
    '// Base64 data URIs for the intro loader cards, inlined so they render\n' +
    '// instantly without a network request. Regenerate with `npm run images:generate`.\n' +
    `export const loaderImages = [\n${dataUris
      .map((uri) => `  '${uri}',`)
      .join('\n')}\n] as const;\n`;

  await fs.mkdir(path.dirname(loaderDataModulePath), { recursive: true });

  // Only rewrite when the content changed to avoid needless churn on every build.
  const existing = await fs
    .readFile(loaderDataModulePath, 'utf8')
    .catch(() => null);
  if (existing !== contents) {
    await fs.writeFile(loaderDataModulePath, contents);
  }
}

function formatBytes(bytes) {
  return `${(bytes / 1024 / 1024).toFixed(1)} MiB`;
}

async function main() {
  await assertNoStalePublicImageReferences();

  const summary = {
    checked: 0,
    generated: 0,
    sourceBytes: 0,
    outputBytes: 0,
    byVariant: {},
  };

  await generateConstituencies(summary);
  await generateStaticImages(summary, uiImages);
  await generateStaticImages(summary, passthroughImages);
  await generateLoaderDataModule();

  console.log(
    `Generated ${summary.generated} of ${summary.checked} image outputs. ` +
      `Source bytes checked: ${formatBytes(summary.sourceBytes)}. ` +
      `Output bytes: ${formatBytes(summary.outputBytes)}.`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
