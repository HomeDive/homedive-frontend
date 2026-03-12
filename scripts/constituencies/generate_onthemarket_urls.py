import csv
import json
import os
import re
import time
import unicodedata
import urllib.error
import urllib.parse
import urllib.request
from difflib import SequenceMatcher
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parents[3]
FRONTEND_ROOT = SCRIPT_DIR.parents[1]
INPUT_PATH = REPO_ROOT / "services" / "data" / "create_constituency_list" / "parl_constituencies_2025.csv"
OUTPUT_PATH = FRONTEND_ROOT / "src" / "data" / "constituencies" / "constituency_onthemarket_urls.json"

COMPLETIONS_URL = "https://www.onthemarket.com/place-names/completions/"
PROPERTY_SEARCH_URL = "https://www.onthemarket.com/for-sale/property"
REQUEST_HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; HomeDiveOnTheMarketGenerator/1.0)",
    "Accept": "application/json",
}
REQUEST_DELAY_SECONDS = float(os.environ.get("ONTHEMARKET_REQUEST_DELAY_SECONDS", "0.02"))
REQUEST_TIMEOUT_SECONDS = 20
REQUEST_RETRIES = 3
MAX_RESULTS_PER_QUERY = 10

STOPWORDS = {"and", "of", "the", "upon"}
DIRECTIONAL_TOKENS = {"north", "south", "east", "west", "mid", "central", "upper", "lower", "inner", "outer"}
DIRECTIONAL_PHRASES = [
    "north east",
    "north west",
    "south east",
    "south west",
    "city of",
    "cities of",
    "north",
    "south",
    "east",
    "west",
    "mid",
    "central",
    "upper",
    "lower",
    "inner",
    "outer",
]
GOOD_TYPES = {"country", "london-region", "local-authority", "town", "locality", "neighbourhood"}
OK_TYPES = {"county", "region"}
BAD_TYPES = {"school", "station", "university"}
LEADING_PLACE_QUALIFIERS = {"birmingham", "liverpool", "manchester", "sheffield", "southampton"}

