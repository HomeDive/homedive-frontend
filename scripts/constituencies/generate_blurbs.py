import json
import time
from pathlib import Path

import anthropic

SCRIPT_DIR = Path(__file__).resolve().parent
DATA_DIR = SCRIPT_DIR.parents[1] / "src" / "data" / "constituencies"
CONSTITUENCY_CODE_TO_NAME_PATH = DATA_DIR / "constituency_code_to_name.json"
CONSTITUENCY_BLURBS_PATH = DATA_DIR / "constituency_blurbs.json"

client = anthropic.Anthropic()

with CONSTITUENCY_CODE_TO_NAME_PATH.open() as f:
    all_constituencies = json.load(f)

try:
    with CONSTITUENCY_BLURBS_PATH.open() as f:
        results = json.load(f)
    print(f"Loaded {len(results)} existing blurbs.")
except FileNotFoundError:
    results = {}

remaining = {k: v for k, v in all_constituencies.items() if k not in results}
print(f"Skipping {len(results)} already done. {len(remaining)} remaining.")

OPENERS = [
    "is home to",
    "sits at the heart of",
    "stretches across",
    "runs along",
    "covers",
    "lies between",
    "borders",
    "offers",
    "encompasses",
    "is a",
]

def generate_blurb(name, opener, retries=5):
    prompt = f"""Write exactly 1 sentence about the {name} constituency in the UK.

The sentence MUST begin with exactly: "{name} {opener}"

Rules:
- Must be between 150 and 190 characters total (count every character including spaces carefully)
- Positive tone — highlight something genuinely good about the place
- Be specific: geography, landscape, towns, coastline, countryside, heritage
- Do NOT mention: politics, voting, class, deprivation, poverty, wealth divides
- No quotes, no preamble, just the sentence

Reply with ONLY the sentence, nothing else."""

    for attempt in range(retries):
        message = client.messages.create(
            model="claude-haiku-4-5-20251001",
            max_tokens=300,
            messages=[{"role": "user", "content": prompt}]
        )
        blurb = message.content[0].text.strip()
        char_count = len(blurb)

        if 150 <= char_count <= 190:
            return blurb, char_count
        else:
            print(f"  Attempt {attempt+1}: {char_count} chars - retrying...")

    return blurb, char_count

out_of_range = []

for i, (code, name) in enumerate(remaining.items()):
    opener = OPENERS[i % len(OPENERS)]
    print(f"Generating: {name} (opener: '{opener}')...")
    blurb, char_count = generate_blurb(name, opener)
    in_range = "OK" if 150 <= char_count <= 190 else "OUT OF RANGE"
    print(f"  {in_range} [{char_count} chars] {blurb}")
    results[code] = blurb
    if not (150 <= char_count <= 190):
        out_of_range.append({"code": code, "name": name, "chars": char_count})

    with CONSTITUENCY_BLURBS_PATH.open('w') as f:
        json.dump(results, f, indent=2, ensure_ascii=False)

    time.sleep(0.3)

print(f"\nDone. {len(results)} total blurbs saved to {CONSTITUENCY_BLURBS_PATH}")
if out_of_range:
    print(f"Out of range after retries: {[x['name'] for x in out_of_range]}")
