import { describe, expect, it } from 'vitest';
import {
  formatConstituencyName,
  formatFeatureValue,
  getBucketClass,
  processSearchResults,
} from '@/lib/utils';

describe('utils', () => {
  it('formats constituency names with ampersand', () => {
    expect(formatConstituencyName('Richmond and Kingston')).toBe(
      'Richmond & Kingston',
    );
  });

  it('formats feature values by feature type', () => {
    expect(formatFeatureValue('med_house_price_24£', { raw: 456789.3 })).toBe(
      '£456,789',
    );
    expect(formatFeatureValue('distance_from_airport_km', { raw: 11.24 })).toBe(
      '11.2 km',
    );
    expect(formatFeatureValue('population_density', { raw: 9.876 })).toBe(
      '9.9',
    );
    expect(formatFeatureValue('population_density', 'bad-value')).toBe('N/A');
  });

  it('maps bucket values to css classes', () => {
    expect(getBucketClass('Outstanding')).toBe('bucket-outstanding');
    expect(getBucketClass('unknown')).toBe('bucket-default');
    expect(getBucketClass(null, 'N/A')).toBe('bucket-na');
  });

  it('processes search response into ui-ready cards', () => {
    const result = processSearchResults({
      resultsSummary: 'Top results',
      results: [
        {
          constituencyCode: 'E14001334',
          sampleFeatures: [
            {
              featureKey: 'distance_from_airport_km',
              raw: 2.5,
              bucket: 'Great',
            },
            {
              featureKey: 'med_house_price_24£',
              raw: 400000,
              bucket: 'Average',
            },
            {
              featureKey: 'air_quality%',
              raw: 55,
              bucket: 'Good',
              homediveScore: 64,
            },
          ],
        },
      ],
    });

    expect(result.resultsSummary).toBe('Top results');
    expect(result.results).toHaveLength(1);
    expect(result.results[0].constituency_code).toBe('E14001334');
    expect(result.results[0].features[0].displayName).toBe('Nearest Airport');
    expect(result.results[0].features[0].displayValue).toBe('2.5 km');
    expect(result.results[0].features[1].displayValue).toBe('£400,000');
    expect(result.results[0].features[2].displayValue).toBe('64');
  });
});