DIRECT_OVERRIDES = {
    "Aldridge-Brownhills": {"lookup_query": "Aldridge", "expected_slug": "aldridge"},
    "Calder Valley": {"lookup_query": "Hebden Bridge", "expected_slug": "hebden-bridge"},
    "Ealing Southall": {"lookup_query": "Southall"},
    "Hamble Valley": {"lookup_query": "Hamble", "expected_slug": "hamble"},
    "Brighton Pavilion": {"lookup_query": "Brighton", "expected_slug": "brighton"},
    "Weald of Kent": {"lookup_query": "Ashford Kent"},
    "Plymouth Moor View": {"lookup_query": "Plymouth"},
    "Castle Point": {"lookup_query": "Benfleet", "expected_slug": "benfleet"},
    "Na h-Eileanan an Iar": {"lookup_query": "Outer Hebrides", "expected_slug": "outer-hebridies"},
    "Aberafan Maesteg": {"lookup_query": "Port Talbot", "expected_slug": "port-talbot"},
    "Bangor Aberconwy": {"lookup_query": "Bangor Gwynedd"},
    "Dwyfor Meirionnydd": {"lookup_query": "Gwynedd", "expected_slug": "gwynedd"},
    "Lagan Valley": {
        "lookup_query": "Lisburn",
        "slug": "lisburn",
        "display_name": "Lisburn, Northern Ireland",
        "location_type": "manual-page",
    },
    "Waveney Valley": {"lookup_query": "Harleston", "expected_slug": "harleston"},
    "Erewash": {"lookup_query": "Ilkeston", "expected_slug": "ilkeston"},
    "Rushcliffe": {"lookup_query": "West Bridgford", "expected_slug": "west-bridgford"},
    "Rother Valley": {"lookup_query": "Maltby", "expected_slug": "maltby"},
    "Sherwood Forest": {"lookup_query": "Edwinstowe", "expected_slug": "edwinstowe"},
    "Southampton Test": {"lookup_query": "Southampton"},
    "Spen Valley": {"lookup_query": "Cleckheaton", "expected_slug": "cleckheaton"},
    "Gravesham": {"lookup_query": "Gravesend", "expected_slug": "gravesend"},
    "Caerfyrddin": {"lookup_query": "Carmarthen", "expected_slug": "carmarthen"},
    "Ceredigion Preseli": {"lookup_query": "Cardigan"},
    "Ynys M\u00f4n": {"lookup_query": "Anglesey", "expected_slug": "anglesey-gwynedd"},
    "Upper Bann": {
        "lookup_query": "Banbridge",
        "slug": "banbridge",
        "display_name": "Banbridge, Northern Ireland",
        "location_type": "manual-page",
    },
    "Foyle": {
        "lookup_query": "Derry/Londonderry",
        "slug": "derry-londonderry",
        "display_name": "Derry/Londonderry, Northern Ireland",
        "location_type": "manual-page",
    },
    "Mid Ulster": {
        "lookup_query": "Cookstown",
        "slug": "cookstown",
        "display_name": "Cookstown, Northern Ireland",
        "location_type": "manual-page",
    },
    "Aberdeenshire North and Moray East": {"lookup_query": "Aberdeenshire", "expected_slug": "aberdeenshire"},
    "Moray West, Nairn and Strathspey": {"lookup_query": "Moray", "expected_slug": "moray"},
    "West Aberdeenshire and Kincardine": {"lookup_query": "Aberdeenshire", "expected_slug": "aberdeenshire"},
    "Birmingham Edgbaston": {"lookup_query": "Edgbaston", "expected_slug": "edgbaston"},
    "Birmingham Erdington": {"lookup_query": "Erdington", "expected_slug": "erdington"},
    "Birmingham Ladywood": {"lookup_query": "Ladywood", "expected_slug": "ladywood"},
    "Birmingham Northfield": {"lookup_query": "Northfield", "expected_slug": "northfield"},
    "Birmingham Perry Barr": {"lookup_query": "Perry Barr", "expected_slug": "perry-barr"},
    "Birmingham Selly Oak": {"lookup_query": "Selly Oak", "expected_slug": "selly-oak"},
    "Birmingham Yardley": {"lookup_query": "Yardley", "expected_slug": "yardley"},
    "Colne Valley": {"lookup_query": "Slaithwaite", "expected_slug": "slaithwaite"},
    "Liverpool Garston": {"lookup_query": "Garston", "expected_slug": "garston"},
    "Liverpool Riverside": {"lookup_query": "Central Liverpool", "expected_slug": "central-liverpool"},
    "Liverpool Walton": {"lookup_query": "Walton Liverpool", "expected_slug": "walton"},
    "Liverpool Wavertree": {"lookup_query": "Wavertree", "expected_slug": "wavertree"},
    "Liverpool West Derby": {"lookup_query": "West Derby", "expected_slug": "west-derby"},
    "Manchester Rusholme": {"lookup_query": "Rusholme", "expected_slug": "rusholme"},
    "Manchester Withington": {"lookup_query": "Withington", "expected_slug": "withington"},
    "Richmond Park": {"lookup_query": "Richmond London", "expected_slug": "richmond"},
    "Sheffield Heeley": {"lookup_query": "Heeley", "expected_slug": "heeley"},
    "Southampton Itchen": {"lookup_query": "Itchen", "expected_slug": "itchen"},
    "Sussex Weald": {"lookup_query": "Uckfield", "expected_slug": "uckfield"},
    "The Wrekin": {"lookup_query": "Telford", "expected_slug": "telford-and-wrekin"},
    "Makerfield": {"lookup_query": "Ashton in Makerfield", "expected_slug": "ashton-in-makerfield"},
    "Westmorland and Lonsdale": {"lookup_query": "Kendal", "expected_slug": "kendal"},
    "Clwyd East": {"lookup_query": "Mold Flintshire", "expected_slug": "mold"},
    "Clwyd North": {"lookup_query": "Rhyl", "expected_slug": "rhyl"},
    "Lothian East": {"lookup_query": "East Lothian", "expected_slug": "east-lothian"},
    "Belfast East": {
        "lookup_query": "East Belfast",
        "slug": "east-belfast",
        "display_name": "East Belfast, Northern Ireland",
        "location_type": "manual-page",
    },
    "Belfast North": {
        "lookup_query": "North Belfast",
        "slug": "north-belfast",
        "display_name": "North Belfast, Northern Ireland",
        "location_type": "manual-page",
    },
    "Belfast South and Mid Down": {
        "lookup_query": "South Belfast",
        "slug": "south-belfast",
        "display_name": "South Belfast, Northern Ireland",
        "location_type": "manual-page",
    },
    "Belfast West": {
        "lookup_query": "West Belfast",
        "slug": "west-belfast",
        "display_name": "West Belfast, Northern Ireland",
        "location_type": "manual-page",
    },
    "East Antrim": {
        "lookup_query": "East Antrim",
        "slug": "east-antrim",
        "display_name": "East Antrim, Northern Ireland",
        "location_type": "manual-page",
    },
    "Fermanagh and South Tyrone": {
        "lookup_query": "Fermanagh",
        "slug": "fermanagh",
        "display_name": "Fermanagh, Northern Ireland",
        "location_type": "manual-page",
    },
    "Newry and Armagh": {
        "lookup_query": "Newry",
        "slug": "newry",
        "display_name": "Newry, Northern Ireland",
        "location_type": "manual-page",
    },
    "North Antrim": {
        "lookup_query": "Ballymena",
        "slug": "ballymena",
        "display_name": "Ballymena, Northern Ireland",
        "location_type": "manual-page",
    },
    "South Antrim": {
        "lookup_query": "Antrim",
        "slug": "antrim",
        "display_name": "Antrim, Northern Ireland",
        "location_type": "manual-page",
    },
    "Strangford": {
        "lookup_query": "Strangford",
        "slug": "strangford",
        "display_name": "Strangford, Northern Ireland",
        "location_type": "manual-page",
    },
    "West Tyrone": {
        "lookup_query": "Omagh",
        "slug": "omagh",
        "display_name": "Omagh, Northern Ireland",
        "location_type": "manual-page",
    },
}


