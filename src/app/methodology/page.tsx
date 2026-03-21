import type { Metadata } from 'next';
import {
  FEATURE_DEFINITIONS,
  FEATURE_MODAL_ORDER,
  type FeatureKey,
  getFeatureAnchorId,
} from '@/lib/features';

export const metadata: Metadata = {
  title: 'Methodology | HomeDive',
  description:
    'Learn how HomeDive feature values and comparison bands are calculated.',
};

const introParagraphs = [
  "Every score on HomeDive is built from real data. We pulled together the best open-source datasets we could find across the UK, covering everything from NHS records and police crime data to transport networks, air quality readings, and school attainment figures. Where a single dataset wasn't enough, we combined multiple sources and used principal component analysis to produce a single honest number.",
  "Nothing here is based on reputation, hearsay, or postcode stereotypes. If a neighbourhood scores well for clean air, it's because the PM2.5, NO2, and ozone readings say so. If transport links score poorly, it's because the weighted density of active stops says so.",
  'We built this because we think people deserve better than gut feel when making one of the biggest decisions of their lives.',
];

const FEATURE_EXPLANATIONS: Record<FeatureKey, string> = {
  distance_from_airport_km:
    'This is computed from constituency centroids and UK medium/large airports only, using geodesic distance in kilometres. For each constituency, HomeDive calculates the nearest qualifying airport and keeps that minimum distance. Lower values indicate closer airport access by straight-line distance.',
  naptan:
    'Transport links are built from active NaPTAN access points in Great Britain and checked-in official Translink bus-stop and station datasets for Northern Ireland, all spatially joined to constituency boundaries. Stop types are weighted so rail, metro, light rail, cable car, and station or interchange access count more than standard bus stops. Airport and ferry nodes are set to zero to keep the metric comparable across the whole UK. The weighted total is then divided by constituency area in km2.',
  distance_from_hospital_km:
    'This metric uses constituency centroids and NHS organisation data filtered to hospitals with valid coordinates. HomeDive calculates geodesic distance to every hospital and stores the nearest value in kilometres. Lower values indicate closer hospital access by straight-line distance.',
  access_to_green_space:
    'Accessible green spaces are fetched from OpenStreetMap through a cached whole-GB Overpass query, using mapped parks, recreation grounds, and public gardens that are not marked as private. HomeDive builds constituency-ready polygons from those geometries, measures the straight-line distance from active residential postcode centroids to the nearest mapped green-space polygon, and stores the constituency median distance in metres. Lower values mean residents are, on average, closer to green space.',
  violence_and_sexual_offences_p1k_py:
    'This combines police-recorded sexual offences and violence categories into a constituency-level rate per 1,000 residents. England and Wales are built from geocoded incidents spatially joined to constituencies; Scotland and Northern Ireland are apportioned from local authority/policing district totals into constituencies using population or postcode-share splits. Lower values indicate fewer recorded offences per 1,000 residents.',
  broadband:
    'Broadband quality is a composite index built from seven fixed-line coverage and under-service indicators at constituency level. HomeDive standardises those inputs, extracts the first principal component (PCA), then rescales to 0-100. Higher values reflect stronger overall broadband availability and fewer premises below key speed thresholds.',
  air_quality:
    'Air quality combines PM2.5, NO2, and O3 gridded measurements. Each pollutant is spatially joined to constituencies and averaged, then HomeDive applies standardisation plus single-component PCA and rescales to 0-100. The score is inverted so higher values represent cleaner air conditions.',
  school_outcomes:
    'School performance is derived from KS2, KS4, and KS5 attainment measures for 2023-24 at constituency level. HomeDive merges those indicators where all required values are present, standardises them, and builds a single PCA-based index rescaled to 0-100. Higher values indicate stronger combined outcomes across those stages.',
  schools_per_10k:
    'School density is calculated from the schools register after mapping each school postcode to a constituency code. HomeDive counts schools per constituency and normalises by constituency population to produce schools per 10,000 residents. Higher values indicate denser school provision relative to population.',
  safety_level:
    'Safety level starts with police-recorded crime totals converted into constituency rates per 1,000 residents. England and Wales use spatially joined geocoded incidents, while Scotland and Northern Ireland are apportioned from area-level totals into constituencies using population or postcode-share intersections. HomeDive then rescales those rates so higher values indicate safer constituencies relative to the rest of the UK.',
  'med_house_price_24£':
    'House prices are built from the latest month in the UK House Price Index extract, then mapped from local authority level into constituencies. England, Wales, and Scotland use Output Area population-weighted LAD-to-constituency apportionment, while Northern Ireland uses postcode-share apportionment. The published value is the resulting constituency-level weighted average price, rounded to pounds.',
  comm_art_gall_p100k:
    'Art gallery density is sourced from OpenStreetMap via Overpass, including records tagged as tourism galleries, arts centres, and gallery shops. Features are spatially joined to constituencies, counted, and scaled per 100,000 residents using constituency populations. Query results are cached during data builds to keep the pipeline stable and repeatable.',
  cinemas_p100k:
    'Cinema density uses OpenStreetMap records tagged as cinemas, fetched through Overpass. HomeDive maps points to constituency polygons, counts venues, and normalises by population per 100,000 residents. Higher values indicate more cinema venues relative to constituency population.',
  lgbt_venues_p100k:
    'LGBT+ venue density comes from the Cultural Infrastructure Map dataset rather than OpenStreetMap. Venue wards are mapped to constituencies via ward-to-constituency lookup, then counts are normalised per 100,000 residents. Higher values indicate more recorded LGBT+ venues relative to population.',
  museums_p100k:
    'Museum density is built from the Mapping Museums dataset by matching venue postcodes to constituency codes through ONS postcode geography. Matched venues are counted within each constituency and scaled per 100,000 residents. Higher values indicate greater museum density relative to local population.',
  music_venues_p100k:
    'Live music venue density is sourced from the Cultural Infrastructure Map music venues dataset. Venues are mapped from ward codes to constituency codes, counted, and then normalised per 100,000 residents. Higher values indicate more recorded live music venues relative to population.',
  gp_per_10k:
    'GP access is estimated from OpenStreetMap records tagged as doctors’ surgeries, fetched via Overpass. Records are spatially assigned to constituencies, counted, and scaled per 10,000 residents using constituency population totals. Higher values indicate more mapped GP surgery locations per resident base.',
  dental_prac_per_10k:
    'Dentist access is estimated from OpenStreetMap records tagged as dental practices, queried through Overpass. Locations are mapped to constituencies, counted, and normalised per 10,000 residents. Higher values indicate denser mapped dental practice availability relative to population.',
  library_per_10k:
    'Library density uses OpenStreetMap records tagged as libraries. HomeDive spatially joins these to constituencies, counts them, and scales the total per 10,000 residents. Higher values indicate greater mapped library provision relative to local population.',
  pharmacy_per_10k:
    'Pharmacy density is derived from OpenStreetMap records tagged as pharmacies, fetched via Overpass. After constituency assignment by spatial join, counts are normalised per 10,000 residents. Higher values indicate more mapped pharmacies relative to constituency population.',
  post_office_per_10k:
    'Post office density uses OpenStreetMap records tagged as post offices. HomeDive maps these records to constituencies and expresses counts per 10,000 residents. Higher values indicate greater post office density relative to population.',
  rel_wor_per_10k:
    'Places of worship density uses OpenStreetMap records tagged as places of worship. Constituency counts are generated through spatial joins and then normalised per 10,000 residents. Higher values indicate more mapped places of worship relative to local population.',
  restaurant_per_10k:
    'Restaurant density is estimated from OpenStreetMap records tagged as restaurants. HomeDive counts those records by constituency and scales the result per 10,000 residents. Higher values indicate more mapped restaurants relative to the resident population.',
  bars_per_10k:
    'Bar density uses OpenStreetMap records tagged as bars, queried through Overpass. Features are spatially assigned to constituencies and converted into counts per 10,000 residents. Higher values indicate more mapped bars relative to local population.',
  clubs_per_10k:
    'Club density is based on OpenStreetMap records tagged as nightclubs. After spatial assignment to constituency polygons, counts are normalised per 10,000 residents. Higher values indicate more mapped nightclub venues relative to population.',
  sports_facility_per_10k:
    'Sports facility density combines OpenStreetMap records tagged as sports centres, stadiums, and sports halls. HomeDive counts these records within constituency boundaries and scales them per 10,000 residents. Higher values indicate greater mapped sports infrastructure density relative to population.',
};

