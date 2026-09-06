# Glorious Chariot specification provenance

The public vessel register is written in universe. This note distinguishes published lore from campaign and art decisions.

- The campaign's Darga / Dawn of Defiance context uses Legends. The Personal Luxury Yacht 3000's published Legends length is 50 m: https://starwars.fandom.com/wiki/Personal_Luxury_Yacht_3000/Legends . Search excerpt checked 2026-09-06; full page access was unavailable.
- Darga's Glorious Chariot is a SoroSuub yacht with added defensive weapons: https://swse.fandom.com/wiki/Luxury_3000_Space_Yacht and https://starwars.fandom.com/wiki/Glorious_Chariot . Search excerpts checked; full Saga wiki access was unavailable.
- The current canon Databank lists 55.52 m for the Luxury 3000. That figure is deliberately not mixed into this Legends campaign: https://www.starwars.com/databank/luxury-3000-space-yacht . The Databank also describes luxury accommodation and concealed defensive refits.
- Complement, 100-ton cargo allowance, class 2 / class 14 drives, reinforced armour and acquisition history preserve this site's existing campaign record; they are not newly claimed stock-manufacturer specifications.
- Human-scale accommodation is the user's direction. The 1.8 m reference occupant, 2.2 m passage headroom and 2.1 × 1.2 m personnel aperture are proposed crew refit requirements, not published Star Wars dimensions or measurements of the Blender mesh.
- The render is an exterior illustration, not a dimensioned drawing. The existing artistic mesh has not been rescaled or certified against these clearances. Beam and height are intentionally unspecified pending a coherent dimensioned model.
- Weathering and the recessed aft hatch describe the approved campaign exterior. Thermal protection and maintenance prose provide in-universe context; they do not claim an engineering simulation.

Latest image: `artifacts/glorious-chariot/preview.png`, copied to `public/images/glorious-chariot-refit.png`. Original `public/images/glorious-chariot.png` remains the second image in both galleries.

## Shared hangar reference update (2026-09-06)

ShipReference.astro now renders all three vessel pages from src/data/ships.js.
The Queen of Air and Darkness original adventure profile was checked again:
one crew, ten passengers, 100 tons, one month of consumables, class 2 / backup
14, medium laser cannon and double medium laser cannon. This substantiates the
previous campaign record; the crew's armour and access requirements remain
separate modifications.

The Banshee uses the original adventure's physical profile (35 tons, eight
passengers, class 2 / backup 7). The SW5e adaptation has different figures, so
these pages identify their source instead of mixing the two profiles. Numeric
combat ratings and skills have been removed from this physical reference.

The old Cloakshape/H page mixed a /H game datacard with Legends descriptions.
Its economy/materials, XP, hull scores, and unsupported performance numbers are
removed. Base-model manufacturer, 15 m length and common modifications follow
https://starwars.fandom.com/wiki/CloakShape_fighter/Legends (indexed content
checked September 6). The campaign's passenger seat, hyperdrive and two heavy
lasers are labeled as its configuration. Stock missiles, cargo and speed are
not assumed to apply to this modified craft. Prior values remain in Git history.

Structure follows the Production information / Technical specifications pattern
of https://starwars.fandom.com/wiki/Z-95_Headhunter/Legends, with campaign history,
optional refit requirements, gallery and sources kept distinct.
