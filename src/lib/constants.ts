import {
  CONSTITUENCY_CODE_TO_NAME,
  CONSTITUENCY_NAME_TO_CODE,
} from '@/data/constituencies';
import { FEATURE_LABELS } from './features';
import { requireEnv } from './requiredEnv';
export { CONSTITUENCY_CODE_TO_NAME, CONSTITUENCY_NAME_TO_CODE };
export { FEATURE_LABELS };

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
  "I'm looking for a detached house somewhere leafy and quiet. I'd like the safety levels to be really high and to be within 1 hour of a major airport. Our budget is about £400k, but could stretch to £450k for the perfect area.",
  "I need somewhere with excellent schools and good transport links to central London. Air quality is really important to us, and we'd prefer an area that feels safe for evening walks.",
  'I travel frequently for work so need to be within reasonable distance of an airport. Also looking for good broadband speeds and green space for weekend runs. Safety levels should be high.',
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
const maxSearchLengthChars = requireEnv(
  'MAX_SEARCH_LENGTH_CHARS',
  process.env.MAX_SEARCH_LENGTH_CHARS,
);
export const SEARCH_QUERY_MAX_LENGTH = Number.parseInt(
  maxSearchLengthChars,
  10,
);

export const PERSONA_QUERIES = {
  socialButterfly:
    'I want to rent somewhere with great bars, live music and good transport links',
  newNester:
    "We're expecting and need somewhere safe with good schools and green space nearby",
  countryBumpkin:
    'Ready to retire somewhere quieter with clean air, green space and good broadband',
  calmSeeker:
    'I want somewhere with high safety levels, easy pharmacy access and a hospital close by',
  cultureVulture:
    'Looking for somewhere with museums, galleries, restaurants and a buzzing food scene',
} as const;

// Search history item type
export type SearchHistoryItem = {
  searchId?: string;
  userQuery?: string;
  createdAt: string;
};
