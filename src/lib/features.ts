export type FeatureCategory =
  | 'Connections'
  | 'Safety & Environment'
  | 'Home & Family'
  | 'Culture & Leisure';

export type FeatureDefinition = {
  label: string;
  category: FeatureCategory;
  metricLabel: string;
  summary: string;
  readingHint: string;
  methodology: string;
};

export const FEATURE_DEFINITIONS = {
  distance_from_airport_km: {
    label: 'Nearest Airport',
    category: 'Connections',
    metricLabel: 'Distance Metric',
    summary: 'Shows how far the constituency is from the nearest airport.',
    readingHint: 'Lower values mean the nearest airport is closer.',
    methodology:
      'Calculated as the nearest-airport distance in kilometres for the constituency.',
  },
  naptan: {
    label: 'Transport Links',
    category: 'Connections',
    metricLabel: 'Weighted Density',
    summary:
      'Shows how much public transport infrastructure is concentrated nearby.',
    readingHint:
      'Higher values mean denser local transport links across the constituency.',
    methodology:
      'Built from active NaPTAN access points in Great Britain and official Translink stop data in Northern Ireland, with heavier weighting for rail, metro, light rail, cable car, and station or interchange access than standard bus stops. Airport and ferry nodes are held at zero to keep the UK-wide metric comparable, then the weighted total is adjusted for constituency area.',
  },
  distance_from_hospital_km: {
    label: 'Nearest Hospital',
    category: 'Connections',
    metricLabel: 'Distance Metric',
    summary: 'Shows how far the constituency is from the nearest hospital.',
    readingHint: 'Lower values mean hospital access is closer.',
    methodology:
      'Built from cached OpenStreetMap hospital points using UK-wide `amenity=hospital` and `healthcare=hospital` tags, then measured as the nearest geodesic distance from the constituency centroid.',
  },
  access_to_green_space: {
    label: 'Green Space Access',
    category: 'Safety & Environment',
    metricLabel: 'Distance-Based Access',
    summary:
      'Shows how easy it is to reach a park, recreation ground, or public garden.',
    readingHint:
      'This raw figure is distance-based, so lower values usually mean green space is closer.',
    methodology:
      'Built from cached OpenStreetMap green-space geometries of at least 2 hectares and Output Area sample points derived from active residential postcodes, then summarised as the population-weighted constituency median distance to the nearest accessible park, recreation ground, or public garden.',
  },
  violence_and_sexual_offences_p1k_py: {
    label: 'Female Safety',
    category: 'Safety & Environment',
    metricLabel: 'Rate Metric',
    summary:
      'Uses reported violent and sexual offences as a proxy for how safe an area may feel for women.',
    readingHint:
      'Lower values mean fewer reported offences per 1,000 people each year.',
    methodology:
      'Calculated from reported violent and sexual offences per 1,000 residents per year.',
  },
  broadband: {
    label: 'Broadband Coverage',
    category: 'Connections',
    metricLabel: 'Coverage Metric',
    summary:
      'Shows how much of the local housing stock has good broadband coverage.',
    readingHint:
      'Higher percentages mean more homes with strong broadband coverage.',
    methodology:
      'Based on the share of properties with good broadband coverage in the constituency.',
  },
  air_quality: {
    label: 'Clean Air',
    category: 'Safety & Environment',
    metricLabel: 'Environmental Score',
    summary:
      'Shows how clean the local air is according to the constituency air quality score.',
    readingHint: 'Higher values mean cleaner air.',
    methodology:
      'Built from the air quality dataset used in the HomeDive data pipeline and aggregated to constituency level.',
  },
  school_outcomes: {
    label: 'School Performance',
    category: 'Home & Family',
    metricLabel: 'Performance Score',
    summary:
      'Shows how local schools perform based on published outcomes data.',
    readingHint: 'Higher values mean stronger school outcomes.',
    methodology:
      'Aggregated from published school outcomes datasets at constituency level.',
  },
  schools_per_10k: {
    label: 'Schools Nearby',
    category: 'Home & Family',
    metricLabel: 'Density Metric',
    summary:
      'Shows how many schools are available relative to the local population.',
    readingHint: 'Higher values mean more schools per 10,000 residents.',
    methodology: 'Calculated as school density per 10,000 residents.',
  },
  safety_level: {
    label: 'Safety Level',
    category: 'Safety & Environment',
    metricLabel: 'Relative Score',
    summary:
      'Shows an overall safety level derived from police-recorded crime rates in the constituency.',
    readingHint: 'Higher values mean a stronger overall safety level.',
    methodology:
      'Built from reported crimes per 1,000 residents per year, then rescaled so higher values indicate safer constituencies.',
  },
  'med_house_price_24£': {
    label: 'House Price',
    category: 'Home & Family',
    metricLabel: 'Price Metric',
    summary: 'Shows the median house price for the constituency.',
    readingHint: 'Lower values mean homes are cheaper on this metric.',
    methodology:
      'Based on 2024 median house price estimates at constituency level.',
  },
  comm_art_gall_p100k: {
    label: 'Art Galleries',
    category: 'Culture & Leisure',
    metricLabel: 'Density Metric',
    summary:
      'Shows how many art galleries are available relative to the local population.',
    readingHint: 'Higher values mean more galleries per 100,000 residents.',
    methodology: 'Calculated as art galleries per 100,000 residents.',
  },
  cinemas_p100k: {
    label: 'Cinemas',
    category: 'Culture & Leisure',
    metricLabel: 'Density Metric',
    summary:
      'Shows how many cinemas are available relative to the local population.',
    readingHint: 'Higher values mean more cinemas per 100,000 residents.',
    methodology: 'Calculated as cinemas per 100,000 residents.',
  },
  lgbt_venues_p100k: {
    label: 'LGBT+ Venues',
    category: 'Culture & Leisure',
    metricLabel: 'Density Metric',
    summary:
      'Shows how many LGBT+ venues are available relative to the local population.',
    readingHint: 'Higher values mean more LGBT+ venues per 100,000 residents.',
    methodology: 'Calculated as LGBT+ venues per 100,000 residents.',
  },
  museums_p100k: {
    label: 'Museums',
    category: 'Culture & Leisure',
    metricLabel: 'Density Metric',
    summary:
      'Shows how many museums and public galleries are available relative to the local population.',
    readingHint: 'Higher values mean more museums per 100,000 residents.',
    methodology:
      'Calculated as museums and public galleries per 100,000 residents.',
  },
  music_venues_p100k: {
    label: 'Live Music',
    category: 'Culture & Leisure',
    metricLabel: 'Density Metric',
    summary:
      'Shows how many live music venues are available relative to the local population.',
    readingHint:
      'Higher values mean more live music venues per 100,000 residents.',
    methodology: 'Calculated as music venues per 100,000 residents.',
  },
  gp_per_10k: {
    label: 'GP Access',
    category: 'Home & Family',
    metricLabel: 'Density Metric',
    summary: 'Shows how much primary care capacity is available locally.',
    readingHint: 'Higher values mean more GP surgeries per 10,000 residents.',
    methodology: 'Calculated as GP surgeries per 10,000 residents.',
  },
  dental_prac_per_10k: {
    label: 'Dentists',
    category: 'Home & Family',
    metricLabel: 'Density Metric',
    summary:
      'Shows how many dental practices are available relative to the local population.',
    readingHint:
      'Higher values mean more dental practices per 10,000 residents.',
    methodology: 'Calculated as dental practices per 10,000 residents.',
  },
  library_per_10k: {
    label: 'Libraries',
    category: 'Home & Family',
    metricLabel: 'Density Metric',
    summary:
      'Shows how many libraries are available relative to the local population.',
    readingHint: 'Higher values mean more libraries per 10,000 residents.',
    methodology: 'Calculated as libraries per 10,000 residents.',
  },
  pharmacy_per_10k: {
    label: 'Pharmacies',
    category: 'Home & Family',
    metricLabel: 'Density Metric',
    summary:
      'Shows how many pharmacies are available relative to the local population.',
    readingHint: 'Higher values mean more pharmacies per 10,000 residents.',
    methodology: 'Calculated as pharmacies per 10,000 residents.',
  },
  post_office_per_10k: {
    label: 'Post Offices',
    category: 'Home & Family',
    metricLabel: 'Density Metric',
    summary:
      'Shows how many post offices are available relative to the local population.',
    readingHint: 'Higher values mean more post offices per 10,000 residents.',
    methodology: 'Calculated as post offices per 10,000 residents.',
  },
  rel_wor_per_10k: {
    label: 'Places of Worship',
    category: 'Home & Family',
    metricLabel: 'Density Metric',
    summary:
      'Shows how many places of worship are available relative to the local population.',
    readingHint:
      'Higher values mean more places of worship per 10,000 residents.',
    methodology: 'Calculated as places of worship per 10,000 residents.',
  },
  restaurant_per_10k: {
    label: 'Restaurants',
    category: 'Culture & Leisure',
    metricLabel: 'Density Metric',
    summary:
      'Shows how many restaurants are available relative to the local population.',
    readingHint: 'Higher values mean more restaurants per 10,000 residents.',
    methodology: 'Calculated as restaurants per 10,000 residents.',
  },
  bars_per_10k: {
    label: 'Bars',
    category: 'Culture & Leisure',
    metricLabel: 'Density Metric',
    summary:
      'Shows how many bars are available relative to the local population.',
    readingHint: 'Higher values mean more bars per 10,000 residents.',
    methodology: 'Calculated as bars per 10,000 residents.',
  },
  clubs_per_10k: {
    label: 'Clubs',
    category: 'Culture & Leisure',
    metricLabel: 'Density Metric',
    summary:
      'Shows how many clubs are available relative to the local population.',
    readingHint: 'Higher values mean more clubs per 10,000 residents.',
    methodology: 'Calculated as clubs per 10,000 residents.',
  },
  sports_facility_per_10k: {
    label: 'Sports Facilities',
    category: 'Culture & Leisure',
    metricLabel: 'Density Metric',
    summary:
      'Shows how many sports facilities are available relative to the local population.',
    readingHint:
      'Higher values mean more sports facilities per 10,000 residents.',
    methodology: 'Calculated as sports facilities per 10,000 residents.',
  },
} as const satisfies Record<string, FeatureDefinition>;

