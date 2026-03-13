import { describe, expect, it } from 'vitest';
import {
  getDisplayFeatureKeys,
  getRequiredLoadingTimelineMs,
} from '@/lib/searchLoading';

describe('searchLoading', () => {
  it('returns extracted feature keys and ignores location keys', () => {
    expect(
      getDisplayFeatureKeys({
        extracted_features: [
          'air_quality%',
          'access_to_green_space',
          'extracted_location_preference',
        ],
        extracted_location_preference: [51.5, -0.12],
      }),
    ).toEqual(['air_quality%', 'access_to_green_space']);
  });

  it('caps the displayed feature keys at four items', () => {
    expect(
      getDisplayFeatureKeys({
        extracted_features: [
          'air_quality%',
          'access_to_green_space',
          'broadband%',
          'schools_per_10k',
          'cinemas_p100k',
        ],
      }),
    ).toHaveLength(4);
  });

  it('computes a minimum loading timeline even for one feature', () => {
    expect(
      getRequiredLoadingTimelineMs({
        extracted_features: ['air_quality%'],
      }),
    ).toBe(1700);
  });
});
