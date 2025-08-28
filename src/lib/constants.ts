// Feature labels mapping for user-friendly display - matches backend FEATURE_COLUMNS exactly
export const FEATURE_LABELS = {
  distance_from_airport_km: "Airport Distance",
  ptal_23: "Public Transport",
  distance_from_hospital_km: "Hospital Distance",
  constituency_good_access_nat: "Nature Access",
  avg_sexual_offences_pm: "Female Safety",
  "broadband%": "Broadband Speed",
  "air_quality%": "Air Quality",
  "school_outcomes%": "School Outcomes",
  schools_per_10k: "School Density",
  crimes_p1k_py: "Crime Rate",
  "med_house_price_24£": "House Price",
  comm_art_gall_p100k: "Art Galleries",
  cinemas_p100k: "Cinemas",
  lgbt_venues_p100k: "LGBT Venues",
  museums_pub_gall_p100k: "Public Museums",
  music_venues_p100k: "Music Venues",
  gp_per_10k: "GP Surgeries",
  dental_prac_per_10k: "Dental Practices",
  library_per_10k: "Libraries",
  pharmacy_per_10k: "Pharmacies",
  post_office_per_10k: "Post Offices",
  rel_wor_per_10k: "Places of Worship",
  restaurant_per_10k: "Restaurants",
  bars_per_100k: "Bars",
  clubs_per_100k: "Clubs",
  sports_facility_per_100k: "Sports Facilities",
};

// All 75 London neighborhoods - now using GSS codes directly
export const allImages = [
  "E14001073", // barking
  "E14001081", // battersea
  "E14001083", // beckenham+penge
  "E14001085", // bermondsey+old_southwark
  "E14001086", // bethnal_green+stepney
  "E14001089", // bexleyheath+crayford
  "E14001122", // brent_east
  "E14001123", // brent_west
  "E14001124", // brentford+isleworth
  "E14001137", // bromley+biggin_hill
  "E14001153", // carshalton+wallington
  "E14001160", // chelsea+fulham
  "E14001167", // chingford+woodford_green
  "E14001169", // chipping_barnet
  "E14001172", // cities_of_london_and_westminster
  "E14001175", // clapham+brixton_hill
  "E14001186", // croydon_east
  "E14001187", // croydon_south
  "E14001188", // croydon_west
  "E14001189", // dagenham+rainham
  "E14001205", // dulwich+west_norwood
  "E14001207", // ealing_central+acton
  "E14001208", // ealing_north
  "E14001209", // ealing_southall
  "E14001213", // east_ham
  "E14001221", // edmonton+winchmore_hill
  "E14001223", // eltham+chislehurst
  "E14001225", // enfield_north
  "E14001229", // erith+thamesmead
  "E14001236", // feltham+heston
  "E14001238", // finchley+golders_green
  "E14001257", // greenwich+woolwich
  "E14001259", // hackney_north+stoke_newington
  "E14001260", // hackney_south+shoreditch
  "E14001264", // hammersmith+chiswick
  "E14001265", // hampstead+highgate
  "E14001270", // harrow_east
  "E14001271", // harrow_west
  "E14001276", // hayes+harlington
  "E14001279", // hendon
  "E14001290", // holborn+st_pancras
  "E14001292", // hornchurch+upminster
  "E14001293", // hornsey+friern_barnet
  "E14001300", // ilford_north
  "E14001301", // ilford_south
  "E14001305", // islington_north
  "E14001306", // islington_south+finsbury
  "E14001310", // kensington+bayswater
  "E14001312", // kingston+surbiton
  "E14001331", // lewisham_east
  "E14001332", // lewisham_north
  "E14001333", // lewisham+west+east_dulwich
  "E14001334", // leyton+wanstead
  "E14001371", // mitcham+morden
  "E14001414", // old_bexley+sidcup
  "E14001417", // orpington
  "E14001421", // peckham
  "E14001430", // poplar+limehouse
  "E14001434", // putney
  "E14001435", // queens_park+maida_vale
  "E14001445", // richmond_park
  "E14001448", // romford
  "E14001454", // ruislip+northwood+pinner
  "E14001503", // southgate+wood_green
  "E14001525", // stratford+bow
  "E14001527", // streatham+croydon_north
  "E14001534", // sutton+cheam
  "E14001550", // tooting
  "E14001553", // tottenham
  "E14001556", // twickenham
  "E14001558", // uxbridge+south_ruislip
  "E14001559", // vauxhall+camberwell_green
  "E14001563", // walthamstow
  "E14001576", // west_ham+beckton
  "E14001586", // wimbledon
];

