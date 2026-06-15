import type { Metadata } from 'next';
import MethodologyFeatureList from '@/components/methodology/MethodologyFeatureList';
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

type FeatureSource = {
  label: string;
  href: string;
};

type FeatureMethodologyDetail = {
  methodology: string;
  sources: FeatureSource[];
};

const source = (label: string, href: string): FeatureSource => ({
  label,
  href,
});

const SOURCE_LINKS = {
  houseCommons: source(
    'House of Commons Library house price data',
    'https://commonslibrary.parliament.uk/constituency-data-house-prices/',
  ),
  onsRentAndHousePrices: source(
    'ONS private rent and house prices bulletin',
    'https://www.ons.gov.uk/economy/inflationandpriceindices/bulletins/privaterentandhousepricesuk/july2025',
  ),
  londonTubePrices: source(
    'London house prices Tube map',
    'https://tubeprices.thelondonspy.co.uk/',
  ),
  landRegistryPricePaid: source(
    'HM Land Registry price paid data',
    'https://www.gov.uk/government/statistical-data-sets/price-paid-data-downloads#yearly-file',
  ),
  ukHousePriceIndex: source(
    'UK House Price Index downloads',
    'https://www.gov.uk/government/statistical-data-sets/uk-house-price-index-data-downloads-october-2025',
  ),
  policeScotland: source(
    'Police Scotland crime data',
    'https://www.scotland.police.uk/about-us/how-we-do-it/crime-data/',
  ),
  scotlandGeography: source(
    'National Records of Scotland geography products',
    'https://www.nrscotland.gov.uk/publications/2022-census-geography-products/',
  ),
  policeNi: source(
    'OpenDataNI police-recorded crime',
    'https://admin.opendatani.gov.uk/dataset/police-recorded-crime-in-northern-ireland',
  ),
  schoolsDownloads: source(
    'Get Information About Schools downloads',
    'https://www.get-information-schools.service.gov.uk/Downloads',
  ),
  overpass: source('Overpass Turbo', 'https://overpass-turbo.eu/'),
  osmMapFeatures: source(
    'OpenStreetMap map features wiki',
    'https://wiki.openstreetmap.org/wiki/Map_features',
  ),
  osmTagInfo: source(
    'OpenStreetMap taginfo keys',
    'https://taginfo.openstreetmap.org/keys',
  ),
  englandOutcomesOne: source(
    'England school outcomes dataset one',
    'https://explore-education-statistics.service.gov.uk/data-catalogue/data-set/c8f753ef-b76f-41a3-8949-13382e131054',
  ),
  englandOutcomesTwo: source(
    'England school outcomes dataset two',
    'https://explore-education-statistics.service.gov.uk/data-catalogue/data-set/d7ce19cb-916b-45d6-9dc1-3e581e16fa1a',
  ),
  scotlandBreadthDepth: source(
    'Scotland breadth and depth data',
    'https://statistics.gov.scot/data/breadth-and-depth',
  ),
  scotlandLeaverCount: source(
    'Scotland leaver count data',
    'https://statistics.gov.scot/data/leaver-count',
  ),
  walesSchoolOutcomes: source(
    'My Local School Wales',
    'https://mylocalschool.gov.wales/',
  ),
  niExamPerformance: source(
    'Northern Ireland examination performance data',
    'https://admin.opendatani.gov.uk/dataset/examination-performance-at-post-primary-schools-in-northern-ireland-2023-24',
  ),
  niLocateSchool: source(
    'Northern Ireland locate a school data',
    'https://admin.opendatani.gov.uk/dataset/locate-a-school',
  ),
  naptan: source(
    'NaPTAN dataset',
    'https://www.data.gov.uk/dataset/ff93ffc1-6656-47d8-9155-85ea0b8f2251/naptan',
  ),
  tflApi: source('TfL API', 'https://api.tfl.gov.uk/'),
  openFlights: source(
    'OpenFlights airports data',
    'https://raw.githubusercontent.com/jpatokal/openflights/master/data/airports.dat',
  ),
  ourAirports: source('OurAirports data', 'https://ourairports.com/data'),
  onsGreenSpace: source(
    'ONS access to public greenspace dataset',
    'https://www.ons.gov.uk/economy/environmentalaccounts/datasets/accesstopublicgreenspaceingreatbritain',
  ),
  londonGreenSpace: source(
    'London Datastore public open space and nature',
    'https://data.london.gov.uk/dataset/access-public-open-space-and-nature-ward',
  ),
  broadbandCommons: source(
    'House of Commons Library broadband data',
    'https://commonslibrary.parliament.uk/constituency-data-broadband-coverage-and-speeds/',
  ),
  ofcom2024: source(
    'Ofcom Connected Nations 2024 downloads',
    'https://www.ofcom.org.uk/phones-and-broadband/coverage-and-speeds/connected-nations-2024/data-downloads-2024',
  ),
  cityAmBroadband: source(
    'City A.M. broadband ranking article',
    'https://www.cityam.com/ranked-the-best-and-worst-london-boroughs-for-broadband/',
  ),
  londonConnectivity: source(
    'London connectivity map',
    'https://apps.london.gov.uk/connectivity/#/51.5005021528,-0.109319755005,14/data/17,16,15,12,11,10,9,8,7,120,0/17,16,15,12,9,8,1/none/none/',
  ),
  ofcom2025: source(
    'Ofcom Connected Nations spring 2025 update',
    'https://www.ofcom.org.uk/phones-and-broadband/coverage-and-speeds/connected-nations-update-spring-2025',
  ),
  defraPcm: source(
    'DEFRA PCM air quality data',
    'https://uk-air.defra.gov.uk/data/pcm-data',
  ),
  londonCulturalMap: source(
    'London cultural infrastructure map',
    'https://data.london.gov.uk/dataset/cultural-infrastructure-map-2023/',
  ),
  ukCinemas: source('UK Cinemas directory', 'https://ukcinemas.org.uk/'),
  industryLists: source(
    'Industry Lists cinemas database',
    'https://industrylists.co.uk/products/cinemas',
  ),
  musewebData: source('MUSEWEB data', 'https://museweb.dcs.bbk.ac.uk/data'),
  lgbtCharter: source(
    'Mayor of London LGBTQ+ venues charter',
    'https://www.london.gov.uk/programmes-strategies/arts-and-culture/lgbtq-nightlife-venues?utm_source=chatgpt.com&ac-41466=41465',
  ),
  musewebAbout: source(
    'MUSEWEB about page',
    'https://museweb.dcs.bbk.ac.uk/aboutapp',
  ),
  onsMuseums: source(
    'ONS museums across local authority districts',
    'https://www.ons.gov.uk/peoplepopulationandcommunity/wellbeing/datasets/numberofmuseumsacrosslocalauthoritydistrictsladintheunitedkingdom?utm_source=chatgpt.com',
  ),
  onsLondonFood: source(
    'ONS pubs, bars and restaurants in London',
    'https://www.ons.gov.uk/businessindustryandtrade/business/activitysizeandlocation/adhocs/2397pubsbarsandrestaurantsinboroughsoflondon?utm_source=chatgpt.com',
  ),
  onsLocalAmenities: source(
    'ONS access to local amenities bulletin',
    'https://www.ons.gov.uk/peoplepopulationandcommunity/wellbeing/bulletins/accesstolocalamenitiesinenglandandwales/october2024',
  ),
  onsLocalAmenitiesData: source(
    'ONS access to local amenities related data',
    'https://www.ons.gov.uk/peoplepopulationandcommunity/wellbeing/bulletins/accesstolocalamenitiesinenglandandwales/october2024/relateddata?page=1',
  ),
  activePlaces: source(
    'Active Places Power',
    'https://www.activeplacespower.com',
  ),
} as const;

