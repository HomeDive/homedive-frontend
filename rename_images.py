#!/usr/bin/env python3
import re
import json
from pathlib import Path

# Load GSS code to constituency name mapping from JSON file
json_path = Path("src/data/constituencies/constituency_code_to_name.json")
if not json_path.exists():
    print(f"Error: {json_path} does not exist!")
    exit(1)

with open(json_path, 'r', encoding='utf-8') as f:
    gssMapping = json.load(f)

def main():
    # Path to HQ-images folder
    hq_folder = Path("public/HQ-images")
    
    if not hq_folder.exists():
        print(f"Error: {hq_folder} does not exist!")
        return
    
    print("Starting image rename process...")
    print(f"Found {len(gssMapping)} constituency mappings")
    print()
    
    # Process each file in the HQ-images folder
    renamed_count = 0
    skipped_count = 0
    
    for file_path in hq_folder.iterdir():
        if file_path.is_file() and file_path.suffix.lower() in ['.webp', '.png', '.jpg', '.jpeg']:
            filename = file_path.name
            
            # Extract GSS code from filename (e.g., E14001073_, S14000079_, W07000081_, N05000001_)
            # Matches: E140*, S140*, W070*, N050*
            gss_match = re.match(r'^([ESWN]\d+)', filename)
            
            if gss_match:
                gss_code = gss_match.group(0)
                
                if gss_code in gssMapping:
                    constituency_name = gssMapping[gss_code]
                    new_filename = constituency_name
                    new_file_path = file_path.parent / new_filename
                    
                    # Check if target file already exists
                    if new_file_path.exists():
                        print(f"⚠️  Skipping {filename} -> {new_filename} (target already exists)")
                        skipped_count += 1
                        continue
                    
                    try:
                        # Rename the file
                        file_path.rename(new_file_path)
                        print(f"✅ {filename} -> {new_filename}")
                        renamed_count += 1
                    except Exception as e:
                        print(f"❌ Error renaming {filename}: {e}")
                else:
                    print(f"⚠️  No mapping found for GSS code {gss_code} in {filename}")
                    skipped_count += 1
            else:
                print(f"⚠️  No GSS code found in {filename}")
                skipped_count += 1
    
    print()
    print(f"🎉 Rename complete!")
    print(f"✅ Renamed: {renamed_count} files")
    print(f"⚠️  Skipped: {skipped_count} files")
    print()
    print("Now your images will load with the simple getImagePath function!")

if __name__ == "__main__":
    main() 
