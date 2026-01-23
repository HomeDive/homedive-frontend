import { FEATURE_LABELS, allLQImageNames, allImages } from "./constants";

// Helper function to format constituency name
const formatConstituencyName = (name: string): string => {
  return name.replace(/\s+and\s+/g, " & ");
};

// Helper function to format feature values
const formatFeatureValue = (featureName: string, value: any): string => {
  // Special case: house price should display with £ and thousands separators
  if (featureName === "med_house_price_24£") {
    const maybeRaw = typeof value === "object" ? (value as any).raw ?? (value as any).score ?? (value as any).value : value;
    const numeric = typeof maybeRaw === "number" ? maybeRaw : Number(maybeRaw);
    if (Number.isFinite(numeric)) {
      return `£${Math.round(numeric).toLocaleString()}`;
    }
    return "N/A";
  }
  // Special case: distances should include a space and 'km'
  else if (
    featureName === "distance_from_airport_km" ||
    featureName === "distance_from_hospital_km"
  ) {
    const maybeRaw =
      typeof value === "object"
        ? (value as any).raw ?? (value as any).score ?? (value as any).value
        : value;
    const numeric = typeof maybeRaw === "number" ? maybeRaw : Number(maybeRaw);
    if (Number.isFinite(numeric)) {
      return `${numeric.toFixed(1)} km`;
    }
    return "N/A";
  }
  // Object case: accept numeric strings too, prefer 'raw' from API, fallback to 'score'
  else if (typeof value === "object") {
    const rawScore = (value as any).raw ?? (value as any).score ?? (value as any).value;
    const numericScore =
      typeof rawScore === "number" ? rawScore : Number(rawScore);
    if (Number.isFinite(numericScore)) {
      return numericScore.toFixed(1);
    }
    // If object doesn't have valid numeric properties, return N/A
    return "N/A";
  }
  // Number or numeric string
  else if (typeof value === "number" && Number.isFinite(value)) {
    return value.toFixed(1);
  }
  else {
    const asNumber = Number(value);
    if (Number.isFinite(asNumber)) {
      return asNumber.toFixed(1);
    }
    // Last resort: return N/A if raw value is not available
    return "N/A";
  }
};

// Helper function to get random features
const getRandomFeatures = (allFeatures: string[], count: number): string[] => {
  const shuffled = [...allFeatures].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
};

// Helper function to select exactly 4 display features based on extractedFeatures
const selectDisplayFeatures = (
  extractedFeatures: string[],
  totalNeeded: number = 4
): string[] => {
  const allFeatureNames = Object.keys(FEATURE_LABELS);

  if (extractedFeatures.length === totalNeeded) {
    // Exactly 4 extracted features - return them as-is
    return extractedFeatures;
  } else if (extractedFeatures.length < totalNeeded) {
    // Less than 4 extracted features - prioritize extracted ones, then fill with random
    const remainingCount = totalNeeded - extractedFeatures.length;
    const availableFeatures = allFeatureNames.filter(
      (feature) => !extractedFeatures.includes(feature)
    );
    const randomFeatures = getRandomFeatures(availableFeatures, remainingCount);
    return [...extractedFeatures, ...randomFeatures];
  } else {
    // More than 4 extracted features - randomly select 4 from extracted ones
    return getRandomFeatures(extractedFeatures, totalNeeded);
  }
};

// Helper function to process search results
const processSearchResults = (data: {
  featuresMean?: Record<string, number>;
  results?: Array<{
    constituency_name?: string;
    name?: string;
    constituency_code?: string;
    [key: string]: any;
  }>;
  extractedFeatures?: string[];
  resultsSummary?: string;
}) => {
  const topResults = data.results || [];
  const resultsSummary = data.resultsSummary || "";
  const extractedFeatures = data.extractedFeatures || [];

  const processedResults = topResults
    .map(
      (result: {
        constituency_name?: string;
        name?: string;
        constituency_code?: string;
        [key: string]: any;
      }) => {
        // Select target number of features
        const totalNeeded = 4;
        const selectedFeatures = selectDisplayFeatures(extractedFeatures, totalNeeded);

        // Keep only selected features that exist on this result
        let availableFeatures = selectedFeatures.filter(
          (featureName) =>
            Object.prototype.hasOwnProperty.call(result, featureName) &&
            result[featureName] != null // exclude null and undefined
        );

        // Backfill if fewer than required: choose random valid features from the full set
        if (availableFeatures.length < totalNeeded) {
          const existingValid = Object.keys(FEATURE_LABELS).filter(
            (featureName) =>
              !availableFeatures.includes(featureName) &&
              Object.prototype.hasOwnProperty.call(result, featureName) &&
              result[featureName] != null
          );
          const toAdd = getRandomFeatures(
            existingValid,
            Math.max(0, totalNeeded - availableFeatures.length)
          );
          availableFeatures = [...availableFeatures, ...toAdd];
        }

        // Create feature objects using the individual constituency's data
        const features = availableFeatures.slice(0, totalNeeded).map((featureName) => {
          const featureValue = result[featureName];
          const bucket =
            typeof featureValue === "object" && featureValue !== null
              ? (featureValue as any).bucket ?? (featureValue as any).label
              : null;
          return {
            name: featureName,
            displayName:
              FEATURE_LABELS[featureName as keyof typeof FEATURE_LABELS] ||
              featureName,
            displayValue: formatFeatureValue(featureName, featureValue),
            bucket: bucket || null,
          };
        });

        return {
          constituencyName: result.constituency_name || result.name || "",
          constituency_code: result.constituency_code || "",
          displayName: formatConstituencyName(
            result.constituency_name || result.name || ""
          ),
          features,
        } as {
          constituencyName: string;
          constituency_code: string;
          displayName: string;
          features: {
            name: string;
            displayName: string;
            displayValue: string;
            bucket: string | null;
          }[];
        };
      }
    );

  return {
    results: processedResults,
    resultsSummary,
  };
};

// GSS Code mapping for constituency images
const getImagePath = (
  constituencyName: string,
  quality: "hq" | "lq" = "hq"
) => {
  // If constituency doesn't have an image, use the default fallback image
  const hasImage = allImages.includes(constituencyName);
  const imageCode = hasImage ? constituencyName : "E14001534";
  
  return `/${
    quality === "hq" ? "HQ-images" : "LQ-images"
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
const getBucketClass = (bucket: string | null, displayValue?: string): string => {
  if (displayValue === "N/A") {
    return "bucket-na";
  } else if (!bucket) {
    return "bucket-default";
  } else {
    const normalized = bucket.toLowerCase().trim();
    if (normalized === "outstanding") {
      return "bucket-outstanding";
    } else if (normalized === "great") {
      return "bucket-great";
    } else if (normalized === "good") {
      return "bucket-good";
    } else if (normalized === "average") {
      return "bucket-average";
    } else if (normalized === "poor") {
      return "bucket-poor";
    } else {
      return "bucket-default";
    }
  }
};

export {
  formatConstituencyName,
  formatFeatureValue,
  getBucketClass,
  getRandomFeatures,
  selectDisplayFeatures,
  processSearchResults,
  getImagePath,
  getRandomShuffleImages,
};
