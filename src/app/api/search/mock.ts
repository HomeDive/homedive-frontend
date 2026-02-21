const MOCK_EXTRACT_FEATURES_CACHE: Record<string, Record<string, unknown>> = {
  "Green space and good air quality": {
    extracted_scaled_features: {
      constituency_good_access_nat: 0.5,
      "air_quality%": 0.5,
    },
  },
};

const DEFAULT_EXTRACT_FEATURES: Record<string, unknown> = {
  extracted_scaled_features: {
    clubs_per_10k: 0.5,
    "air_quality%": 0.5,
    music_venues_p100k: 0.5,
    cinemas_p100k: 0.5,
  },
};

export function getMockExtractFeatures(userQuery: string): Record<string, unknown> {
  return MOCK_EXTRACT_FEATURES_CACHE[userQuery] ?? DEFAULT_EXTRACT_FEATURES;
}

const MOCK_SEARCH_CACHE: Record<
  string,
  {
    results_summary: string;
    top_10_constituency_codes: string[];
    extracted_features_key_list: string[];
  }
> = {
  "Green space and good air quality": {
    results_summary:
      "Here's a summary of the top constituencies that align with your interest in green spaces and good air quality. The top results generally feature very good access to green spaces and very good air quality, often exceeding the average access to green space of 76.02%. However, public transport accessibility is generally poor across the top constituencies.\n\nCroydon South stands out with 95.5% access to green spaces, 34.98% air quality, and a high number of schools per 10,000 residents (9.05). Ruislip, Northwood and Pinner offers even greater access to green spaces at 97.2% and a high safety rating, while Bexleyheath and Crayford provides more affordable housing at £410,000. Eltham and Chislehurst has the highest access to green space at 99.5% and a very high number of sports facilities per 10,000 residents (34.76).\n\nIf you were a resident of Wimbledon, you could enjoy a visit to the Wimbledon Windmill Museum and Common, or play a game of tennis at one of the many local clubs.",
    top_10_constituency_codes: [
      "E14001187",
      "E14001454",
      "E14001089",
      "E14001169",
      "E14001558",
      "E14001223",
      "E14001414",
      "E14001448",
      "E14001586",
      "E14001186",
    ],
    extracted_features_key_list: ["constituency_good_access_nat", "air_quality%"],
  },
};

function buildMockResults(
  constituencyCodes: string[],
  featureKeys: string[],
  defaults: Record<string, { raw: number | null; bucket: string }>
): { constituencyCode: string; sampleFeatures: { featureKey: string; raw: number | null; bucket: string }[] }[] {
  return constituencyCodes.slice(0, 4).map((constituencyCode) => ({
    constituencyCode,
    sampleFeatures: featureKeys.map((featureKey) => {
      const d = defaults[featureKey as keyof typeof defaults];
      return d ? { featureKey, raw: d.raw, bucket: d.bucket } : { featureKey, raw: 0.5, bucket: "Good" };
    }),
  }));
}

export function getMockSearchResponse(userQuery: string): {
  searchId: string;
  resultsSummary: string;
  results: { constituencyCode: string; sampleFeatures: { featureKey: string; raw: number | null; bucket: string }[] }[];
  extractedFeatures: string[];
} {
  const cached = MOCK_SEARCH_CACHE[userQuery];
  if (cached) {
    const results = buildMockResults(
      cached.top_10_constituency_codes,
      cached.extracted_features_key_list,
      MOCK_METADATA_DEFAULTS
    );
    return {
      searchId: "mock-search-id-12345",
      resultsSummary: cached.results_summary,
      results,
      extractedFeatures: cached.extracted_features_key_list,
    };
  }
  return DEFAULT_SEARCH_RESPONSE;
}