def ascii_fold(value):
    normalised = unicodedata.normalize("NFKD", value)
    return "".join(char for char in normalised if not unicodedata.combining(char))


def collapse_spaces(value):
    return re.sub(r"\s+", " ", value).strip()


def sanitise_query(value):
    value = ascii_fold(value)
    value = value.replace("&", " and ")
    value = re.sub(r"[’']", "", value)
    value = value.replace("-", " ")
    value = value.replace(",", " ")
    value = re.sub(r"[()]", " ", value)
    value = re.sub(r"[^A-Za-z0-9 ]+", " ", value)
    return collapse_spaces(value)


def normalise_text(value):
    return sanitise_query(value).lower()


def build_tokens(value):
    return [token for token in normalise_text(value).split() if token and token not in STOPWORDS]


def strip_prefixes(value):
    cleaned = collapse_spaces(value)
    lowered = normalise_text(cleaned)
    if lowered.startswith("cities of "):
        return collapse_spaces(cleaned[len("Cities of ") :])
    if lowered.startswith("city of "):
        return collapse_spaces(cleaned[len("City of ") :])
    return cleaned


def strip_directional_edges(value):
    cleaned = collapse_spaces(value)
    changed = True
    while changed and cleaned:
        changed = False
        lowered = cleaned.lower()
        for phrase in DIRECTIONAL_PHRASES:
            if lowered.startswith(phrase + " "):
                cleaned = collapse_spaces(cleaned[len(phrase) :])
                changed = True
                break
        if changed:
            continue
        lowered = cleaned.lower()
        for phrase in DIRECTIONAL_PHRASES:
            if lowered.endswith(" " + phrase):
                cleaned = collapse_spaces(cleaned[: -len(phrase)])
                changed = True
                break
    return cleaned


