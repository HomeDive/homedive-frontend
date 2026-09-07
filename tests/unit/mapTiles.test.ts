import { describe, expect, it } from 'vitest';
import {
  CONSTITUENCY_TILES_URL,
  getConstituencyTilesetSource,
} from '@/lib/mapTiles';

describe('mapTiles', () => {
  it('builds a vector source from the same-origin tile route', () => {
    expect(getConstituencyTilesetSource()).toEqual({
      type: 'vector',
      tiles: [`${window.location.origin}${CONSTITUENCY_TILES_URL}`],
      minzoom: 0,
      maxzoom: 11,
    });
  });

  it('uses a tile template mapbox-gl can fetch natively', () => {
    // mapbox-gl has no addProtocol, so the source must resolve over plain
    // http(s) rather than a custom scheme such as pmtiles://.
    const [tileUrl] = getConstituencyTilesetSource().tiles;

    expect(tileUrl).toMatch(/^https?:\/\//);
    expect(tileUrl).toContain('{z}/{x}/{y}');
  });
});
