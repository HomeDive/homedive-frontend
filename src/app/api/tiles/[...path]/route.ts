import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { createReadStream, statSync } from 'fs';
import { stat } from 'fs/promises';
import { resolve } from 'path';
import { logger } from '@/lib/logger';
import { requireEnv } from '@/lib/requiredEnv';

const PMTILES_FILENAME = 'constituencies.pmtiles';
const LOCAL_PMTILES_PATHS = [
  '/app/data/constituencies.pmtiles',
  resolve(process.cwd(), '../data/build/constituencies.pmtiles'),
];
const CONTENT_TYPE = 'application/vnd.pmtiles';
const CACHE_CONTROL = 'public, max-age=3600';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const s3Client = new S3Client({});

type ByteRange = {
  start: number;
  end: number;
};

function isPmtilesPath(path: string[]): boolean {
  return path.length === 1 && path[0] === PMTILES_FILENAME;
}

function parseRangeHeader(
  rangeHeader: string | null,
  fileSize: number,
): ByteRange | null {
  if (!rangeHeader) {
    return null;
  }

  const match = /^bytes=(\d*)-(\d*)$/.exec(rangeHeader);
  if (!match) {
    return null;
  }

  const [, rawStart, rawEnd] = match;
  if (!rawStart && !rawEnd) {
    return null;
  }

  if (!rawStart) {
    const suffixLength = Number(rawEnd);
    if (!Number.isInteger(suffixLength) || suffixLength <= 0) {
      return null;
    }
    return {
      start: Math.max(fileSize - suffixLength, 0),
      end: fileSize - 1,
    };
  }

  const start = Number(rawStart);
  const end = rawEnd ? Number(rawEnd) : fileSize - 1;
  if (
    !Number.isInteger(start) ||
    !Number.isInteger(end) ||
    start < 0 ||
    end < start ||
    start >= fileSize
  ) {
    return null;
  }

  return {
    start,
    end: Math.min(end, fileSize - 1),
  };
}

function buildHeaders(
  contentLength: number,
  range?: ByteRange,
  fileSize?: number,
): Headers {
  const headers = new Headers({
    'accept-ranges': 'bytes',
    'cache-control': CACHE_CONTROL,
    'content-length': String(contentLength),
    'content-type': CONTENT_TYPE,
  });

  if (range && fileSize !== undefined) {
    headers.set(
      'content-range',
      `bytes ${range.start}-${range.end}/${fileSize}`,
    );
  }

  return headers;
}

async function readLocalPmtiles(
  path: string,
  rangeHeader: string | null,
): Promise<Response> {
  const fileStats = await stat(path);
  const byteRange = parseRangeHeader(rangeHeader, fileStats.size);
  const streamOptions = byteRange
    ? { start: byteRange.start, end: byteRange.end }
    : undefined;
  const body = createReadStream(path, streamOptions);
  const contentLength = byteRange
    ? byteRange.end - byteRange.start + 1
    : fileStats.size;

  return new Response(body as unknown as BodyInit, {
    status: byteRange ? 206 : 200,
    headers: buildHeaders(
      contentLength,
      byteRange ?? undefined,
      fileStats.size,
    ),
  });
}

async function readS3Pmtiles(rangeHeader: string | null): Promise<Response> {
  const bucket = requireEnv('PMTILES_S3_BUCKET', process.env.PMTILES_S3_BUCKET);
  const key = requireEnv('PMTILES_S3_KEY', process.env.PMTILES_S3_KEY);
  const response = await s3Client.send(
    new GetObjectCommand({
      Bucket: bucket,
      Key: key,
      ...(rangeHeader ? { Range: rangeHeader } : {}),
    }),
  );

  if (!response.Body) {
    throw new Error('PMTiles S3 response did not include a body');
  }

  const headers = new Headers({
    'accept-ranges': response.AcceptRanges ?? 'bytes',
    'cache-control': CACHE_CONTROL,
    'content-type': CONTENT_TYPE,
  });
  if (response.ContentLength !== undefined) {
    headers.set('content-length', String(response.ContentLength));
  }
  if (response.ContentRange) {
    headers.set('content-range', response.ContentRange);
  }

  return new Response(response.Body.transformToWebStream() as BodyInit, {
    status: response.ContentRange ? 206 : 200,
    headers,
  });
}

function getLocalPmtilesPath(): string | null {
  if (process.env.NODE_ENV === 'production') {
    return null;
  }

  for (const path of LOCAL_PMTILES_PATHS) {
    try {
      statSync(path);
      return path;
    } catch {
      continue;
    }
  }

  return null;
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ path: string[] }> },
) {
  const { path } = await params;
  if (!isPmtilesPath(path)) {
    return new Response(JSON.stringify({ error: 'Tile path not found' }), {
      status: 404,
      headers: { 'content-type': 'application/json' },
    });
  }

  try {
    const rangeHeader = req.headers.get('range');
    const localPath = getLocalPmtilesPath();
    if (!localPath) {
      return await readS3Pmtiles(rangeHeader);
    }
    return await readLocalPmtiles(localPath, rangeHeader);
  } catch (error) {
    logger.error('PMTiles request failed', { error });
    return new Response(JSON.stringify({ error: 'Tiles request failed' }), {
      status: 502,
      headers: { 'content-type': 'application/json' },
    });
  }
}