def weighted_token_coverage(source, target):
    source_tokens = build_tokens(source)
    target_tokens = set(build_tokens(target))
    total = 0.0
    matched = 0.0
    matched_count = 0
    for token in source_tokens:
        weight = 0.5 if token in DIRECTIONAL_TOKENS else 1.0
        total += weight
        if token in target_tokens:
            matched += weight
            matched_count += 1
    return matched_count, matched, total


def build_candidate_queries(row):
    raw_name = collapse_spaces(row["name"])
    alt_name = collapse_spaces(row.get("name_cy", ""))
    queries = []

    def add(query):
        cleaned = sanitise_query(query)
        if cleaned and cleaned not in queries:
            queries.append(cleaned)

    add(raw_name)
    if alt_name and normalise_text(alt_name) != normalise_text(raw_name):
        add(alt_name)
    add(strip_prefixes(raw_name))
    add(strip_directional_edges(strip_prefixes(raw_name)))

    raw_tokens = raw_name.split()
    if len(raw_tokens) > 1 and normalise_text(raw_tokens[0]) in LEADING_PLACE_QUALIFIERS:
        add(" ".join(raw_tokens[1:]))

    if len(raw_tokens) == 2 and normalise_text(raw_tokens[1]) in DIRECTIONAL_TOKENS:
        add(f"{raw_tokens[1]} {raw_tokens[0]}")

    parts = [raw_name]
    if " and " in raw_name:
        parts.extend(part.strip() for part in raw_name.split(" and ") if part.strip())
    if "," in raw_name:
        parts.extend(part.strip() for part in raw_name.split(",") if part.strip())

    for part in parts:
        add(part)
        add(strip_prefixes(part))
        add(strip_directional_edges(strip_prefixes(part)))

    if row["nation"] and row["nation"] != "England":
        for query in list(queries)[:6]:
            add(f"{query} {row['nation']}")

    return queries[:14]


def lookup_typeahead(query, cache):
    query = sanitise_query(query)
    if not query:
        return []
    if query in cache:
        return cache[query]

    params = urllib.parse.urlencode({"query": query})
    url = f"{COMPLETIONS_URL}?{params}"

    for attempt in range(REQUEST_RETRIES):
        try:
            time.sleep(REQUEST_DELAY_SECONDS)
            request = urllib.request.Request(url, headers=REQUEST_HEADERS)
            with urllib.request.urlopen(request, timeout=REQUEST_TIMEOUT_SECONDS) as response:
                payload = json.load(response)
            cache[query] = payload.get("completions", [])
            return cache[query]
        except urllib.error.HTTPError as error:
            if error.code not in {429, 500, 502, 503, 504} or attempt == REQUEST_RETRIES - 1:
                cache[query] = []
                return cache[query]
            time.sleep((attempt + 1) * 0.5)
        except (urllib.error.URLError, TimeoutError, json.JSONDecodeError):
            if attempt == REQUEST_RETRIES - 1:
                cache[query] = []
                return cache[query]
            time.sleep((attempt + 1) * 0.5)

    cache[query] = []
    return cache[query]


def build_onthemarket_url(location_id):
    return f"{PROPERTY_SEARCH_URL}/{urllib.parse.quote(location_id)}/"


def format_display_name(match):
    parts = [match.get("name") or "", match.get("parent") or ""]
    return ", ".join(part for part in parts if part)