const introParagraphs = [
  "Every score on HomeDive is built from real data. We pulled together the best open-source datasets we could find across the UK, covering everything from NHS records and police crime data to transport networks, air quality readings, and school attainment figures. Where a single dataset wasn't enough, we combined multiple sources and used principal component analysis to produce a single honest number.",
  "Nothing here is based on reputation, hearsay, or postcode stereotypes. If a neighbourhood scores well for clean air, it's because the PM2.5, NO2, and ozone readings say so. If transport links score poorly, it's because the weighted density of active stops says so.",
  'We built this because we think people deserve better than gut feel when making one of the biggest decisions of their lives.',
];

const FEATURE_METHOD_DETAILS: Record<FeatureKey, FeatureMethodologyDetail> = {
  distance_from_airport_km: {
    methodology:
      'This is computed from constituency centroids and a checked-in airport catalogue filtered to medium and large UK airports only. For each constituency, HomeDive calculates the geodesic distance to every qualifying airport and keeps the nearest value in kilometres, so lower values indicate closer airport access by straight-line distance rather than a door-to-door travel-time estimate.',
    sources: [
      SOURCE_LINKS.tflApi,
      SOURCE_LINKS.openFlights,
      SOURCE_LINKS.ourAirports,
    ],
  },
  naptan: {
    methodology:
      'Transport links are built from active NaPTAN access points in Great Britain and checked-in official Translink bus stop and station datasets for Northern Ireland, all spatially joined to constituency boundaries. Stop types are weighted so rail, metro, platform, coach, and interchange access count more than standard bus stops, airport and ferry nodes are kept at zero to preserve UK-wide comparability, and the final weighted total is divided by constituency area in km2.',
    sources: [SOURCE_LINKS.naptan],
  },
  distance_from_hospital_km: {
    methodology:
      'This metric uses constituency centroids and cached OpenStreetMap hospital points built from a single UK-wide Overpass query. HomeDive pulls features tagged as `amenity=hospital` or `healthcare=hospital`, converts mapped nodes, ways, and relations into point locations, deduplicates them, and stores the nearest geodesic distance in kilometres for each constituency, so lower values indicate closer hospital access by straight-line distance rather than hospital size, capacity, or waiting-time performance.',
    sources: [
      SOURCE_LINKS.overpass,
      SOURCE_LINKS.osmMapFeatures,
      SOURCE_LINKS.osmTagInfo,
    ],
  },
  access_to_green_space: {
    methodology:
      'Accessible green spaces are built from cached OpenStreetMap Overpass geometry pulls covering parks, recreation grounds, public gardens, protected green land, forests, meadows, heath, grassland, and scrub. HomeDive rebuilds polygons from ways and relations, filters out polygons smaller than 2 hectares, derives one residential sample point per Output Area and constituency slice from active residential postcodes, weights those sample points by Output Area population where census estimates are available, falls back to residential postcode counts for Northern Ireland, and stores the weighted constituency median distance in metres, so lower values mean residents are, on average, closer to mapped green space.',
    sources: [
      SOURCE_LINKS.onsGreenSpace,
      SOURCE_LINKS.londonGreenSpace,
      SOURCE_LINKS.overpass,
      SOURCE_LINKS.osmMapFeatures,
      SOURCE_LINKS.osmTagInfo,
    ],
  },
  violence_and_sexual_offences_p1k_py: {
    methodology:
      'This combines police-recorded sexual offences and violence categories into a constituency-level rate per 1,000 residents. England and Wales are built from geocoded incidents spatially joined to constituencies, while Scotland and Northern Ireland are apportioned from published area-level totals into constituencies using Output Area population shares or postcode-share splits; where the latest Scottish source is a partial year, HomeDive annualises it to a 12-month equivalent so the published rate remains comparable across the UK.',
    sources: [
      SOURCE_LINKS.policeScotland,
      SOURCE_LINKS.scotlandGeography,
      SOURCE_LINKS.policeNi,
    ],
  },
  broadband: {
    methodology:
      'Broadband quality is a composite index rather than a direct average wifi speed figure. HomeDive takes seven fixed-line coverage and under-service indicators at constituency level, including Gigabit, UFBB, Full Fibre, and SFBB availability plus key under-threshold measures, standardises them, extracts the first principal component, and rescales the result to 0-100 so higher values reflect stronger overall broadband availability and fewer under-served premises.',
    sources: [
      SOURCE_LINKS.broadbandCommons,
      SOURCE_LINKS.ofcom2024,
      SOURCE_LINKS.cityAmBroadband,
      SOURCE_LINKS.londonConnectivity,
      SOURCE_LINKS.ofcom2025,
    ],
  },
  air_quality: {
    methodology:
      'Air quality combines PM2.5, NO2, and O3 gridded measurements from the DEFRA PCM dataset. Each pollutant is spatially joined to constituencies and averaged, then HomeDive standardises the three constituency averages, extracts a single principal component, rescales it to 0-100, and inverts the score so higher values represent cleaner air conditions.',
    sources: [SOURCE_LINKS.defraPcm],
  },
  school_outcomes: {
    methodology:
      'School performance is built from checked-in national school tables for England, Scotland, Wales, and Northern Ireland that have been normalised to a shared schema of school, constituency, cohort size, and raw attainment score. HomeDive converts school results into within-nation percentile scores, aggregates them into cohort-weighted constituency averages, and fills any remaining gaps from the nearest scored constituency in the same nation.',
    sources: [
      SOURCE_LINKS.englandOutcomesOne,
      SOURCE_LINKS.englandOutcomesTwo,
      SOURCE_LINKS.scotlandBreadthDepth,
      SOURCE_LINKS.scotlandLeaverCount,
      SOURCE_LINKS.walesSchoolOutcomes,
      SOURCE_LINKS.niExamPerformance,
      SOURCE_LINKS.niLocateSchool,
    ],
  },
  schools_per_10k: {
    methodology:
      'School density is now built from a cached Great Britain OpenStreetMap Overpass query for features tagged amenity=school rather than the earlier register-based approach. Nodes use their mapped coordinates, ways and relations use returned centre points, and HomeDive then counts those mapped school sites by constituency and normalises by population to produce schools per 10,000 residents.',
    sources: [
      SOURCE_LINKS.schoolsDownloads,
      SOURCE_LINKS.overpass,
      SOURCE_LINKS.osmMapFeatures,
      SOURCE_LINKS.osmTagInfo,
    ],
  },
  safety_level: {
    methodology:
      'Safety level starts with a country-specific weighted crime index converted into constituency rates per 1,000 residents, so violent and sexual offences count more heavily than lower-severity property or nuisance offences. England and Wales use spatially joined geocoded incidents, Scotland and Northern Ireland are apportioned from area-level totals into constituencies using population or postcode-share intersections, partial-year Scottish source data is annualised to a 12-month equivalent, and HomeDive then converts the resulting rates into a UK-wide safety index and percentile-based HomeDive score so higher values indicate relatively safer constituencies.',
    sources: [
      SOURCE_LINKS.policeScotland,
      SOURCE_LINKS.scotlandGeography,
      SOURCE_LINKS.policeNi,
    ],
  },
  'med_house_price_24£': {
    methodology:
      'House prices are built from the latest available month in the checked-in UK House Price Index extract, then mapped from local-authority level into constituencies. England, Wales, and Scotland use Output Area population-weighted LAD-to-constituency apportionment, Northern Ireland uses postcode-share apportionment, and the published value is the resulting constituency-level weighted average price rounded to pounds. There is no standalone rent feature in the current build.',
    sources: [
      SOURCE_LINKS.houseCommons,
      SOURCE_LINKS.onsRentAndHousePrices,
      SOURCE_LINKS.londonTubePrices,
      SOURCE_LINKS.landRegistryPricePaid,
      SOURCE_LINKS.ukHousePriceIndex,
    ],
  },
  comm_art_gall_p100k: {
    methodology:
      'Art gallery density is sourced from OpenStreetMap via a cached Great Britain Overpass query covering records tagged as tourism galleries, arts centres, and gallery shops. Features are spatially joined to constituencies, counted from their mapped points or returned centres, and scaled per 100,000 residents using constituency populations, so higher values indicate a denser spread of mapped gallery-type venues relative to population.',
    sources: [
      SOURCE_LINKS.overpass,
      SOURCE_LINKS.osmMapFeatures,
      SOURCE_LINKS.osmTagInfo,
      SOURCE_LINKS.londonCulturalMap,
    ],
  },
  cinemas_p100k: {
    methodology:
      'Cinema density uses a cached Great Britain OpenStreetMap Overpass query for features tagged as cinemas. HomeDive maps those venues to constituency polygons, counts them from their points or returned centres, and normalises the result per 100,000 residents, so higher values indicate more cinema venues relative to constituency population rather than screen count or capacity.',
    sources: [
      SOURCE_LINKS.overpass,
      SOURCE_LINKS.osmMapFeatures,
      SOURCE_LINKS.osmTagInfo,
      SOURCE_LINKS.londonCulturalMap,
      SOURCE_LINKS.ukCinemas,
      SOURCE_LINKS.industryLists,
      SOURCE_LINKS.musewebData,
    ],
  },
  lgbt_venues_p100k: {
    methodology:
      'LGBT+ venue density now uses a cached Great Britain OpenStreetMap Overpass query for venues tagged lgbtq=primary or lgbtq=welcome where the amenity is a bar, pub, nightclub, or music venue. HomeDive maps those venues to constituencies, counts them, and normalises the result per 100,000 residents, so higher values indicate more explicitly tagged LGBT+ venues relative to population.',
    sources: [
      SOURCE_LINKS.londonCulturalMap,
      SOURCE_LINKS.lgbtCharter,
      SOURCE_LINKS.overpass,
      SOURCE_LINKS.osmMapFeatures,
      SOURCE_LINKS.osmTagInfo,
    ],
  },
  museums_p100k: {
    methodology:
      'Museum density is now built from a cached Great Britain OpenStreetMap Overpass query for tourism=museum. HomeDive clusters nearby mapped points within 250 metres to reduce double-counting of the same site, then counts those museum sites by constituency and scales the result per 100,000 residents, so higher values indicate greater mapped museum density relative to local population.',
    sources: [
      SOURCE_LINKS.londonCulturalMap,
      SOURCE_LINKS.musewebAbout,
      SOURCE_LINKS.onsMuseums,
      SOURCE_LINKS.overpass,
      SOURCE_LINKS.osmMapFeatures,
      SOURCE_LINKS.osmTagInfo,
    ],
  },
  music_venues_p100k: {
    methodology:
      'Live music venue density is sourced from a cached Great Britain OpenStreetMap Overpass query combining dedicated music venues, places tagged live_music=yes on bars, pubs, nightclubs, or cafes, and theatres tagged as concert halls. HomeDive counts those mapped venues by constituency and normalises the result per 100,000 residents, so higher values indicate more recorded live music venues relative to population.',
    sources: [
      SOURCE_LINKS.londonCulturalMap,
      SOURCE_LINKS.overpass,
      SOURCE_LINKS.osmMapFeatures,
      SOURCE_LINKS.osmTagInfo,
    ],
  },
  gp_per_10k: {
    methodology:
      'GP access is estimated from OpenStreetMap records tagged as doctors’ surgeries, fetched via Overpass and counted from their mapped points or returned centres. Records are spatially assigned to constituencies, counted, and scaled per 10,000 residents using constituency population totals, so higher values indicate more mapped GP surgery locations per resident base.',
    sources: [
      SOURCE_LINKS.onsLocalAmenities,
      SOURCE_LINKS.onsLocalAmenitiesData,
      SOURCE_LINKS.overpass,
    ],
  },
  dental_prac_per_10k: {
    methodology:
      'Dentist access is estimated from OpenStreetMap records tagged as dental practices, queried through Overpass. Locations are mapped to constituencies, counted from their points or returned centres, and normalised per 10,000 residents, so higher values indicate denser mapped dental practice availability relative to population.',
    sources: [
      SOURCE_LINKS.onsLocalAmenities,
      SOURCE_LINKS.onsLocalAmenitiesData,
      SOURCE_LINKS.overpass,
    ],
  },
  library_per_10k: {
    methodology:
      'Library density uses OpenStreetMap records tagged as libraries. HomeDive spatially joins these mapped locations to constituencies, counts them from their points or returned centres, and scales the total per 10,000 residents, so higher values indicate greater mapped library provision relative to local population.',
    sources: [
      SOURCE_LINKS.onsLocalAmenities,
      SOURCE_LINKS.onsLocalAmenitiesData,
      SOURCE_LINKS.overpass,
    ],
  },
  pharmacy_per_10k: {
    methodology:
      'Pharmacy density is derived from OpenStreetMap records tagged as pharmacies, fetched via Overpass. After constituency assignment by spatial join, HomeDive counts those mapped locations and normalises the total per 10,000 residents, so higher values indicate more mapped pharmacies relative to constituency population.',
    sources: [
      SOURCE_LINKS.onsLocalAmenities,
      SOURCE_LINKS.onsLocalAmenitiesData,
      SOURCE_LINKS.overpass,
    ],
  },
  post_office_per_10k: {
    methodology:
      'Post office density uses OpenStreetMap records tagged as post offices. HomeDive maps these records to constituencies, counts them from their points or returned centres, and expresses the total per 10,000 residents, so higher values indicate greater mapped post office density relative to population.',
    sources: [
      SOURCE_LINKS.onsLocalAmenities,
      SOURCE_LINKS.onsLocalAmenitiesData,
      SOURCE_LINKS.overpass,
    ],
  },
  rel_wor_per_10k: {
    methodology:
      'Places of worship density uses OpenStreetMap records tagged as places of worship. Constituency counts are generated through spatial joins and then normalised per 10,000 residents, so higher values indicate more mapped places of worship relative to local population rather than differences in congregation size or use.',
    sources: [
      SOURCE_LINKS.onsLocalAmenities,
      SOURCE_LINKS.onsLocalAmenitiesData,
      SOURCE_LINKS.overpass,
    ],
  },
  restaurant_per_10k: {
    methodology:
      'Restaurant density is estimated from OpenStreetMap records tagged as restaurants using a cached Great Britain Overpass query. HomeDive counts those records by constituency and scales the result per 10,000 residents, so higher values indicate more mapped restaurants relative to the resident population. Pubs are not a standalone feature in the current build.',
    sources: [SOURCE_LINKS.onsLondonFood, SOURCE_LINKS.overpass],
  },
  bars_per_10k: {
    methodology:
      'Bar density uses OpenStreetMap records tagged as bars, queried through Overpass and counted from their points or returned centres. Features are spatially assigned to constituencies and converted into counts per 10,000 residents, so higher values indicate more mapped bars relative to local population.',
    sources: [SOURCE_LINKS.onsLondonFood, SOURCE_LINKS.overpass],
  },
  clubs_per_10k: {
    methodology:
      'Club density is based on OpenStreetMap records tagged as nightclubs. After spatial assignment to constituency polygons, HomeDive counts those mapped venues and normalises the result per 10,000 residents, so higher values indicate more mapped nightclub venues relative to population.',
    sources: [SOURCE_LINKS.onsLondonFood, SOURCE_LINKS.overpass],
  },
  sports_facility_per_10k: {
    methodology:
      'Sports facility density combines OpenStreetMap records tagged as sports centres, stadiums, and sports halls. HomeDive counts these mapped records within constituency boundaries and scales them per 10,000 residents, so higher values indicate greater mapped sports infrastructure density relative to population. The current feature is broader than a gyms-only measure.',
    sources: [SOURCE_LINKS.activePlaces, SOURCE_LINKS.overpass],
  },
};

const methodologyItems = FEATURE_MODAL_ORDER.map((featureKey) => {
  const definition = FEATURE_DEFINITIONS[featureKey];
  const detail = FEATURE_METHOD_DETAILS[featureKey];

  return {
    featureKey,
    anchorId: getFeatureAnchorId(featureKey),
    label: definition.label,
    metricLabel: definition.metricLabel,
    methodology: detail.methodology,
    sources: detail.sources,
  };
});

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
                        src="/images-src/constituencies/mini/E14001081.webp"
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
              <MethodologyFeatureList items={methodologyItems} />
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
