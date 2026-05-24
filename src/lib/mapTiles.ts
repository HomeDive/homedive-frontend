import mapboxgl from 'mapbox-gl';
import { Protocol } from 'pmtiles';

export interface VectorSourceConfig {
  type: 'vector';
  url: string;
  minzoom: number;
  maxzoom: number;
}

export const CONSTITUENCY_SOURCE_ID = 'mytiles';
export const CONSTITUENCY_SOURCE_LAYER = 'constituencies';
export const CONSTITUENCY_PMTILES_URL = '/api/tiles/constituencies.pmtiles';

const DEFAULT_MIN_ZOOM = 0;
const DEFAULT_MAX_ZOOM = 14;
const PMTILES_PROTOCOL = 'pmtiles';

let pmtilesProtocolRegistered = false;

export function registerPmtilesProtocol(): void {
  if (pmtilesProtocolRegistered) {
    return;
  }

  const protocol = new Protocol();
  const mapboxWithProtocol = mapboxgl as typeof mapboxgl & {
    addProtocol: (name: string, handler: typeof protocol.tile) => void;
  };
  mapboxWithProtocol.addProtocol(PMTILES_PROTOCOL, protocol.tile);
  pmtilesProtocolRegistered = true;
}

export function getConstituencyTilesetSource(): VectorSourceConfig {
  return {
    type: 'vector',
    url: `${PMTILES_PROTOCOL}://${window.location.origin}${CONSTITUENCY_PMTILES_URL}`,
    minzoom: DEFAULT_MIN_ZOOM,
    maxzoom: DEFAULT_MAX_ZOOM,
  };
}
