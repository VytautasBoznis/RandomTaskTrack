# Plants and gear: the plan

Agreed on 2026-12-26. Built one chunk at a time, each usable on its own. Update
the status here when a chunk is done.

| # | Chunk | Size | Needs | Status |
|---|---|---|---|---|
| 1 | Daily check-in and history | M | – | Done 2026-12-26 (`v0.16`) |
| 2 | Pot labels and scanner | M | 1 | Built 2026-12-26 (`v0.17`), not tried on the tablet yet |
| 3 | Quirks and warnings | S | – | Built 2026-12-27 (no migration), no real lookup tried yet |
| 4 | Gear inventory | M | – | Built 2026-12-27 (`v0.18`) |
| 5 | Projects | L | 4 | Built 2026-12-27 (`v0.19`), no real answer tried yet |
| 6 | Wanted plants | M | 5 | Built 2026-12-27 (`v0.20`), no real answer tried yet |
| 7 | Plant finder | L | 3, 6 | Built 2026-12-27 (`v0.21`), no real answer tried yet |

## What this is for

Two plants now, many more later. The daily routine is a walk with the tablet:
scan a pot, do what it needs, confirm, scan the next one. The rest answers "what
could I keep, what would I need for it, and do I have that already".

## Ground rules

- The app runs on the local network only. No work on logins, registration or
  data per user in this version. Sharing QR codes with other people is a long
  way off.
- Legality is a warning, never a reason to hide, block or downgrade a plant.
- Ways to do things are visible buttons with words on them. It is a touch
  screen, so there are no tooltips.
- Asking the AI is a job (`AiJobRunner`), and nothing is asked for twice.
- Migrations are never edited once applied. The next version is `v0.22`.

## 1. Daily check-in (done)

- Every plant is confirmed by hand once a day, including when nothing is due.
  There is no "confirm all", on purpose.
- Due care is done, skipped or moved to tomorrow before the day can be confirmed.
- Missed days show as missed. There is no catching up.
- An optional note, no temperature or humidity readings.
- On by default, with a switch per plant. Seed packets are left out.
- How it is built is in the README, under "Things worth knowing".

`PlantCheckIn` is the panel and `PlantCheckIns` the daily list. The panel is also
at the top of a plant's own page, which is where a scan should land.

## 2. Pot labels and scanner (built)

Labels are the third view under Plants, 60 by 30 mm, three across on A4. "Scan
label" is on Plants and Check-in, and "Scan next" shows on a plant once it is
confirmed. How it is built is in the README, under "Things worth knowing".

Still to do by hand: print one, scan it with the tablet, and set the address in
Settings before printing many.

**The loop:** scan a pot, its check-in opens, do the work, confirm, "Scan next".
A list of what is left shows any pot that was walked past.

**The link:** `<address>/plant/<latin-name>?p=<plant id>`, with the common name
added as well, because it carries the variety.

- The ID opens that exact pot, and wins over the name. A label keeps working
  after its Latin name is corrected, and two pots of the same species each have
  their own.
- Without a known ID it goes by Latin name: one match opens it, several offer a
  choice, none opens the add form with the names filled in.
- A plant that has not been identified yet can still have a label, since the ID
  is enough.
- Nothing but the names is shared. No notes, no photos.

**Names change.** *Sansevieria trifasciata* is now *Dracaena trifasciata*. GBIF's
species match (`api.gbif.org/v1/species/match`, free, no key) resolved both to
the same accepted plant when tested. It drops varieties: "Thai Constellation"
came back as plain *Monstera deliciosa*. If GBIF is down, compare the text.

**Labels:** name, Latin name and QR code. Print one or a sheet, or download the
image.

**Settings:** a new screen, and the first stored settings in the app. It holds
the address that goes into the codes, defaulting to the one in the browser.
Chunks 4 and 7 add to it.