def score_match(name, query, match, rank):
    display_name = format_display_name(match)
    normalised_name = normalise_text(name)
    normalised_query = normalise_text(query)
    normalised_display_name = normalise_text(display_name)
    normalised_match_name = normalise_text(match.get("name", ""))

    _, matched_name_weight, total_name_weight = weighted_token_coverage(name, display_name)
    _, matched_query_weight, total_query_weight = weighted_token_coverage(query, display_name)

    name_coverage = matched_name_weight / total_name_weight if total_name_weight else 0.0
    query_coverage = matched_query_weight / total_query_weight if total_query_weight else 0.0

    phrase_bonus = 0.0
    if normalised_name and normalised_name == normalised_display_name:
        phrase_bonus += 8.0
    elif normalised_name and normalised_name in normalised_display_name:
        phrase_bonus += 5.0

    if normalised_name and normalised_name == normalised_match_name:
        phrase_bonus += 5.0
    elif normalised_name and normalised_name in normalised_match_name:
        phrase_bonus += 3.0

    if normalised_query and normalised_query == normalised_display_name:
        phrase_bonus += 4.0
    elif normalised_query and normalised_query in normalised_display_name:
        phrase_bonus += 2.5

    location_type = match.get("location-type")
    if location_type in GOOD_TYPES:
        type_bonus = 1.5
    elif location_type in OK_TYPES:
        type_bonus = 0.75
    else:
        type_bonus = -4.0

    score = (
        name_coverage * 10
        + query_coverage * 5
        + phrase_bonus
        + type_bonus
        + max(0, 1.5 - rank * 0.2)
        + SequenceMatcher(None, normalised_name, normalised_display_name).ratio() * 2
        + SequenceMatcher(None, normalised_name, normalised_match_name).ratio() * 2
    )
    return {
        "score": round(score, 3),
        "name_coverage": round(name_coverage, 3),
        "query_coverage": round(query_coverage, 3),
    }


def classify_confidence(score, name_coverage):
    if name_coverage >= 0.85 or score >= 14:
        return "high"
    if name_coverage >= 0.55 or score >= 10:
        return "medium"
    return "low"


def validate_manual_slug(location_id, slug_cache):
    if location_id in slug_cache:
        return slug_cache[location_id]

    url = build_onthemarket_url(location_id)
    for attempt in range(REQUEST_RETRIES):
        try:
            time.sleep(REQUEST_DELAY_SECONDS)
            request = urllib.request.Request(url, headers={"User-Agent": REQUEST_HEADERS["User-Agent"]})
            with urllib.request.urlopen(request, timeout=REQUEST_TIMEOUT_SECONDS):
                slug_cache[location_id] = True
                return True
        except urllib.error.HTTPError as error:
            if error.code == 404:
                slug_cache[location_id] = False
                return False
            if error.code not in {429, 500, 502, 503, 504} or attempt == REQUEST_RETRIES - 1:
                slug_cache[location_id] = False
                return False
            time.sleep((attempt + 1) * 0.5)
        except urllib.error.URLError:
            if attempt == REQUEST_RETRIES - 1:
                slug_cache[location_id] = False
                return False
            time.sleep((attempt + 1) * 0.5)

    slug_cache[location_id] = False
    return False


def build_result(row, lookup_query, match_method, confidence, location_id, location_type, display_name):
    return {
        "constituency_code": row["gss_code"],
        "constituency_name": row["name"],
        "nation": row["nation"],
        "region": row["region"],
        "lookup_query": lookup_query,
        "match_method": match_method,
        "confidence": confidence,
        "location_id": location_id,
        "onthemarket_location_type": location_type,
        "onthemarket_display_name": display_name,
        "onthemarket_url": build_onthemarket_url(location_id),
    }


def select_override_match(row, override, cache):
    matches = [
        match
        for match in lookup_typeahead(override["lookup_query"], cache)
        if match.get("location-type") not in BAD_TYPES
    ]
    expected_slug = override.get("expected_slug")

    if expected_slug:
        for match in matches:
            if match.get("location-id") == expected_slug:
                return match
        raise SystemExit(
            f"Manual override for {row['name']} expected slug {expected_slug} "
            f"but OnTheMarket returned {[match.get('location-id') for match in matches]}"
        )

    if not matches:
        raise SystemExit(f"Manual override lookup for {row['name']} returned no OnTheMarket matches")

    ranked_matches = []
    for rank, match in enumerate(matches[:MAX_RESULTS_PER_QUERY]):
        meta = score_match(row["name"], override["lookup_query"], match, rank)
        ranked_matches.append((meta["score"], match))

    ranked_matches.sort(key=lambda item: item[0], reverse=True)
    return ranked_matches[0][1]


