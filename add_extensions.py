#!/usr/bin/env python3
from pathlib import Path

def main():
    # Path to HQ-images folder
    hq_folder = Path("public/HQ-images")
    
    if not hq_folder.exists():
        print(f"Error: {hq_folder} does not exist!")
        return
    
    print("Adding .webp extensions to image files...")
    
    renamed_count = 0
    
    for file_path in hq_folder.iterdir():
        if file_path.is_file() and not file_path.suffix:  # Files without extensions
            new_filename = f"{file_path.name}.webp"
            new_file_path = file_path.parent / new_filename
            
            # Check if target file already exists
            if new_file_path.exists():
                print(f"⚠️  Skipping {file_path.name} -> {new_filename} (target already exists)")
                continue
            
            try:
                # Rename the file to add .webp extension
                file_path.rename(new_file_path)
                print(f"✅ {file_path.name} -> {new_filename}")
                renamed_count += 1
            except Exception as e:
                print(f"❌ Error renaming {file_path.name}: {e}")
    
    print()
    print(f"🎉 Extension addition complete!")
    print(f"✅ Added extensions to: {renamed_count} files")
    print()
    print("Now you can preview the images and they'll load correctly!")

if __name__ == "__main__":
    main() 