export const DEFAULT_SEARCH_RESPONSE = {
    "searchId": "mock-search-id-12345",
    "resultsSummary": "Here's a summary of the top constituencies that align with your preferences for a lively area with a strong cultural scene and good access to healthcare:\n\nYour results highlight areas with outstanding cultural venues and community services, particularly the top three constituencies which have a high density of community art galleries, cinemas, and LGBT-friendly venues. Holborn and St Pancras stands out with exceptional access to public transport (120.43) and a high number of restaurants (24.5 per 10,000 residents), GP clinics (2.41 per 10,000 residents) and dental practices (2.5 per 10,000 residents). While most constituencies have lower than average air quality, they compensate with a vibrant cultural scene and convenient amenities.\n\nIn Holborn and St Pancras, you could immerse yourself in the thriving arts scene by visiting the numerous community art galleries, or catch a film at one of the local cinemas.",
    "results": [
        {
            "constituencyCode": "E14001290",
            "sampleFeatures": [
                {
                    "featureKey": "clubs_per_10k",
                    "raw": 0.63,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "air_quality%",
                    "raw": 0.93,
                    "bucket": "Poor"
                },
                {
                    "featureKey": "music_venues_p100k",
                    "raw": 30.4,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "cinemas_p100k",
                    "raw": 4.47,
                    "bucket": "Outstanding"
                }
            ]
        },
        {
            "constituencyCode": "E14001260",
            "sampleFeatures": [
                {
                    "featureKey": "clubs_per_10k",
                    "raw": 0.42,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "air_quality%",
                    "raw": 4.72,
                    "bucket": "Poor"
                },
                {
                    "featureKey": "music_venues_p100k",
                    "raw": 46.64,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "cinemas_p100k",
                    "raw": 2.54,
                    "bucket": "Outstanding"
                }
            ]
        },
        {
            "constituencyCode": "E14001310",
            "sampleFeatures": [
                {
                    "featureKey": "clubs_per_10k",
                    "raw": 0.6,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "air_quality%",
                    "raw": 9.52,
                    "bucket": "Poor"
                },
                {
                    "featureKey": "music_venues_p100k",
                    "raw": 3.78,
                    "bucket": "Good"
                },
                {
                    "featureKey": "cinemas_p100k",
                    "raw": 1.51,
                    "bucket": "Outstanding"
                }
            ]
        },
        {
            "constituencyCode": "S14000079",
            "sampleFeatures": [
                {
                    "featureKey": "clubs_per_10k",
                    "raw": 0.56,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "air_quality%",
                    "raw": 66.57,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "music_venues_p100k",
                    "raw": null,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "cinemas_p100k",
                    "raw": 2.81,
                    "bucket": "Outstanding"
                }
            ]
        },
        {
            "constituencyCode": "E14001306",
            "sampleFeatures": [
                {
                    "featureKey": "clubs_per_10k",
                    "raw": 0.82,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "air_quality%",
                    "raw": 2.59,
                    "bucket": "Poor"
                },
                {
                    "featureKey": "music_venues_p100k",
                    "raw": 19.78,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "cinemas_p100k",
                    "raw": 1.65,
                    "bucket": "Outstanding"
                }
            ]
        },
        {
            "constituencyCode": "E14001559",
            "sampleFeatures": [
                {
                    "featureKey": "clubs_per_10k",
                    "raw": 0.57,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "air_quality%",
                    "raw": 6.71,
                    "bucket": "Poor"
                },
                {
                    "featureKey": "music_venues_p100k",
                    "raw": 17.94,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "cinemas_p100k",
                    "raw": 0.0,
                    "bucket": "Good"
                }
            ]
        },
        {
            "constituencyCode": "E14001511",
            "sampleFeatures": [
                {
                    "featureKey": "clubs_per_10k",
                    "raw": 0.0,
                    "bucket": "Great"
                },
                {
                    "featureKey": "air_quality%",
                    "raw": 65.27,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "music_venues_p100k",
                    "raw": null,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "cinemas_p100k",
                    "raw": 3.35,
                    "bucket": "Outstanding"
                }
            ]
        },
        {
            "constituencyCode": "S14000078",
            "sampleFeatures": [
                {
                    "featureKey": "clubs_per_10k",
                    "raw": 0.95,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "air_quality%",
                    "raw": 71.1,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "music_venues_p100k",
                    "raw": null,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "cinemas_p100k",
                    "raw": 1.73,
                    "bucket": "Outstanding"
                }
            ]
        },
        {
            "constituencyCode": "E14001580",
            "sampleFeatures": [
                {
                    "featureKey": "clubs_per_10k",
                    "raw": 0.11,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "air_quality%",
                    "raw": 78.65,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "music_venues_p100k",
                    "raw": null,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "cinemas_p100k",
                    "raw": 2.18,
                    "bucket": "Outstanding"
                }
            ]
        },
        {
            "constituencyCode": "E14001303",
            "sampleFeatures": [
                {
                    "featureKey": "clubs_per_10k",
                    "raw": 0.0,
                    "bucket": "Great"
                },
                {
                    "featureKey": "air_quality%",
                    "raw": 55.36,
                    "bucket": "Great"
                },
                {
                    "featureKey": "music_venues_p100k",
                    "raw": null,
                    "bucket": "Outstanding"
                },
                {
                    "featureKey": "cinemas_p100k",
                    "raw": 1.44,
                    "bucket": "Outstanding"
                }
            ]
        }
    ],
    "extractedFeatures": ["clubs_per_10k", "air_quality%", "music_venues_p100k", "cinemas_p100k"],
};

