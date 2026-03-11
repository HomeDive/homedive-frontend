import constituencyCodeToName from '../../public/utils/constituency_code_to_name.json';

const codeToName = constituencyCodeToName as Record<string, string>;
export const CONSTITUENCY_CODE_TO_NAME: Record<string, string> = codeToName;
export const CONSTITUENCY_NAME_TO_CODE: Record<string, string> =
  Object.fromEntries(
    Object.entries(codeToName).map(([code, name]) => [name, code]),
  );

// Feature labels mapping for user-friendly display - matches backend FEATURE_COLUMNS exactly
export const FEATURE_LABELS = {
  distance_from_airport_km: 'Airport Distance',
  naptan: 'Public Transport',
  distance_from_hospital_km: 'Hospital Distance',
  access_to_green_space: 'Nature Access',
  violence_and_sexual_offences_p1k_py: 'Female Safety',
  'broadband%': 'Broadband Speed',
  'air_quality%': 'Air Quality',
  'school_outcomes%': 'School Outcomes',
  schools_per_10k: 'School Density',
  crimes_p1k_py: 'Crime Rate',
  'med_house_price_24£': 'House Price',
  comm_art_gall_p100k: 'Art Galleries',
  cinemas_p100k: 'Cinemas',
  lgbt_venues_p100k: 'LGBT Venues',
  museums_p100k: 'Public Museums',
  music_venues_p100k: 'Music Venues',
  gp_per_10k: 'GP Surgeries',
  dental_prac_per_10k: 'Dental Practices',
  library_per_10k: 'Libraries',
  pharmacy_per_10k: 'Pharmacies',
  post_office_per_10k: 'Post Offices',
  rel_wor_per_10k: 'Places of Worship',
  restaurant_per_10k: 'Restaurants',
  bars_per_10k: 'Bars',
  clubs_per_10k: 'Clubs',
  sports_facility_per_10k: 'Sports Facilities',
};

// All constituency codes that have images in public folders
export const allImages = Object.keys(CONSTITUENCY_CODE_TO_NAME);

// Figma-exact widths for each nav pill
export const pillWidths = {
  Search: 103,
  Saved: 97,
  History: 106,
  Compare: 120,
};

// Placeholder examples for search input
export const placeholderExamples = [
  "I'm looking for a detached house somewhere leafy and quiet. I'd like the crime levels to be super low and to be within 1 hour of a major airport. Our budget is about £400k, but could stretch to £450k for the perfect area.",
  "I need somewhere with excellent schools and good transport links to central London. Air quality is really important to us, and we'd prefer an area that feels safe for evening walks.",
  'I travel frequently for work so need to be within reasonable distance of an airport. Also looking for good broadband speeds and green space for weekend runs. Crime levels should be low.',
];

// Loading text for search animation
export const loadingTexts = [
  'Calibrating recommendations...',
  'Mapping destinations...',
  'Ranking locations...',
];

// Array of all constituency names for autocomplete
export const ALL_CONSTITUENCY_NAMES = Object.values(
  CONSTITUENCY_CODE_TO_NAME,
).sort();

// Random LQ images for card shuffle - restricted to files that exist in public/LQ-images
export const allLQImageNames = [
  'E14001430',
  'E14001208',
  'E14001259',
  'E14001448',
  'E14001207',
  'E14001279',
  'E14001527',
  'E14001264',
  'E14001238',
  'E14001312',
  'E14001435',
  'E14001445',
  'E14001525',
  'E14001260',
  'E14001265',
  'E14001576',
  'E14001213',
  'E14001122',
  'E14001085',
  'E14001187',
  'E14001086',
  'E14001073',
  'E14001586',
  'E14001290',
  'E14001223',
  'E14001276',
  'E14001236',
  'E14001221',
  'E14001124',
  'E14001186',
  'E14001503',
  'E14001305',
  'E14001153',
  'E14001167',
  'E14001563',
  'E14001189',
  'E14001550',
  'E14001229',
  'E14001081',
  'E14001169',
  'E14001205',
  'E14001553',
  'E14001331',
  'E14001083',
  'E14001421',
  'E14001414',
  'E14001188',
  'E14001137',
  'E14001271',
  'E14001417',
  'E14001434',
  'E14001089',
  'E14001300',
  'E14001209',
  'E14001556',
  'E14001257',
  'E14001310',
  'E14001293',
  'E14001332',
  'E14001333',
  'E14001160',
  'E14001454',
  'E14001371',
  'E14001534',
  'E14001292',
  'E14001306',
  'E14001334',
  'E14001559',
  'E14001558',
  'E14001123',
  'E14001270',
  'E14001175',
  'E14001172',
  'E14001301',
  'E14001225',
];

// API paths
export const SEARCHES_API_PATH = '/searches';

// Search history item type
export type SearchHistoryItem = {
  searchId?: string;
  userQuery?: string;
  createdAt: string;
};
