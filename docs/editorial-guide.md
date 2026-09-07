# The Campaign: voice and source guide

Approved September 6, 2026, through discussion with Hal.

## Identity

Title: **The Campaign**

Subtitle, preserve verbatim: **The story of a gang who met through this dawn of defiance a long time ago in a galaxy far, far away.**

Several players did not know each other before joining. Nobody had played SW5e
before or heard of this campaign. The website celebrates the party and the
friendships that grew from playing. Neither Deech nor the Glorious Chariot is
the whole site's identity. The Banshee was early transport, speeder parking and
refit space, rather than a shared home. Dax fancied its captain, Sirona.

## Voice

Use the installed no-ai-slop skill (petergyang/no-ai-slop). Prefer concrete
memories, plain language and observational humor. No compulsory punchlines,
invented quotes, military dossier framing, paperwork jokes, or interchangeable
quips about explosions. These characters are capable; do not portray the party
as uniformly incompetent. Let sincere affection and serious moments stand.

Deech speaks for the group but his strongest personal voice belongs in his
travelogue. LOG 08 and LOG 09 are the voice anchors: informal, enthusiastic,
impulsive, affectionate, occasionally distracted. Preserve those posts unless
the user requests changes. He has the family camcorder parent's urge to record
his friends, not a dutiful administrator's personality. Keep the main site
inclusive and the navigation straightforward. About and the GM tribute may
speak openly as players.

## Characters

- Morkk: huge feline Togorian, axe fighter, hungry, speaks in third person.
  Runs Morkk's BBQ Arms using enemies' limbs. Campy but practical. Enjoys dogfights.
- Dax: charismatic, persuasive smuggler and capable pilot; Han Solo inspiration.
  Holographic impersonation projector and battlefield teleporter.
- Deech: independent, impulsive Rodian saber skirmisher; fast, agile, perceptive,
  not especially intelligent. Loves Morkk's BBQ and supplies cauterized limbs.
- Kreia: eyeless Miraluka who sees through the Force; ethereal and stealthy,
  disappears from fights before unleashing powerful Force attacks.
- DV-8: devious humanoid droid hacker/engineer with a long rifle.
- DV-Rangoon: huge crab robot accompanying DV-8; spews mud to control the field.
- Maurice: Gungan armortech engineer; heavy armor, jetpack, cybernetics, grapple.
- Borís: Maurice's brother, Gungan hunter/sniper, likes bars, sometimes to the
  detriment of the job. Stress the second syllable, long ee. The brothers are
  close and capable of successful antics together. Light Gungan diction in
  their dialogue is flavor, not their entire characterization.
- Stalker and T'Zel are previous characters; do not invent departures or deaths.
- Ryan, Darth MakeASavingThrow: beloved GM, professional voice actor, runs this
  for free. Preserve the tribute's purpose and sincere gratitude. Do not hide
  appreciation behind sinister-GM jokes or invent testimonials.

## Quotes and evidence

Discord is a source of candidates, not blanket authorization to publish chat.
Separate roleplay, player commentary, attributed retellings and module text.
Read neighboring messages. GIF links alone do not establish what happened.
Do not put out-of-character comments in a character's mouth. No quote quota.

Approved for the current rewrite:
- DV-8: "Coolant refinery, finally a bar for DV-8" (stizzotis, 2026-05-03).
- Morkk: "Morkk is hungry for some lizard arms..." (rifter481, 2025-11-16;
  normalize the original typo "morrk").
- Maurice: "Meesa ready to kick imperial butt!" (protagonisy, 2026-03-28;
  approved excerpt from a mixed player/character message).
- Dax: "I know what's up and am happy to say yes to your shitty plan."
  User-approved adaptation, not a verbatim Discord quote.

Do not promote other gathered candidates to approved quotes. Keep quote origins
and adaptation notes here, rather than cluttering the character's page.

Discord author lookup: stizzotis = DV-8; halr9000 = Deech;
bsonposh = Kreia (previously Stalker, T'Zel); rifter481 = Morkk;
protagonisy = Maurice; lizardtales = Dax; paigevox = Ryan; camgacsa = Borís.

Older travelogue entries were generated from campaign material, not verified
session transcripts. Present those as campaign summaries, not invented personal
testimony. Campaign publications cannot establish this table's exact events.

## Workflow

Commit in small, reviewable batches. Never commit raw Discord exports. Preserve
technical ship specifications and the user's refit work while editing prose.
Run the existing tests and build; inspect generated copy and title. The roster
build regenerates src/data/roster.json, which may contain unrelated user changes:
preserve those and do not stage that file without reviewing its provenance.

Repository: `halr9000/the-campaign`. GitHub Pages and local base path: `/the-campaign/`.

## Ship references and browsing

All ship detail pages use ShipReference and the same section order: Overview,
Production information, Technical specifications, History in our campaign,
optional Modifications and refit, Gallery and plans, Sources. Use physical
specifications with units; do not mix Saga combat numbers, SW Combine economy
values or unverified stock-model statistics into our SW5e ship record. Omit
unknown rows. Distinguish the stock model, our configuration and proposed refit
requirements. Keep crew anecdotes in campaign history rather than scattering
jokes among the tables. Use source links near the reference content.

Crew and hangar cards have stable slug anchors. Update them with replaceState
rather than adding history entries for every swipe. Restore the selected card
on load, browser Back and hash navigation. Detail pages must link back to their
own card anchor. Nested image-gallery controls must remain independent.

About should explain the group and authorship without time-specific blog details
such as Deech's imprisonment.

## Reading layout

Roster previews must show their paragraph without a fixed-height fade or clipped
text. Character-page quotes use distinct, readable blockquotes; keep their
approved wording. Keep an anchored roster return link and previous/next character
navigation. Ship reference pages open with an image linked to the full gallery;
retain all reference sections below. The homepage awaits group imagery selected
by Hal. Do not substitute a ship-led redesign for that decision.

Discord attachment browsing is a local-only tool. Its generated data and pages
belong under artifacts/discord-gallery, never public/, src/, or Git history.
Only reusable tools may be committed. Selected images still need Hal's choice
before being added to the website.