**Scanner:** browsers only allow a live camera over HTTPS, and the app is on
plain HTTP. HTTPS is postponed (see the README), so:

- Take a photo of the code and read it in the browser. The file input the plant
  photos use already opens the camera.
- Read only the path and the ID and ignore the address, so labels survive the
  address changing.
- The tablet's own camera app can open the link too, but that does depend on the
  address. Settle on a lasting one before printing many labels.

**Worth knowing when building:**

- The app routes on the hash (`ui/src/routes.ts`), and `/plant/...` is a real
  path. nginx already answers it with `index.html`, so the app has to turn it
  into its own route on start. That must survive signing in.
- `CreatePlantRequest` has no Latin name yet. A lookup already keeps one that
  was typed in.
- Making and reading QR codes both need a small library.

**Done when:** a printed label opens the right pot on the tablet, all three
outcomes without an ID work, and a round of several pots can be done without
going back to the list.

## 3. Quirks and warnings (built)

- **Quirks:** what is unusual about the plant, such as "folds its leaves when
  touched" or "drops petals if handled".
- **Warnings:** cats, dogs and people, each with how it harms (eaten, sap on
  skin) and how badly.
- Both come from the plant lookup and are shown at the top of the plant and in
  its check-in.
- When nothing reliable is found it says "not known", never "safe".
- They are new fields in `PlantProfile`, which is jsonb, so no migration.
  They replace the free-text `toxicity`, which is no longer asked for. A plant
  not looked up since still shows its old text in their place.
- Plants looked up before this need one new lookup each.

`PlantTraits` shows both. The daily list has only who and how badly; the plant's
own page also says how.

Still to do by hand: look up one plant known to be toxic, and check the answer.

**Done when:** a known toxic plant shows who it harms and how, and a plant with
no information says so.

## 4. Gear inventory (built)

