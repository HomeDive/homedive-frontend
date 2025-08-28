import { FEATURE_LABELS, gssMapping, allLQImageNames } from './constants';

// Helper function to format constituency name
const formatConstituencyName = (name: string): string => {
  return name.replace(/\s+and\s+/g, ' & ');
};

// Helper function to format feature values
const formatFeatureValue = (featureName: string, value: number): string => {
  if (featureName === 'distance_from_airport_km' || featureName === 'distance_from_hospital_km') {
    return `${value.toFixed(2)}km`;
  } else if (featureName === 'med_house_price_24£') {
    // Format house price with £ and comma notation
    return `£${value.toLocaleString()}`;
  } else {
    return value.toFixed(2);
  }
};

// Helper function to get random features
const getRandomFeatures = (allFeatures: string[], count: number): string[] => {
  const shuffled = [...allFeatures].sort(() => 0.5 - Math.random());
  return shuffled.slice(0, count);
};

// Helper function to process search results
const processSearchResults = (data: { featuresMean?: Record<string, number>; results?: Array<{ constituency_name?: string; name?: string; [key: string]: any }>; resultsSummary?: string }) => {
  const topResults = data.results || [];
  const resultsSummary = data.resultsSummary || '';
  
  const processedResults = topResults.slice(0, 3).map((result: { constituency_name?: string; name?: string; [key: string]: any }) => {
    // Get all feature names from FEATURE_LABELS that exist in this result
    const availableFeatures = Object.keys(FEATURE_LABELS).filter(featureName => 
      result.hasOwnProperty(featureName) && result[featureName] !== undefined
    );
    
    // Create feature objects using the individual constituency's data
    const features = availableFeatures.map(featureName => ({
      name: featureName,
      displayName: FEATURE_LABELS[featureName as keyof typeof FEATURE_LABELS] || featureName,
      displayValue: formatFeatureValue(featureName, result[featureName])
    }));
    
    return {
      constituencyName: result.constituency_name || result.name || '',
      displayName: formatConstituencyName(result.constituency_name || result.name || ''),
      features
    };
  });

  return {
    results: processedResults,
    resultsSummary
  };
};

// Convert backend constituency name to our image naming format
const convertBackendNameToImageName = (backendName: string): string => {
  // Convert "edmonton and winchmore hill" to "edmonton+winchmore_hill"
  return backendName
    .toLowerCase()
    .replace(/\s+and\s+/g, '+')
    .replace(/\s+/g, '_');
};

// GSS Code mapping for constituency images
const getImagePath = (constituencyName: string, quality: 'hq' | 'lq' = 'hq') => {

  // Special case for Queen's Park - force the correct image path
  if (constituencyName === "Queen's Park and Maida Vale") {
    return `/${quality === 'hq' ? 'HQ-images' : 'LQ-images'}/E14001435_queens_park_maida_vale_${quality}.webp`;
  }

  const gssCode = gssMapping[constituencyName as keyof typeof gssMapping];
  if (!gssCode) {
    console.warn(`No GSS code found for constituency: ${constituencyName}`);
    return `/${quality === 'hq' ? 'HQ-images' : 'LQ-images'}/${constituencyName}.webp`; // fallback to old path
  }

  // Convert constituency name to underscore format for new naming convention
  const underscoreName = constituencyName.replace(/[+']/g, '_').replace(/\s+and\s+/g, '_').toLowerCase();
  return `/${quality === 'hq' ? 'HQ-images' : 'LQ-images'}/${gssCode}_${underscoreName}_${quality}.webp`;
};

const getRandomShuffleImages = () => {
  const shuffled = [...allLQImageNames].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, 3);
};

export {
  formatConstituencyName,
  formatFeatureValue,
  getRandomFeatures,
  processSearchResults,
  convertBackendNameToImageName,
  getImagePath,
  getRandomShuffleImages
}; 