export type FeatureKey = keyof typeof FEATURE_DEFINITIONS;

export type FeatureValueType = 'Distance' | 'Price' | 'HomeDive Score';

export const FEATURE_KEYS = Object.keys(FEATURE_DEFINITIONS) as FeatureKey[];

export const FEATURE_MODAL_PINNED_KEYS: FeatureKey[] = [
  'med_house_price_24£',
  'distance_from_airport_km',
  'distance_from_hospital_km',
];

export const FEATURE_MODAL_ORDERED_REMAINING_KEYS: FeatureKey[] = [
  'safety_level',
  'school_outcomes',
  'naptan',
  'gp_per_10k',
  'broadband',
  'air_quality',
  'access_to_green_space',
  'violence_and_sexual_offences_p1k_py',
  'schools_per_10k',
  'pharmacy_per_10k',
  'dental_prac_per_10k',
  'restaurant_per_10k',
  'music_venues_p100k',
  'cinemas_p100k',
  'bars_per_10k',
  'library_per_10k',
  'museums_p100k',
  'comm_art_gall_p100k',
  'sports_facility_per_10k',
  'lgbt_venues_p100k',
  'rel_wor_per_10k',
  'post_office_per_10k',
  'clubs_per_10k',
];

export const FEATURE_MODAL_ORDER: FeatureKey[] = [
  ...FEATURE_MODAL_PINNED_KEYS,
  ...FEATURE_MODAL_ORDERED_REMAINING_KEYS,
  ...FEATURE_KEYS.filter(
    (featureKey) =>
      !FEATURE_MODAL_PINNED_KEYS.includes(featureKey) &&
      !FEATURE_MODAL_ORDERED_REMAINING_KEYS.includes(featureKey),
  ),
];

