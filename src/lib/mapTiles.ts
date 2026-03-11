export interface VectorTilesetMetadata {
  tiles: string[];
  minzoom?: number;
  maxzoom?: number;
  bounds?: [number, number, number, number];
}

export interface VectorSourceConfig {
  type: 'vector';
  tiles: string[];
  minzoom: number;
  maxzoom: number;
  bounds?: [number, number, number, number];
}

export const CONSTITUENCY_SOURCE_ID = 'mytiles';
export const CONSTITUENCY_SOURCE_LAYER = 'constituencies';
export const CONSTITUENCY_TILESET_METADATA_URL =
  '/api/tiles/data/constituencies.json';

const TILES_PROXY_PREFIX = '/api/tiles';
const FALLBACK_TILE_PATH = '/data/constituencies/{z}/{x}/{y}.pbf';
const DEFAULT_MIN_ZOOM = 0;
const DEFAULT_MAX_ZOOM = 14;

export function toProxyTileUrl(tileUrl: string): string {
  const origin = window.location.origin;

  if (tileUrl.startsWith('/api/tiles/')) {
    return `${origin}${tileUrl}`;
  }

  if (tileUrl.startsWith('/')) {
    return `${origin}${TILES_PROXY_PREFIX}${tileUrl}`;
  }

  const pathAndQuery = tileUrl.replace(/^https?:\/\/[^/]+/, '');
  const proxiedPathAndQuery = pathAndQuery.startsWith(TILES_PROXY_PREFIX)
    ? pathAndQuery
    : `${TILES_PROXY_PREFIX}${pathAndQuery}`;

  return `${origin}${proxiedPathAndQuery}`;
}

export function getFallbackTilesetSource(): VectorSourceConfig {
  return {
    type: 'vector',
    tiles: [toProxyTileUrl(FALLBACK_TILE_PATH)],
    minzoom: DEFAULT_MIN_ZOOM,
    maxzoom: DEFAULT_MAX_ZOOM,
  };
}

export function buildTilesetSource(
  metadata: VectorTilesetMetadata,
): VectorSourceConfig {
  const fallbackSource = getFallbackTilesetSource();

  return {
    ...fallbackSource,
    tiles: metadata.tiles.map(toProxyTileUrl),
    minzoom: metadata.minzoom ?? fallbackSource.minzoom,
    maxzoom: metadata.maxzoom ?? fallbackSource.maxzoom,
    ...(metadata.bounds ? { bounds: metadata.bounds } : {}),
  };
}

export async function loadTilesetSource(
  metadataUrl = CONSTITUENCY_TILESET_METADATA_URL,
): Promise<VectorSourceConfig> {
  try {
    const response = await fetch(metadataUrl);
    if (!response.ok) {
      return getFallbackTilesetSource();
    }

    const metadata = (await response.json()) as VectorTilesetMetadata;
    return buildTilesetSource(metadata);
  } catch {
    return getFallbackTilesetSource();
  }
}