const MOCK_METADATA_DEFAULTS: Record<string, { raw: number | null; bucket: string }> = {
  distance_from_airport_km: { raw: 42, bucket: "Good" },
  naptan: { raw: 85, bucket: "Great" },
  distance_from_hospital_km: { raw: 8.5, bucket: "Outstanding" },
  access_to_green_space: { raw: 72, bucket: "Great" },
  violence_and_sexual_offences_p1k_py: { raw: 0.8, bucket: "Good" },
  "broadband%": { raw: 78, bucket: "Great" },
  "air_quality%": { raw: 55, bucket: "Good" },
  "school_outcomes%": { raw: 68, bucket: "Good" },
  schools_per_10k: { raw: 2.1, bucket: "Good" },
  crimes_p1k_py: { raw: 45, bucket: "Good" },
  "med_house_price_24£": { raw: 385000, bucket: "Great" },
  comm_art_gall_p100k: { raw: 1.2, bucket: "Good" },
  cinemas_p100k: { raw: 2.5, bucket: "Good" },
  lgbt_venues_p100k: { raw: 3.1, bucket: "Outstanding" },
  museums_p100k: { raw: 0.8, bucket: "Good" },
  music_venues_p100k: { raw: 15, bucket: "Good" },
  gp_per_10k: { raw: 2.2, bucket: "Good" },
  dental_prac_per_10k: { raw: 1.8, bucket: "Good" },
  library_per_10k: { raw: 0.9, bucket: "Good" },
  pharmacy_per_10k: { raw: 2.5, bucket: "Good" },
  post_office_per_10k: { raw: 0.6, bucket: "Good" },
  rel_wor_per_10k: { raw: 1.2, bucket: "Good" },
  restaurant_per_10k: { raw: 18, bucket: "Great" },
  bars_per_10k: { raw: 4.2, bucket: "Good" },
  clubs_per_10k: { raw: 0.5, bucket: "Good" },
  sports_facility_per_10k: { raw: 1.1, bucket: "Good" },
};

const MOCK_METADATA_BY_CODE: Record<string, Record<string, unknown>> = {};
for (const r of DEFAULT_SEARCH_RESPONSE.results) {
  const entry: Record<string, unknown> = { constituency_code: r.constituencyCode, ...MOCK_METADATA_DEFAULTS };
  for (const s of r.sampleFeatures) {
    entry[s.featureKey] = { raw: s.raw, bucket: s.bucket };
  }
  MOCK_METADATA_BY_CODE[r.constituencyCode] = entry;
}
for (const cached of Object.values(MOCK_SEARCH_CACHE)) {
  for (const code of cached.top_10_constituency_codes) {
    if (MOCK_METADATA_BY_CODE[code]) continue;
    const entry: Record<string, unknown> = { constituency_code: code, ...MOCK_METADATA_DEFAULTS };
    for (const key of cached.extracted_features_key_list) {
      const d = MOCK_METADATA_DEFAULTS[key as keyof typeof MOCK_METADATA_DEFAULTS];
      entry[key] = d ? { raw: d.raw, bucket: d.bucket } : { raw: 0.5, bucket: "Good" };
    }
    MOCK_METADATA_BY_CODE[code] = entry;
  }
}

export function getMockMetadata(constituencyCode: string): Record<string, unknown> | null {
  return MOCK_METADATA_BY_CODE[constituencyCode] ?? null;
}