def build_override_result(row, cache, slug_cache):
    override = DIRECT_OVERRIDES[row["name"]]

    if "slug" in override:
        if not validate_manual_slug(override["slug"], slug_cache):
            raise SystemExit(f"Manual OnTheMarket slug is invalid for {row['name']}: {override['slug']}")
        return build_result(
            row=row,
            lookup_query=override["lookup_query"],
            match_method="manual_override",
            confidence="high",
            location_id=override["slug"],
            location_type=override["location_type"],
            display_name=override["display_name"],
        )

    match = select_override_match(row, override, cache)
    return build_result(
        row=row,
        lookup_query=override["lookup_query"],
        match_method="manual_override",
        confidence="high",
        location_id=match["location-id"],
        location_type=match["location-type"],
        display_name=format_display_name(match),
    )


def resolve_row(row, cache, slug_cache):
    if row["name"] in DIRECT_OVERRIDES:
        return build_override_result(row, cache, slug_cache)

    best_match = None
    best_meta = None

    for query in build_candidate_queries(row):
        matches = [
            match
            for match in lookup_typeahead(query, cache)
            if match.get("location-type") not in BAD_TYPES
        ]
        if not matches:
            continue

        ranked_matches = []
        for rank, match in enumerate(matches[:MAX_RESULTS_PER_QUERY]):
            meta = score_match(row["name"], query, match, rank)
            ranked_matches.append((meta["score"], match, meta, query))

        ranked_matches.sort(key=lambda item: item[0], reverse=True)
        score, match, meta, used_query = ranked_matches[0]

        if best_match is None or score > best_meta["score"]:
            best_match = match
            best_meta = {
                "score": meta["score"],
                "name_coverage": meta["name_coverage"],
                "query_coverage": meta["query_coverage"],
                "lookup_query": used_query,
            }

        if (
            best_meta["name_coverage"] >= 0.85
            or (best_meta["query_coverage"] == 1.0 and best_meta["score"] >= 10)
            or normalise_text(used_query) == normalise_text(format_display_name(match))
        ):
            break

    if best_match is None:
        return None

    confidence = classify_confidence(best_meta["score"], best_meta["name_coverage"])
    match_method = "full_name_lookup" if best_meta["lookup_query"] == sanitise_query(row["name"]) else "fallback_lookup"

    return build_result(
        row=row,
        lookup_query=best_meta["lookup_query"],
        match_method=match_method,
        confidence=confidence,
        location_id=best_match["location-id"],
        location_type=best_match["location-type"],
        display_name=format_display_name(best_match),
    )


def load_constituencies():
    rows = list(csv.DictReader(INPUT_PATH.open()))
    rows.sort(key=lambda row: row["gss_code"])
    return rows


def main():
    rows = load_constituencies()
    cache = {}
    slug_cache = {}
    resolved = {}
    unresolved = []
    confidence_counts = {"high": 0, "medium": 0, "low": 0}

    for index, row in enumerate(rows, start=1):
        result = resolve_row(row, cache, slug_cache)
        if result is None:
            unresolved.append(row["name"])
            continue

        resolved[row["gss_code"]] = result
        confidence_counts[result["confidence"]] += 1

        if index % 50 == 0:
            print(
                f"Processed {index}/{len(rows)} constituencies. "
                f"Resolved: {len(resolved)}. Unresolved: {len(unresolved)}.",
                flush=True,
            )

    if unresolved:
        unresolved_text = ", ".join(unresolved)
        raise SystemExit(f"Could not resolve: {unresolved_text}")

    OUTPUT_PATH.write_text(json.dumps(resolved, indent=2, ensure_ascii=False) + "\n")
    print(f"Wrote {len(resolved)} OnTheMarket mappings to {OUTPUT_PATH}", flush=True)
    print(
        "Confidence breakdown: "
        f"high={confidence_counts['high']}, "
        f"medium={confidence_counts['medium']}, "
        f"low={confidence_counts['low']}",
        flush=True,
    )


if __name__ == "__main__":
    main()
