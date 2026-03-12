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
OUTPUT_PATH = FRONTEND_ROOT / "src" / "data" / "constituencies" / "constituency_rightmove_urls.json"

TYPEAHEAD_URL = "https://los.rightmove.co.uk/typeahead"
PROPERTY_SEARCH_URL = "https://www.rightmove.co.uk/property-for-sale/find.html"
REQUEST_HEADERS = {
    "User-Agent": "Mozilla/5.0 (compatible; HomeDiveRightmoveGenerator/1.0)",
    "Accept": "application/json",
}
REQUEST_DELAY_SECONDS = float(os.environ.get("RIGHTMOVE_REQUEST_DELAY_SECONDS", "0.05"))
REQUEST_TIMEOUT_SECONDS = 20
REQUEST_RETRIES = 3
MAX_RESULTS_PER_QUERY = 8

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

DIRECT_OVERRIDES = {
    "Suffolk Coastal": {
        "lookup_query": "Leiston",
        "display_name": "Leiston, Suffolk",
        "location_identifier": "REGION^793",
    },
    "Amber Valley": {
        "lookup_query": "Ripley Derbyshire",
        "display_name": "Ripley, Derbyshire",
        "location_identifier": "REGION^1131",
    },
    "Calder Valley": {
        "lookup_query": "Hebden Bridge",
        "display_name": "Hebden Bridge, West Yorkshire",
        "location_identifier": "REGION^619",
    },
    "Ealing Southall": {
        "lookup_query": "Southall",
        "display_name": "Southall, Middlesex",
        "location_identifier": "REGION^1229",
    },
    "Hamble Valley": {
        "lookup_query": "Hamble",
        "display_name": "Hamble, Southampton, Hampshire",
        "location_identifier": "REGION^11737",
    },
    "Brighton Pavilion": {
        "lookup_query": "Brighton",
        "display_name": "Brighton, East Sussex",
        "location_identifier": "REGION^93554",
    },
    "Weald of Kent": {
        "lookup_query": "Ashford Kent",
        "display_name": "Ashford, Kent",
        "location_identifier": "REGION^57",
    },
    "Plymouth Moor View": {
        "lookup_query": "Plymouth",
        "display_name": "Plymouth, Devon",
        "location_identifier": "REGION^1073",
    },
    "Aldridge-Brownhills": {
        "lookup_query": "Aldridge",
        "display_name": "Aldridge, Walsall, West Midlands",
        "location_identifier": "REGION^1824",
    },
    "Cannock Chase": {
        "lookup_query": "Cannock",
        "display_name": "Cannock, Staffordshire",
        "location_identifier": "REGION^277",
    },
    "Castle Point": {
        "lookup_query": "Benfleet",
        "display_name": "Benfleet, Essex",
        "location_identifier": "REGION^139",
    },
    "Na h-Eileanan an Iar": {
        "lookup_query": "Outer Hebrides",
        "display_name": "Outer Hebrides",
        "location_identifier": "REGION^93808",
    },
    "Aberafan Maesteg": {
        "lookup_query": "Port Talbot",
        "display_name": "Port Talbot, South Glamorgan, Neath Port Talbot",
        "location_identifier": "REGION^1082",
    },
    "Bangor Aberconwy": {
        "lookup_query": "Bangor Gwynedd",
        "display_name": "Bangor, Gwynedd",
        "location_identifier": "REGION^98",
    },
    "Dwyfor Meirionnydd": {
        "lookup_query": "Gwynedd",
        "display_name": "Gwynedd",
        "location_identifier": "REGION^61523",
    },
    "Lagan Valley": {
        "lookup_query": "Lisburn",
        "display_name": "Lisburn, County Antrim, Northern Ireland",
        "location_identifier": "REGION^808",
    },
    "Waveney Valley": {
        "lookup_query": "Harleston",
        "display_name": "Harleston, Norfolk",
        "location_identifier": "REGION^595",
    },
    "Erewash": {
        "lookup_query": "Ilkeston",
        "display_name": "Ilkeston, Derbyshire",
        "location_identifier": "REGION^676",
    },
    "Rushcliffe": {
        "lookup_query": "West Bridgford",
        "display_name": "West Bridgford, Nottingham, Nottinghamshire",
        "location_identifier": "REGION^26169",
    },
    "Rother Valley": {
        "lookup_query": "Maltby",
        "display_name": "Maltby, Rotherham, South Yorkshire",
        "location_identifier": "REGION^16629",
    },
    "Sherwood Forest": {
        "lookup_query": "Edwinstowe",
        "display_name": "Edwinstowe, Mansfield, Nottinghamshire",
        "location_identifier": "REGION^9267",
    },
    "Southampton Test": {
        "lookup_query": "Southampton",
        "display_name": "Southampton, Hampshire",
        "location_identifier": "REGION^1231",
    },
    "Spen Valley": {
        "lookup_query": "Cleckheaton",
        "display_name": "Cleckheaton, West Yorkshire",
        "location_identifier": "REGION^335",
    },
    "Gravesham": {
        "lookup_query": "Gravesend",
        "display_name": "Gravesend, Kent",
        "location_identifier": "REGION^570",
    },
    "Caerfyrddin": {
        "lookup_query": "Carmarthen",
        "display_name": "Carmarthen, Carmarthenshire, South Wales",
        "location_identifier": "REGION^285",
    },
    "Ceredigion Preseli": {
        "lookup_query": "Cardigan",
        "display_name": "Cardigan, Dyfed, Ceredigion, Mid Wales",
        "location_identifier": "REGION^282",
    },
    "Ynys M\u00f4n": {
        "lookup_query": "Anglesey",
        "display_name": "Anglesey",
        "location_identifier": "REGION^61285",
    },
    "Upper Bann": {
        "lookup_query": "Banbridge",
        "display_name": "Banbridge, County Down, Northern Ireland",
        "location_identifier": "REGION^93",
    },
    "Foyle": {
        "lookup_query": "Londonderry",
        "display_name": "Londonderry, County Londonderry, Northern Ireland",
        "location_identifier": "REGION^864",
    },
    "Mid Ulster": {
        "lookup_query": "Cookstown",
        "display_name": "Cookstown, County Tyrone, Northern Ireland",
        "location_identifier": "REGION^359",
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


def build_candidate_queries(name, nation):
    raw_name = collapse_spaces(name)
    queries = []

    def add(query):
        cleaned = sanitise_query(query)
        if cleaned and cleaned not in queries:
            queries.append(cleaned)

    add(raw_name)
    add(strip_prefixes(raw_name))
    add(strip_directional_edges(strip_prefixes(raw_name)))

    parts = [raw_name]
    if " and " in raw_name:
        parts.extend(part.strip() for part in raw_name.split(" and ") if part.strip())
    if "," in raw_name:
        parts.extend(part.strip() for part in raw_name.split(",") if part.strip())

    for part in parts:
        add(part)
        add(strip_prefixes(part))
        add(strip_directional_edges(strip_prefixes(part)))

    if nation and nation != "England":
        for query in list(queries)[:6]:
            add(f"{query} {nation}")

    return queries[:12]


def lookup_typeahead(query, cache):
    query = sanitise_query(query)
    if not query:
        return []
    if query in cache:
        return cache[query]

    params = urllib.parse.urlencode(
        {
            "query": query,
            "limit": str(MAX_RESULTS_PER_QUERY),
            "exclude": "STREET",
            "sort": "BUY",
        }
    )
    url = f"{TYPEAHEAD_URL}?{params}"

    for attempt in range(REQUEST_RETRIES):
        try:
            time.sleep(REQUEST_DELAY_SECONDS)
            request = urllib.request.Request(url, headers=REQUEST_HEADERS)
            with urllib.request.urlopen(request, timeout=REQUEST_TIMEOUT_SECONDS) as response:
                payload = json.load(response)
            cache[query] = payload.get("matches", [])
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


def score_match(name, query, match, rank):
    display_name = match["displayName"]
    normalised_name = normalise_text(name)
    normalised_query = normalise_text(query)
    normalised_display_name = normalise_text(display_name)

    _, matched_name_weight, total_name_weight = weighted_token_coverage(name, display_name)
    _, matched_query_weight, total_query_weight = weighted_token_coverage(query, display_name)

    name_coverage = matched_name_weight / total_name_weight if total_name_weight else 0.0
    query_coverage = matched_query_weight / total_query_weight if total_query_weight else 0.0

    phrase_bonus = 0.0
    if normalised_name and normalised_name == normalised_display_name:
        phrase_bonus += 8.0
    elif normalised_name and normalised_name in normalised_display_name:
        phrase_bonus += 5.0

    if normalised_query and normalised_query == normalised_display_name:
        phrase_bonus += 4.0
    elif normalised_query and normalised_query in normalised_display_name:
        phrase_bonus += 2.5

    score = (
        name_coverage * 10
        + query_coverage * 5
        + phrase_bonus
        + (1.0 if match.get("type") == "REGION" else 0.0)
        + max(0, 1.5 - rank * 0.2)
        + SequenceMatcher(None, normalised_name, normalised_display_name).ratio() * 2
    )
    return {
        "score": round(score, 3),
        "name_coverage": round(name_coverage, 3),
        "query_coverage": round(query_coverage, 3),
    }


def classify_confidence(score, name_coverage):
    if name_coverage >= 0.85 or score >= 13:
        return "high"
    if name_coverage >= 0.55 or score >= 9:
        return "medium"
    return "low"


def build_rightmove_url(location_identifier):
    query = urllib.parse.urlencode({"locationIdentifier": location_identifier})
    return f"{PROPERTY_SEARCH_URL}?{query}"


def build_override_result(row):
    override = DIRECT_OVERRIDES[row["name"]]
    rightmove_type, rightmove_id = override["location_identifier"].split("^", 1)
    return {
        "constituency_code": row["gss_code"],
        "constituency_name": row["name"],
        "nation": row["nation"],
        "region": row["region"],
        "lookup_query": override["lookup_query"],
        "match_method": "manual_override",
        "confidence": "high",
        "rightmove_type": rightmove_type,
        "rightmove_id": rightmove_id,
        "location_identifier": override["location_identifier"],
        "rightmove_display_name": override["display_name"],
        "rightmove_url": build_rightmove_url(override["location_identifier"]),
    }


def resolve_row(row, cache):
    if row["name"] in DIRECT_OVERRIDES:
        return build_override_result(row)

    best_match = None
    best_meta = None

    for query in build_candidate_queries(row["name"], row["nation"]):
        matches = lookup_typeahead(query, cache)
        if not matches:
            continue

        ranked_matches = []
        for rank, match in enumerate(matches[:5]):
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
            or normalise_text(used_query) == normalise_text(match["displayName"])
        ):
            break

    if best_match is None:
        return None

    location_identifier = f"{best_match['type']}^{best_match['id']}"
    confidence = classify_confidence(best_meta["score"], best_meta["name_coverage"])
    match_method = "full_name_lookup" if best_meta["lookup_query"] == sanitise_query(row["name"]) else "fallback_lookup"

    return {
        "constituency_code": row["gss_code"],
        "constituency_name": row["name"],
        "nation": row["nation"],
        "region": row["region"],
        "lookup_query": best_meta["lookup_query"],
        "match_method": match_method,
        "confidence": confidence,
        "rightmove_type": best_match["type"],
        "rightmove_id": best_match["id"],
        "location_identifier": location_identifier,
        "rightmove_display_name": best_match["displayName"],
        "rightmove_url": build_rightmove_url(location_identifier),
    }


def load_constituencies():
    rows = list(csv.DictReader(INPUT_PATH.open()))
    rows.sort(key=lambda row: row["gss_code"])
    return rows


def main():
    rows = load_constituencies()
    cache = {}
    resolved = {}
    unresolved = []
    confidence_counts = {"high": 0, "medium": 0, "low": 0}

    for index, row in enumerate(rows, start=1):
        result = resolve_row(row, cache)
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
    print(f"Wrote {len(resolved)} Rightmove mappings to {OUTPUT_PATH}", flush=True)
    print(
        "Confidence breakdown: "
        f"high={confidence_counts['high']}, "
        f"medium={confidence_counts['medium']}, "
        f"low={confidence_counts['low']}",
        flush=True,
    )


if __name__ == "__main__":
    main()
