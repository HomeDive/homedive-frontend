import { FEATURE_LABELS, allLQImageNames } from "./constants";

// Helper function to format constituency name
const formatConstituencyName = (name: string): string => {
  return name.replace(/\s+and\s+/g, " & ");
};

// Helper function to format feature values
const formatFeatureValue = (featureName: string, value: any): string => {
  // Ensure value is a valid number before calling numeric methods
  if (typeof value === "number" && !isNaN(value)) {
    if (
      featureName === "distance_from_airport_km" ||
      featureName === "distance_from_hospital_km"
    ) {
      return `${value.toFixed(2)}km`;
    } else if (featureName === "med_house_price_24£") {
      // Format house price with £ and comma notation
      return `£${value.toLocaleString()}`;
    } else {
      return value.toFixed(2);
    }
  } else {
    // Fallback for non-numeric values - convert to string
    return String(value || "N/A");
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
    .slice(0, 3)
    .map(
      (result: {
        constituency_name?: string;
        name?: string;
        constituency_code?: string;
        [key: string]: any;
      }) => {
        // Select exactly 4 features to display
        const selectedFeatures = selectDisplayFeatures(extractedFeatures, 4);

        // Filter to only include features that exist in this result
        const availableFeatures = selectedFeatures.filter(
          (featureName) =>
            result.hasOwnProperty(featureName) &&
            result[featureName] !== undefined
        );

        // Create feature objects using the individual constituency's data
        const features = availableFeatures.map((featureName) => ({
          name: featureName,
          displayName:
            FEATURE_LABELS[featureName as keyof typeof FEATURE_LABELS] ||
            featureName,
          displayValue: formatFeatureValue(featureName, result[featureName]),
        }));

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
  console.log("getImagePath called with:", constituencyName, quality);

  // All inputs should now be GSS codes - use new naming convention
  return `/${
    quality === "hq" ? "HQ-images" : "LQ-images"
  }/${constituencyName}_${quality.toUpperCase()}.webp`;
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

export {
  formatConstituencyName,
  formatFeatureValue,
  getRandomFeatures,
  selectDisplayFeatures,
  processSearchResults,
  getImagePath,
  getRandomShuffleImages,
};