export default function MethodologyPage() {
  return (
    <div className="page-wrapper is-fade-in">
      <section className="section is-hero">
        <div className="container methodology-container">
          <div className="methodology-flex">
            <div className="flex-v-16 methodology-intro">
              <div className="flex-v-16">
                <div className="methodology-header-wrapper">
                  <div className="methodology-header-inside" aria-hidden="true">
                    <div className="flex-h-4">
                      <div className="flex-v-4">
                        <div className="method-img-block method-img-block-79">
                          79
                        </div>
                        <div className="method-img-block method-img-block-93">
                          93
                        </div>
                        <div className="method-img-block method-img-block-36">
                          36
                        </div>
                      </div>
                      <div className="flex-v-4">
                        <div className="method-img-block method-img-block-98">
                          98
                        </div>
                        <div className="method-img-block method-img-block-14">
                          14
                        </div>
                        <div className="method-img-block method-img-block-45">
                          45
                        </div>
                      </div>
                    </div>
                    <div className="method-img-wrap">
                      <img
                        src="/HQ-images/E14001081_HQ.webp"
                        alt="Battersea"
                        className="method-img-wrap-image"
                      />
                    </div>
                  </div>
                </div>
                <div className="flex-v-8">
                  <div className="display-large neutral-950 methodology-page-title">
                    Measuring Place
                  </div>
                  <div className="body-large neutral-600 methodology-page-subheading">
                    Where our numbers come from
                  </div>
                </div>
              </div>
              {introParagraphs.map((paragraph) => (
                <p
                  key={paragraph}
                  className="body-small neutral-800 methodology-body-copy"
                >
                  {paragraph}
                </p>
              ))}
            </div>
            <div className="methodology-divider" aria-hidden="true" />

            <div className="flex-v-16 methodology-feature-section methodology-feature-section--left">
              <div className="flex-v-10 lhs methodology-section-heading-row">
                <div className="method-icon-wrap" aria-hidden="true">
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M3.75 5.75V15.25C3.75 16.3546 4.64543 17.25 5.75 17.25H19.25"
                      stroke="#5D5D5D"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M18 19V15.5L20.25 17.25L18 19Z"
                      stroke="#5D5D5D"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M8.25 7.25H16.75"
                      stroke="#5D5D5D"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <path
                      d="M8.25 12.25H13.25"
                      stroke="#5D5D5D"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </div>
                <div className="display-x-small neutral-950 methodology-section-heading">
                  Feature Explanations
                </div>
              </div>
              <div className="methodology-feature-list">
                {FEATURE_MODAL_ORDER.map((featureKey) => {
                  const definition = FEATURE_DEFINITIONS[featureKey];
                  const anchorId = getFeatureAnchorId(featureKey);

                  return (
                    <article
                      key={featureKey}
                      id={anchorId}
                      className="methodology-feature-row"
                    >
                      <div className="flex-v-10 lhs methodology-feature-content">
                        <div className="flex-h-16 lhs methodology-feature-heading-row">
                          <h2 className="heading-small neutral-950 methodology-feature-title">
                            {definition.label}
                          </h2>
                          <div className="label-x-small methodology-feature-type">
                            {definition.metricLabel}
                          </div>
                        </div>
                        <p className="body-small neutral-600 methodology-feature-description">
                          {FEATURE_EXPLANATIONS[featureKey]}
                        </p>
                      </div>
                    </article>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
