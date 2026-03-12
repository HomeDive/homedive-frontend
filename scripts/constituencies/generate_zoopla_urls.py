import csv
import json
import re
import unicodedata
import urllib.parse
from pathlib import Path


SCRIPT_DIR = Path(__file__).resolve().parent
REPO_ROOT = SCRIPT_DIR.parents[3]
FRONTEND_ROOT = SCRIPT_DIR.parents[1]
INPUT_PATH = (
    REPO_ROOT
    / "services"
    / "data"
    / "create_constituency_list"
    / "parl_constituencies_2025.csv"
)
RIGHTMOVE_INPUT_PATH = (
    FRONTEND_ROOT
    / "src"
    / "data"
    / "constituencies"
    / "constituency_rightmove_urls.json"
)
ONTHEMARKET_INPUT_PATH = (
    FRONTEND_ROOT
    / "src"
    / "data"
    / "constituencies"
    / "constituency_onthemarket_urls.json"
)
OUTPUT_PATH = (
    FRONTEND_ROOT
    / "src"
    / "data"
    / "constituencies"
    / "constituency_zoopla_urls.json"
)

ZOOPLA_SEARCH_URL = "https://www.zoopla.co.uk/for-sale/property/"


def load_csv_rows(path: Path):
    with path.open(newline="", encoding="utf-8") as handle:
        return list(csv.DictReader(handle))


def load_json(path: Path):
    return json.loads(path.read_text(encoding="utf-8"))


def collapse_spaces(value: str) -> str:
    return " ".join(value.split()).strip()


def ascii_fold(value: str) -> str:
    normalised = unicodedata.normalize("NFKD", value)
    return "".join(char for char in normalised if not unicodedata.combining(char))


def slugify(value: str) -> str:
    folded = ascii_fold(value).lower()
    folded = folded.replace("&", " and ")
    folded = re.sub(r"[’']", "", folded)
    folded = re.sub(r"[^a-z0-9]+", "-", folded)
    return folded.strip("-")


def pick_query_source(onthemarket_entry, rightmove_entry, constituency_name: str):
    candidates = [
        (
            onthemarket_entry,
            "onthemarket_display_name",
            "inferred_from_onthemarket",
            onthemarket_entry.get("onthemarket_display_name")
            if onthemarket_entry
            else None,
        ),
        (
            rightmove_entry,
            "rightmove_display_name",
            "inferred_from_rightmove",
            rightmove_entry.get("rightmove_display_name")
            if rightmove_entry
            else None,
        ),
        (
            onthemarket_entry,
            "onthemarket_lookup_query",
            "inferred_from_onthemarket",
            onthemarket_entry.get("lookup_query") if onthemarket_entry else None,
        ),
        (
            rightmove_entry,
            "rightmove_lookup_query",
            "inferred_from_rightmove",
            rightmove_entry.get("lookup_query") if rightmove_entry else None,
        ),
    ]

    for entry, query_source, match_method, raw_query in candidates:
        if raw_query:
            return {
                "query": collapse_spaces(str(raw_query)),
                "query_source": query_source,
                "match_method": match_method,
                "source_confidence": entry.get("confidence") if entry else None,
            }

    return {
        "query": collapse_spaces(constituency_name),
        "query_source": "constituency_name",
        "match_method": "constituency_name_query",
        "source_confidence": None,
    }


def build_zoopla_url(path_slug: str, query: str) -> str:
    encoded_slug = urllib.parse.quote(path_slug.strip("/"))
    encoded_query = urllib.parse.quote(query)
    return (
        f"{ZOOPLA_SEARCH_URL}{encoded_slug}/"
        f"?q={encoded_query}&search_source=for-sale"
    )


def main():
    rows = load_csv_rows(INPUT_PATH)
    rightmove_urls = load_json(RIGHTMOVE_INPUT_PATH)
    onthemarket_urls = load_json(ONTHEMARKET_INPUT_PATH)

    output = {}

    for row in rows:
        constituency_code = row["gss_code"]
        constituency_name = row["name"]
        nation = row["nation"]
        region = row["region"]

        onthemarket_entry = onthemarket_urls.get(constituency_code)
        rightmove_entry = rightmove_urls.get(constituency_code)
        query_metadata = pick_query_source(
            onthemarket_entry, rightmove_entry, constituency_name
        )
        zoopla_query = query_metadata["query"]
        zoopla_slug = (
            onthemarket_entry.get("location_id")
            if onthemarket_entry and onthemarket_entry.get("location_id")
            else slugify(zoopla_query.split(",")[0])
        )

        output[constituency_code] = {
            "constituency_code": constituency_code,
            "constituency_name": constituency_name,
            "nation": nation,
            "region": region,
            "lookup_query": zoopla_query,
            "query_source": query_metadata["query_source"],
            "match_method": query_metadata["match_method"],
            "confidence": "medium",
            "source_confidence": query_metadata["source_confidence"],
            "zoopla_url_type": "path_query_search",
            "zoopla_location_slug": zoopla_slug,
            "zoopla_search_query": zoopla_query,
            "zoopla_url": build_zoopla_url(zoopla_slug, zoopla_query),
        }

    OUTPUT_PATH.write_text(
        json.dumps(output, indent=2, ensure_ascii=False) + "\n",
        encoding="utf-8",
    )

    print(f"Wrote {len(output)} constituency Zoopla URLs to {OUTPUT_PATH}")


if __name__ == "__main__":
    main()
