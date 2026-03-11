import { describe, expect, it, vi } from 'vitest';
import {
  buildTilesetSource,
  getFallbackTilesetSource,
  loadTilesetSource,
  toProxyTileUrl,
} from '@/lib/mapTiles';

describe('mapTiles', () => {
  const origin = window.location.origin;

  it('rewrites absolute tileserver URLs through the frontend proxy', () => {
    expect(
      toProxyTileUrl(
        'http://tileserver:8080/data/constituencies/{z}/{x}/{y}.pbf?foo=bar',
      ),
    ).toBe(`${origin}/api/tiles/data/constituencies/{z}/{x}/{y}.pbf?foo=bar`);
  });

  it('preserves existing proxied tile URLs', () => {
    expect(
      toProxyTileUrl('/api/tiles/data/constituencies/{z}/{x}/{y}.pbf'),
    ).toBe(`${origin}/api/tiles/data/constituencies/{z}/{x}/{y}.pbf`);
  });

  it('builds a vector source from tileset metadata', () => {
    expect(
      buildTilesetSource({
        tiles: ['http://tileserver:8080/data/constituencies/{z}/{x}/{y}.pbf'],
        minzoom: 2,
        maxzoom: 11,
        bounds: [-8.65, 49.86, 1.76, 60.86],
      }),
    ).toEqual({
      type: 'vector',
      tiles: [`${origin}/api/tiles/data/constituencies/{z}/{x}/{y}.pbf`],
      minzoom: 2,
      maxzoom: 11,
      bounds: [-8.65, 49.86, 1.76, 60.86],
    });
  });

  it('falls back when the metadata request fails', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('boom')));

    await expect(
      loadTilesetSource('/api/tiles/data/missing.json'),
    ).resolves.toEqual(getFallbackTilesetSource());

    vi.unstubAllGlobals();
  });
});
