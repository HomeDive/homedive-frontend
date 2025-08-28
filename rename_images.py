#!/usr/bin/env python3
import os
import re
from pathlib import Path

# Actual GSS codes found in your image files mapped to constituency names
gssMapping = {
  "E14001073": "Barking",
  "E14001081": "Battersea", 
  "E14001083": "Beckenham and Penge",
  "E14001085": "Bermondsey and Old Southwark",
  "E14001086": "Bethnal Green and Stepney",
  "E14001089": "Bexleyheath and Crayford",
  "E14001122": "Brent East",
  "E14001123": "Brent West",
  "E14001124": "Brentford and Isleworth",
  "E14001137": "Bromley and Biggin Hill",
  "E14001153": "Carshalton and Wallington",
  "E14001160": "Chelsea and Fulham",
  "E14001167": "Chingford and Woodford Green",
  "E14001169": "Chipping Barnet",
  "E14001172": "Cities of London and Westminster",
  "E14001175": "Clapham and Brixton Hill",
  "E14001186": "Croydon East",
  "E14001187": "Croydon South",
  "E14001188": "Croydon West",
  "E14001189": "Dagenham and Rainham",
  "E14001205": "Dulwich and West Norwood",
  "E14001207": "Ealing Central and Acton",
  "E14001208": "Ealing North",
  "E14001209": "Ealing Southall",
  "E14001213": "East Ham",
  "E14001221": "Edmonton and Winchmore Hill",
  "E14001223": "Eltham and Chislehurst",
  "E14001225": "Enfield North",
  "E14001229": "Erith and Thamesmead",
  "E14001236": "Feltham and Heston",
  "E14001238": "Finchley and Golders Green",
  "E14001257": "Greenwich and Woolwich",
  "E14001259": "Hackney North and Stoke Newington",
  "E14001260": "Hackney South and Shoreditch",
  "E14001264": "Hammersmith and Chiswick",
  "E14001265": "Hampstead and Highgate",
  "E14001270": "Harrow East",
  "E14001271": "Harrow West",
  "E14001276": "Hayes and Harlington",
  "E14001279": "Hendon",
  "E14001290": "Holborn and St Pancras",
  "E14001292": "Hornchurch and Upminster",
  "E14001293": "Hornsey and Friern Barnet",
  "E14001300": "Ilford North",
  "E14001301": "Ilford South",
  "E14001305": "Islington North",
  "E14001306": "Islington South and Finsbury",
  "E14001310": "Kensington and Bayswater",
  "E14001312": "Kingston and Surbiton",
  "E14001331": "Lewisham East",
  "E14001332": "Lewisham North",
  "E14001333": "Lewisham West and East Dulwich",
  "E14001334": "Leyton and Wanstead",
  "E14001371": "Mitcham and Morden",
  "E14001414": "Old Bexley and Sidcup",
  "E14001417": "Orpington",
  "E14001421": "Peckham",
  "E14001430": "Poplar and Limehouse",
  "E14001434": "Putney",
  "E14001435": "Queen's Park and Maida Vale",
  "E14001445": "Richmond Park",
  "E14001448": "Romford",
  "E14001454": "Ruislip, Northwood and Pinner",
  "E14001503": "Southgate and Wood Green",
  "E14001525": "Stratford and Bow",
  "E14001527": "Streatham and Croydon North",
  "E14001534": "Sutton and Cheam",
  "E14001550": "Tooting",
  "E14001553": "Tottenham",
  "E14001556": "Twickenham",
  "E14001558": "Uxbridge and South Ruislip",
  "E14001559": "Vauxhall and Camberwell Green",
  "E14001563": "Walthamstow",
  "E14001576": "West Ham and Beckton",
  "E14001586": "Wimbledon"
}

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
            
            # Extract GSS code from filename (e.g., E14001073_...)
            gss_match = re.match(r'^E\d+', filename)
            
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