import {
  FEATURE_LABELS,
  allLQImageNames,
  allImages,
  CONSTITUENCY_CODE_TO_NAME,
} from './constants';

// Helper function to format constituency name
const formatConstituencyName = (name: string): string => {
  return name.replace(/\s+and\s+/g, ' & ');
};

// Helper function to format feature values
const formatFeatureValue = (featureName: string, value: any): string => {
  // Special case: house price should display with £ and thousands separators
  if (featureName === 'med_house_price_24£') {
    const maybeRaw =
      typeof value === 'object'
        ? ((value as any).raw ?? (value as any).score ?? (value as any).value)
        : value;
    const numeric = typeof maybeRaw === 'number' ? maybeRaw : Number(maybeRaw);
    if (Number.isFinite(numeric)) {
      return `£${Math.round(numeric).toLocaleString()}`;
    }
    return 'N/A';
  }
  // Special case: distances should include a space and 'km'
  else if (
    featureName === 'distance_from_airport_km' ||
    featureName === 'distance_from_hospital_km'
  ) {
    const maybeRaw =
      typeof value === 'object'
        ? ((value as any).raw ?? (value as any).score ?? (value as any).value)
        : value;
    const numeric = typeof maybeRaw === 'number' ? maybeRaw : Number(maybeRaw);
    if (Number.isFinite(numeric)) {
      return `${numeric.toFixed(1)} km`;
    }
    return 'N/A';
  }
  // Object case: accept numeric strings too, prefer 'raw' from API, fallback to 'score'
  else if (typeof value === 'object') {
    const rawScore =
      (value as any).raw ?? (value as any).score ?? (value as any).value;
    const numericScore =
      typeof rawScore === 'number' ? rawScore : Number(rawScore);
    if (Number.isFinite(numericScore)) {
      return numericScore.toFixed(1);
    }
    // If object doesn't have valid numeric properties, return N/A
    return 'N/A';
  }
  // Number or numeric string
  else if (typeof value === 'number' && Number.isFinite(value)) {
    return value.toFixed(1);
  } else {
    const asNumber = Number(value);
    if (Number.isFinite(asNumber)) {
      return asNumber.toFixed(1);
    }
    // Last resort: return N/A if raw value is not available
    return 'N/A';
  }
};

// Helper function to process search results
const processSearchResults = (data: {
  results?: Array<{
    constituencyCode?: string;
    sampleFeatures?: Array<{
      featureKey: string;
      raw: number | null;
      bucket: string;
    }>;
  }>;
  resultsSummary?: string;
}) => {
  const topResults = data.results || [];
  const resultsSummary = data.resultsSummary || '';

  const validResults = topResults.filter(
    (r) => r.constituencyCode && Array.isArray(r.sampleFeatures),
  );

  const processedResults = validResults.map((result) => {
    const constituencyCode = result.constituencyCode!;
    const constituencyName =
      CONSTITUENCY_CODE_TO_NAME[constituencyCode] || constituencyCode;
    const sampleFeatures = result.sampleFeatures!;

    const features = sampleFeatures.slice(0, 4).map((sampleFeature) => {
      const featureValue = {
        raw: sampleFeature.raw,
        bucket: sampleFeature.bucket,
      };
      return {
        name: sampleFeature.featureKey,
        displayName:
          FEATURE_LABELS[
            sampleFeature.featureKey as keyof typeof FEATURE_LABELS
          ] || sampleFeature.featureKey,
        displayValue: formatFeatureValue(
          sampleFeature.featureKey,
          featureValue,
        ),
        bucket: sampleFeature.bucket || null,
      };
    });

    return {
      constituencyName,
      constituency_code: constituencyCode,
      displayName: formatConstituencyName(constituencyName),
      features,
    };
  });

  return {
    results: processedResults,
    resultsSummary,
  };
};

// GSS Code mapping for constituency images
const getImagePath = (
  constituencyName: string,
  quality: 'hq' | 'lq' = 'hq',
) => {
  // If constituency doesn't have an image, use the default fallback image
  const hasImage = allImages.includes(constituencyName);
  const imageCode = hasImage ? constituencyName : 'E14001534';

  return `/${
    quality === 'hq' ? 'HQ-images' : 'LQ-images'
  }/${imageCode}_${quality.toUpperCase()}.webp`;
};

const getRandomShuffleImages = (seed?: string) => {
  if (!seed) {
    // Fallback to truly random if no seed provided
    const shuffled = [...allLQImageNames].sort(() => Math.random() - 0.5);
    return shuffled.slice(0, 3);
  }

  // Use seed to generate deterministic "random" order
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    const char = seed.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32-bit integer
  }

  // Use hash to shuffle deterministically
  const shuffled = [...allLQImageNames].sort(() => {
    hash = (hash * 9301 + 49297) % 233280;
    return hash / 233280 - 0.5;
  });

  return shuffled.slice(0, 3);
};

// Helper function to get bucket class name
const getBucketClass = (
  bucket: string | null,
  displayValue?: string,
): string => {
  if (displayValue === 'N/A') {
    return 'bucket-na';
  } else if (!bucket) {
    return 'bucket-default';
  } else {
    const normalized = bucket.toLowerCase().trim();
    if (normalized === 'outstanding') {
      return 'bucket-outstanding';
    } else if (normalized === 'great') {
      return 'bucket-great';
    } else if (normalized === 'good') {
      return 'bucket-good';
    } else if (normalized === 'average') {
      return 'bucket-average';
    } else if (normalized === 'poor') {
      return 'bucket-poor';
    } else {
      return 'bucket-default';
    }
  }
};

export {
  formatConstituencyName,
  formatFeatureValue,
  getBucketClass,
  processSearchResults,
  getImagePath,
  getRandomShuffleImages,
};
