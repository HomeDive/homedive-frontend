import { describe, expect, it, vi } from 'vitest';
import {
  CONSTITUENCY_PMTILES_URL,
  getConstituencyTilesetSource,
  registerPmtilesProtocol,
} from '@/lib/mapTiles';

vi.mock('mapbox-gl', () => ({
  default: {
    addProtocol: vi.fn(),
  },
}));

describe('mapTiles', () => {
  it('builds a PMTiles vector source from the same-origin route', () => {
    expect(getConstituencyTilesetSource()).toEqual({
      type: 'vector',
      url: `pmtiles://${window.location.origin}${CONSTITUENCY_PMTILES_URL}`,
      minzoom: 0,
      maxzoom: 14,
    });
  });

  it('registers the PMTiles protocol once', async () => {
    const mapboxgl = (await import('mapbox-gl')).default;

    registerPmtilesProtocol();
    registerPmtilesProtocol();

    expect(mapboxgl.addProtocol).toHaveBeenCalledTimes(1);
    expect(mapboxgl.addProtocol).toHaveBeenCalledWith(
      'pmtiles',
      expect.any(Function),
    );
  });
});
