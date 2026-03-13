export interface ConstituencySourceFeatureLike {
  properties?: {
    PCON24CD?: unknown;
    PCON24NM?: unknown;
    LAT?: unknown;
    LONG?: unknown;
  } | null;
}

export interface ResultPinProperties {
  constituencyCode: string;
  constituencyName: string;
  latitude: number;
  longitude: number;
  isSelected: boolean;
}

export interface ResultPinFeature {
  type: 'Feature';
  geometry: {
    type: 'Point';
    coordinates: [number, number];
  };
  properties: ResultPinProperties;
}

export interface ResultPinFeatureCollection {
  type: 'FeatureCollection';
  features: ResultPinFeature[];
}

interface BuildResultPinFeatureCollectionOptions {
  resultConstituencyCodes: string[];
  sourceFeatures: ConstituencySourceFeatureLike[];
  selectedConstituencyCode?: string;
}

export function createEmptyResultPinFeatureCollection(): ResultPinFeatureCollection {
  return {
    type: 'FeatureCollection',
    features: [],
  };
}

export function buildResultPinFeatureCollection({
  resultConstituencyCodes,
  sourceFeatures,
  selectedConstituencyCode,
}: BuildResultPinFeatureCollectionOptions): ResultPinFeatureCollection {
  const pointsByCode = new Map<
    string,
    {
      constituencyName: string;
      coordinates: [number, number];
    }
  >();

  sourceFeatures.forEach((feature) => {
    const code =
      typeof feature.properties?.PCON24CD === 'string'
        ? feature.properties.PCON24CD
        : '';

    if (!code || pointsByCode.has(code)) {
      return;
    }

    const latitude = Number(feature.properties?.LAT);
    const longitude = Number(feature.properties?.LONG);

    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return;
    }

    const constituencyName =
      typeof feature.properties?.PCON24NM === 'string' &&
      feature.properties.PCON24NM.length > 0
        ? feature.properties.PCON24NM
        : code;

    pointsByCode.set(code, {
      constituencyName,
      coordinates: [longitude, latitude],
    });
  });

  return {
    type: 'FeatureCollection',
    features: resultConstituencyCodes.flatMap((code) => {
      const point = pointsByCode.get(code);

      if (!point) {
        return [];
      }

      return [
        {
          type: 'Feature',
          geometry: {
            type: 'Point',
            coordinates: point.coordinates,
          },
          properties: {
            constituencyCode: code,
            constituencyName: point.constituencyName,
            latitude: point.coordinates[1],
            longitude: point.coordinates[0],
            isSelected: code === selectedConstituencyCode,
          },
        },
      ];
    }),
  };
}

export function splitResultPinFeatureCollection(
  featureCollection: ResultPinFeatureCollection,
): {
  defaultPins: ResultPinFeatureCollection;
  selectedPins: ResultPinFeatureCollection;
} {
  const defaultPins = createEmptyResultPinFeatureCollection();
  const selectedPins = createEmptyResultPinFeatureCollection();

  featureCollection.features.forEach((feature) => {
    if (feature.properties.isSelected) {
      selectedPins.features.push(feature);
      return;
    }

    defaultPins.features.push(feature);
  });

  return { defaultPins, selectedPins };
}