- A new Gear section, not tied to plants: tools, equipment, parts and
  consumables, with quantity, location and specs in plain text ("humidifier,
  4 L, up to 70%").
- No automatic stock counting. A consumable does have an amount and a unit (ml,
  l, g, kg, m, pcs), kept by hand, and is marked when it runs low. Added on
  2026-12-27, after the first version.
- Photos of an item, such as a bag of soil or a bottle of plant food, are read by
  the AI: what it is, what is in it, how to use it, what it suits. Also added
  2026-12-27.
- Something already in use for one plant still counts for another, with an
  "already used for X" warning.
- Many items can be pasted in at once.
- Settings gets "home conditions" in plain text: "19–22 °C, 35% humidity in
  winter".

**Done when:** a list of 20 items can be pasted in and any of them found.

`gear_items.used_for` is plain text and is what the "already used for X" warning
in chunks 5 and 6 reads. "Home conditions" is `app_settings.home_conditions`, and
goes to the AI with every project.

Still to do by hand: photograph one real package and check the answer.

## 5. Projects (built)

"If I want to build automatic watering, what would I need, and do I have it?"
Not only for plants.

- Type what you want to build. The AI lists what it takes and matches it against
  the gear: have, missing or optional.
- A match can be corrected, and corrections survive asking again.
- "Got it" on a missing item adds it to the gear.
- Missing items stay a shopping list with rough prices. They do not become tasks
  or finance entries.
- The needs list is one table that can belong to a project or to a plant, because
  chunk 6 uses it too.

**Done when:** asking again keeps the corrections, and "got it" shows up in Gear.

Projects are the second view under Gear. How it is built is in the README, under
"Things worth knowing". Decided while building:

- "Not needed" is a correction too. Without it a wrong line came back every time.
- When there is some but not enough, it counts as missing, with a note saying what
  there is.
- "Got it" opens the gear form filled in, because a consumable needs the amount
  that was bought, not the amount the project takes.

Still to do by hand: ask about one real project, and check the matches and prices.

## 6. Wanted plants (built)

- A third kind in `plant_plants` (`kind = 3`), next to plant and seed packet.
  "I have it now" is one UPDATE that keeps photos, notes and needs, and switches
  on care and check-ins.
- Shows what is still missing to keep it, using the needs list from chunk 5.
- Plants already owned get the same "what am I missing?" check.
- `ck_plant_plants_kind` has to allow 3. Check-ins and the care schedule stay off
  until it is owned.

**Done when:** a wanted plant shows its gaps, and becomes a real one without
anything being typed again.

"A plant I want" is the third choice when adding a plant, and wanted plants have
their own group at the end of the list. How it is built is in the README, under
"Things worth knowing". Decided while building:

- The check is a button, "What am I missing?", on every plant. Unlike a project,
  adding a wanted plant does not start it: it goes by the lookup, which is still
  running then.
- Seed packets have the button too, and get what it takes to sow and raise them.
- Edit can turn a plant back into a wanted one, for a slip of the finger, until it
  has care on the board.

Still to do by hand: fill in the home conditions in Settings, ask about one real
wanted plant and one owned one, and check the lists.

For chunk 7: "Add to wanted" is `POST /api/plants` with `kind = 3`. It takes a Latin
name, which the lookup keeps. `INeedsFinder.FindForPlantAsync` takes a `PlantDto`,
which does not have to be saved yet.

## 7. Plant finder (built)

Describe what you want ("low light, safe for cats, trailing") and get candidates,
each with quirks, warnings, availability, what you would still need, and an "Add
to wanted" button.

**How it looks things up:**

1. The AI turns the description into 5 to 8 candidates.
2. Databases check names, numbers and toxicity.
3. The AI corrects its answer and adds quirks, availability and needs. Only for
   the plants that get opened, to keep the cost down.

If the sources disagree on toxicity, show the more cautious answer and say that
they disagree.

| Database | Good for | Limits |
|---|---|---|
| GBIF | Correct names, old names, where it has been recorded | No care information |
| Open Plantbook | Light, humidity and minimum temperature as numbers | Needs a free account; its limits are unconfirmed |
| Perenual | Poisonous to pets or people, invasive, rare, care level | Free tier: 100 requests a day, first 3,000 species |
| Trefle | Skipped | Only 1.5% of species have growing conditions |

**Availability** says only how hard it is to get, with a reason, for the country
in Settings (prefilled with Lithuania):

| Label | Meaning |
|---|---|
| Easy | Grown plant from a local shop or market |
| Medium | Seeds only, or an ordinary online order |
| Hard | Specialist sellers, import paperwork, rarely in stock |
| Theoretical | No realistic way to get one |

Invasive or restricted plants get one line: what the rule is, and how it spreads
(seed, root fragments, cuttings), so it is clear what to contain.

**Done when:** a search leads to a wanted plant and then an owned one without
anything being typed again.

"Find new" is the fourth view under Plants. How it is built is in the README, under
"Things worth knowing". Decided while building:

- What it finds is a fourth kind in `plant_plants`, rather than adding through
  `POST /api/plants` as planned. That would have looked the plant up a second time.
- Opening a plant is a button, "Look closer", because it costs two answers. "Add to
  wanted" works without it, and then looks the plant up like any other.
- Perenual says "poisonous" without saying how badly. When the AI had "none" or
  "unknown", that becomes "harmful".
- Hand-added wanted plants get availability and restrictions too, on their next
  lookup.
- Both database keys are optional. Without them only GBIF is asked.

Still to do by hand: get the two keys, check the country in Settings, do one real
search, look closer at one plant, and compare its poison warnings with the ASPCA
list. Perenual and Open Plantbook have only been tested with made-up replies.

## Still open

- Which tablet and browser is used. It matters for the scanner in chunk 2.
- A Perenual key and an Open Plantbook account (`PERENUAL_KEY`, `PLANTBOOK_KEY`).
- HTTPS, whenever a live scanner is worth it.
