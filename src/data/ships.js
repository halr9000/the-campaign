import { gloriousChariotGallery, gloriousChariotAccess } from './glorious-chariot.js';

export const ships = {
  'glorious-chariot': {
    slug: 'glorious-chariot', name: 'Glorious Chariot', type: 'Modified luxury yacht',
    summary: 'A SoroSuub Personal Luxury Yacht 3000, customised for Darga the Hutt and later acquired by our crew.',
    overview: ['The Chariot is a passenger yacht with defensive weapons added under Darga’s ownership. It carries ten passengers and a hundred tons of cargo. Our crew’s refit adds reinforced armour and revises the boarding access and occupied spaces.'],
    production: [['Manufacturer', 'SoroSuub Corporation'], ['Model', 'Personal Luxury Yacht 3000'], ['Type', 'Space yacht'], ['Previous owner', 'Darga the Hutt'], ['Current owner', 'Our crew']],
    specNote: 'The class length follows Legends references. Capacity and drive ratings follow the yacht’s Dawn of Defiance profile.',
    specifications: [
      { title: 'Dimensions and capacity', rows: [['Length', '50 m'], ['Minimum crew', '1'], ['Passengers', '10'], ['Cargo capacity', '100 metric tons'], ['Consumables', '1 month']] },
      { title: 'Propulsion and equipment', rows: [['Hyperdrive', 'Class 2'], ['Backup hyperdrive', 'Class 14'], ['Shielding', 'Deflector shields'], ['Armament', 'Medium laser cannon; double medium laser cannon'], ['Flight capability', 'Spaceflight, atmospheric flight and repulsorlift landing']] },
    ],
    history: ['The crew acquired the Chariot after Darga’s death. It joined our campaign after the earlier journeys aboard Sirona O’Keefe’s Banshee.', 'We have been developing a refit for the yacht. The gallery keeps the earlier illustration alongside the current exterior design.'],
    refit: {
      text: ['The crew’s design places a recessed boarding hatch ahead of the starboard engine pod, with a ramp for personnel and hand-carried equipment. Reinforced armour and thermal protection cover the hull.', 'The dimensions below are crew refit requirements, rather than published dimensions for the original yacht. The exterior artwork shows the intended appearance; it is not a measured deck plan.'],
      rows: gloriousChariotAccess.map(([key, value]) => [key, value.replace(' // refit requirement', '')]),
      download: '/documents/glorious-chariot-spec-sheet.md',
    },
    gallery: gloriousChariotGallery,
    sources: [
      { title: 'The Queen of Air and Darkness', url: 'https://swse.xphilesrealm.com/Dawn%20of%20Defiance/pdf/SW%20DD%2003%20Queen%20of%20Air%20and%20Darkness.pdf', note: 'Original adventure profile, equipment and capacity.' },
      { title: 'Glorious Chariot — Wookieepedia', url: 'https://starwars.fandom.com/wiki/Glorious_Chariot', note: 'Identity and Darga’s modifications.' },
      { title: 'Personal Luxury Yacht 3000 — Legends', url: 'https://starwars.fandom.com/wiki/Personal_Luxury_Yacht_3000/Legends', note: 'Class reference and length.' },
    ],
  },
  banshee: {
    slug: 'banshee', name: 'The Banshee', type: 'Modified star yacht',
    summary: 'Sirona O’Keefe’s Baudo-class star yacht, flown with her droid copilot RX-13, “Crash.”',
    overview: ['The Banshee is a modified yacht used for transport on missions for the Alderaanian resistance. It has a hyperdrive, defensive laser weapons and room for eight passengers.'],
    production: [['Model', 'Baudo-class star yacht'], ['Type', 'Space transport'], ['Owner and captain', 'Sirona O’Keefe'], ['Copilot', 'RX-13 “Crash”']],
    specNote: 'Specifications follow the original Dawn of Defiance vessel profile.',
    specifications: [
      { title: 'Dimensions and capacity', rows: [['Crew', '2'], ['Passengers', '8'], ['Cargo capacity', '35 metric tons'], ['Consumables', '1 month']] },
      { title: 'Propulsion and equipment', rows: [['Maximum atmospheric speed', '1,200 km/h'], ['Hyperdrive', 'Class 2'], ['Backup hyperdrive', 'Class 7'], ['Navigation', 'Navicomputer'], ['Shielding', 'Equipped'], ['Armament', 'Double light laser cannons; two quad laser cannons']] },
    ],
    history: ['The Banshee carried us during the early campaign. We used it to park speeders and refit between jobs.', 'Dax had the hots for Sirona. She and Crash remained the ship’s crew while we travelled aboard.'],
    gallery: [{ src: '/media/ships/banshee/deck-plan.png', alt: 'Banshee exterior, Sirona and Crash, and labeled interior deck plans', caption: 'The Banshee and its crew, with the deck-plan reference used for our game.' }],
    sources: [
      { title: 'The Traitor’s Gambit', url: 'https://swse.xphilesrealm.com/Dawn%20of%20Defiance/pdf/SW%20DD%2001-Traitor%27s%20Gambit.pdf', note: 'Original adventure introduction and vessel profile.' },
      { title: 'Banshee (Baudo-class) — Wookieepedia', url: 'https://starwars.fandom.com/wiki/Banshee_%28Baudo-class%29', note: 'Ship identity, capacity and equipment.' },
    ],
  },
  cloakshape: {
    slug: 'cloakshape', name: 'Cloakshape/H', type: 'Modified starfighter',
    summary: 'Our hyperdrive-equipped CloakShape fighter, often piloted by Morkk.',
    overview: ['The CloakShape is a Kuat Systems Engineering fighter with a modular design that supports extensive modification. The familiar rear stabilizer and hyperdrive equipment are aftermarket additions.', 'Our fighter is recorded as the Cloakshape/H. It has its own hyperdrive and space for a passenger.'],
    production: [['Manufacturer', 'Kuat Systems Engineering'], ['Base model', 'CloakShape fighter'], ['Campaign designation', 'Cloakshape/H'], ['Type', 'Starfighter'], ['Usual pilot', 'Morkk']],
    specNote: 'Length follows the base model. The passenger space and equipment listed here preserve our campaign’s fighter record.',
    specifications: [
      { title: 'Dimensions and capacity', rows: [['Length', '15 m'], ['Crew', '1 pilot'], ['Passengers', '1 — campaign configuration']] },
      { title: 'Propulsion and equipment', rows: [['Hyperdrive', 'Equipped'], ['Armament', 'Two heavy lasers — campaign configuration'], ['Maneuvering equipment', 'Rear stabilizer fin'], ['Landing equipment', 'Landing gear and repulsorlifts']] },
    ],
    history: ['Morkk often takes the Cloakshape into space combat. He enjoys a dogfight, and the fighter gives him a separate craft to fly alongside the crew’s transport.'],
    gallery: [
      { src: '/media/ships/cloakshape/large.png', alt: 'Blue-gray and off-white Cloakshape/H exterior', caption: 'Our Cloakshape/H exterior reference.' },
      { src: '/media/ships/cloakshape/cockpit.gif', alt: 'Cloakshape/H cockpit and entrance layout', caption: 'Cockpit and entrance layout.' },
    ],
    sources: [{ title: 'CloakShape fighter — Legends', url: 'https://starwars.fandom.com/wiki/CloakShape_fighter/Legends', note: 'Base model, manufacturer, length and common modifications. Our /H configuration differs from the stock fighter.' }],
  },
};
