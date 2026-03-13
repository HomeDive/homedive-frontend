import { describe, expect, it } from 'vitest';
import {
  buildResultPinFeatureCollection,
  createEmptyResultPinFeatureCollection,
  splitResultPinFeatureCollection,
} from '@/lib/mapPins';

describe('mapPins', () => {
  it('builds pin features in result order and marks the active constituency', () => {
    const featureCollection = buildResultPinFeatureCollection({
      resultConstituencyCodes: ['E14001064', 'E14001063', 'E14001334'],
      selectedConstituencyCode: 'E14001063',
      sourceFeatures: [
        {
          properties: {
            PCON24CD: 'E14001063',
            PCON24NM: 'Aldershot',
            LAT: '51.2487',
            LONG: '-0.7634',
          },
        },
        {
          properties: {
            PCON24CD: 'E14001063',
            PCON24NM: 'Aldershot',
            LAT: '55.0000',
            LONG: '-3.0000',
          },
        },
        {
          properties: {
            PCON24CD: 'E14001064',
            PCON24NM: 'Aldridge-Brownhills',
            LAT: 52.6087,
            LONG: -1.9322,
          },
        },
        {
          properties: {
            PCON24CD: 'E14001334',
            PCON24NM: 'Test and Place',
            LAT: 'invalid',
            LONG: '-0.1000',
          },
        },
        {
          properties: {
            PCON24CD: 'E14001334',
            PCON24NM: 'Test and Place',
            LAT: '51.5010',
            LONG: '-0.1416',
          },
        },
      ],
    });

    expect(
      featureCollection.features.map(
        (feature) => feature.properties.constituencyCode,
      ),
    ).toEqual(['E14001064', 'E14001063', 'E14001334']);
    expect(featureCollection.features[0].geometry.coordinates).toEqual([
      -1.9322, 52.6087,
    ]);
    expect(featureCollection.features[1].properties.isSelected).toBe(true);
    expect(featureCollection.features[1].properties.latitude).toBe(51.2487);
    expect(featureCollection.features[1].properties.longitude).toBe(-0.7634);
  });

  it('splits the selected pin out from the clustered pin source', () => {
    const featureCollection = buildResultPinFeatureCollection({
      resultConstituencyCodes: ['E14001064', 'E14001063'],
      selectedConstituencyCode: 'E14001063',
      sourceFeatures: [
        {
          properties: {
            PCON24CD: 'E14001063',
            PCON24NM: 'Aldershot',
            LAT: '51.2487',
            LONG: '-0.7634',
          },
        },
        {
          properties: {
            PCON24CD: 'E14001064',
            PCON24NM: 'Aldridge-Brownhills',
            LAT: 52.6087,
            LONG: -1.9322,
          },
        },
      ],
    });

    const { defaultPins, selectedPins } =
      splitResultPinFeatureCollection(featureCollection);

    expect(defaultPins.features).toHaveLength(1);
    expect(defaultPins.features[0].properties.constituencyCode).toBe(
      'E14001064',
    );
    expect(selectedPins.features).toHaveLength(1);
    expect(selectedPins.features[0].properties.constituencyCode).toBe(
      'E14001063',
    );
  });

  it('creates an empty feature collection helper', () => {
    expect(createEmptyResultPinFeatureCollection()).toEqual({
      type: 'FeatureCollection',
      features: [],
    });
  });
});
