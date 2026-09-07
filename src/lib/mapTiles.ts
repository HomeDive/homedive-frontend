export interface VectorSourceConfig {
  type: 'vector';
  tiles: string[];
  minzoom: number;
  maxzoom: number;
}

export const CONSTITUENCY_SOURCE_ID = 'mytiles';
export const CONSTITUENCY_SOURCE_LAYER = 'constituencies';
export const CONSTITUENCY_TILES_URL = '/tiles/{z}/{x}/{y}.pbf';

const DEFAULT_MIN_ZOOM = 0;
/** Matches the tileset built by services/data (TILES_MAX_ZOOM); mapbox-gl overzooms past it. */
const DEFAULT_MAX_ZOOM = 11;

export function getConstituencyTilesetSource(): VectorSourceConfig {
  return {
    type: 'vector',
    tiles: [`${window.location.origin}${CONSTITUENCY_TILES_URL}`],
    minzoom: DEFAULT_MIN_ZOOM,
    maxzoom: DEFAULT_MAX_ZOOM,
  };
}
