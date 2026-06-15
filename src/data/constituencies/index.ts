import constituencyBlurbs from './constituency_blurbs.json';
import constituencyCodeToName from './constituency_code_to_name.json';
import constituencyCentroids from './constituency_centroids.json';
import constituencyOnTheMarketUrls from './constituency_onthemarket_urls.json';
import constituencyRightmoveUrls from './constituency_rightmove_urls.json';
import constituencyZooplaUrls from './constituency_zoopla_urls.json';

export const CONSTITUENCY_BLURBS = constituencyBlurbs as Record<string, string>;

export const CONSTITUENCY_CODE_TO_NAME = constituencyCodeToName as Record<
  string,
  string
>;

export const CONSTITUENCY_CENTROIDS = constituencyCentroids as Record<
  string,
  { name: string; lat: number; lon: number }
>;

export const CONSTITUENCY_ONTHEMARKET_URLS =
  constituencyOnTheMarketUrls as Record<string, { onthemarket_url?: string }>;

export const CONSTITUENCY_RIGHTMOVE_URLS = constituencyRightmoveUrls as Record<
  string,
  { rightmove_url?: string }
>;

export const CONSTITUENCY_ZOOPLA_URLS = constituencyZooplaUrls as Record<
  string,
  { zoopla_url?: string }
>;

export const CONSTITUENCY_NAME_TO_CODE: Record<string, string> =
  Object.fromEntries(
    Object.entries(CONSTITUENCY_CODE_TO_NAME).map(([code, name]) => [
      name,
      code,
    ]),
  );