export const FEATURE_LABELS = FEATURE_KEYS.reduce(
  (labels, featureKey) => {
    labels[featureKey] = FEATURE_DEFINITIONS[featureKey].label;
    return labels;
  },
  {} as Record<FeatureKey, string>,
);

const DISTANCE_FEATURE_KEYS = new Set<FeatureKey>([
  'distance_from_airport_km',
  'distance_from_hospital_km',
]);

export const getFeatureValueType = (
  featureKey: FeatureKey,
): FeatureValueType => {
  if (DISTANCE_FEATURE_KEYS.has(featureKey)) {
    return 'Distance';
  }

  if (featureKey === 'med_house_price_24£') {
    return 'Price';
  }

  return 'HomeDive Score';
};

export const getFeatureExplainerCopy = (featureKey: FeatureKey): string => {
  const definition = FEATURE_DEFINITIONS[featureKey];
  const valueType = getFeatureValueType(featureKey);

  if (valueType === 'Distance') {
    return `${definition.summary} Displayed as a raw distance in kilometres. ${definition.readingHint}`;
  }

  if (valueType === 'Price') {
    return `${definition.summary} Displayed as a raw price in pounds. ${definition.readingHint}`;
  }

  return `${definition.summary} Displayed as a HomeDive score from 1 to 99. ${definition.readingHint}`;
};

export const FEATURE_CATEGORY_ORDER: FeatureCategory[] = [
  'Connections',
  'Safety & Environment',
  'Home & Family',
  'Culture & Leisure',
];

export const FEATURE_GROUPS = FEATURE_CATEGORY_ORDER.map((category) => ({
  category,
  featureKeys: FEATURE_KEYS.filter(
    (featureKey) => FEATURE_DEFINITIONS[featureKey].category === category,
  ),
}));

export const getFeatureAnchorId = (featureKey: string) =>
  `feature-${featureKey
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')}`;