// Figma-exact widths for each nav pill
export const pillWidths = {
  Search: 103,
  Saved: 97,
  History: 106,
  Compare: 120,
  Reports: 110,
};

// Placeholder examples for search input
export const placeholderExamples = [
  "I'm looking for a detached house somewhere leafy and quiet. I'd like the crime levels to be super low and to be within 1 hour of a major airport. Our budget is about £400k, but could stretch to £450k for the perfect area.",
  "I need somewhere with excellent schools and good transport links to central London. Air quality is really important to us, and we'd prefer an area that feels safe for evening walks.",
  "I travel frequently for work so need to be within reasonable distance of an airport. Also looking for good broadband speeds and green space for weekend runs. Crime levels should be low.",
];

// Loading text for search animation
export const loadingTexts = [
  "Calibrating recommendations...",
  "Mapping destinations...",
  "Ranking locations...",
];

// Random LQ images for card shuffle - now using GSS codes directly
export const allLQImageNames = [
  "E14001073", // barking
  "E14001081", // battersea
  "E14001083", // beckenham+penge
  "E14001085", // bermondsey+old_southwark
  "E14001086", // bethnal_green+stepney
  "E14001089", // bexleyheath+crayford
  "E14001122", // brent_east
  "E14001123", // brent_west
  "E14001124", // brentford+isleworth
  "E14001137", // bromley+biggin_hill
  "E14001153", // carshalton+wallington
  "E14001160", // chelsea+fulham
  "E14001167", // chingford+woodford_green
  "E14001169", // chipping_barnet
  "E14001172", // cities_of_london_and_westminster
  "E14001175", // clapham+brixton_hill
  "E14001186", // croydon_east
  "E14001187", // croydon_south
  "E14001188", // croydon_west
  "E14001189", // dagenham+rainham
  "E14001205", // dulwich+west_norwood
  "E14001207", // ealing_central+acton
  "E14001208", // ealing_north
  "E14001209", // ealing_southall
  "E14001213", // east_ham
  "E14001221", // edmonton+winchmore_hill
  "E14001223", // eltham+chislehurst
  "E14001225", // enfield_north
  "E14001229", // erith+thamesmead
  "E14001236", // feltham+heston
  "E14001238", // finchley+golders_green
  "E14001257", // greenwich+woolwich
  "E14001259", // hackney_north+stoke_newington
  "E14001260", // hackney_south+shoreditch
  "E14001264", // hammersmith+chiswick
  "E14001265", // hampstead+highgate
  "E14001270", // harrow_east
  "E14001271", // harrow_west
  "E14001276", // hayes+harlington
  "E14001279", // hendon
  "E14001290", // holborn+st_pancras
  "E14001292", // hornchurch+upminster
  "E14001293", // hornsey+friern_barnet
  "E14001300", // ilford_north
  "E14001301", // ilford_south
  "E14001305", // islington_north
  "E14001306", // islington_south+finsbury
  "E14001310", // kensington+bayswater
  "E14001312", // kingston+surbiton
  "E14001331", // lewisham_east
  "E14001332", // lewisham_north
  "E14001333", // lewisham+west+east_dulwich
  "E14001334", // leyton+wanstead
  "E14001371", // mitcham+morden
  "E14001414", // old_bexley+sidcup
  "E14001417", // orpington
  "E14001421", // peckham
  "E14001430", // poplar+limehouse
  "E14001434", // putney
  "E14001435", // queens_park+maida_vale
  "E14001445", // richmond_park
  "E14001448", // romford
  "E14001454", // ruislip+northwood+pinner
  "E14001503", // southgate+wood_green
  "E14001525", // stratford+bow
  "E14001527", // streatham+croydon_north
  "E14001534", // sutton+cheam
  "E14001550", // tooting
  "E14001553", // tottenham
  "E14001556", // twickenham
  "E14001558", // uxbridge+south_ruislip
  "E14001559", // vauxhall+camberwell_green
  "E14001563", // walthamstow
  "E14001576", // west_ham+beckton
  "E14001586", // wimbledon
];
