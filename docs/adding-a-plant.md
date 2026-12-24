# Adding a plant

Each plant is one record in `web/plant-data.js`. Copy a plant that's like yours and change it.

## What every record needs

| Field | What it is | Example |
|---|---|---|
| `key` | A short id, lowercase, no spaces | `'beebalm'` |
| `name`, `sci` | Common and scientific name | `'Lemon beebalm'`, `'Monarda citriodora'` |
| `kind` | `flower`, `annual`, `grass`, `shrub`, `tree` or `vine`. Follow a similar plant | `'annual'` |
| `tall`, `gap` | Usual height, and space between plants, in feet. Trees add `tree: true` and use `wide`, the width of the canopy, in place of `gap` | `1.8`, `0.8` |
| `sun` | The fewest and most hours of sun a day it does well in. Use 24 for "no limit" | `[4.5, 24]` |
| `needs` | Light, in a few words | `'Sun to part shade'` |
| `bloom` | First and last month of flowers | `[5, 10]` |
| `ntx` | Native to North Texas? `yes`, `near` or `no` | `'yes'` |
| `line` | One or two sentences for someone deciding whether they want it | |
| `size`, `light`, `water`, `soil`, `life` | The plant tag, in words | |
| `native` | Where it grows wild, with a citation | |
| `src` | Sources, in order: `['Who', 'https://...']` | |

`{1}` after a sentence means the first source in `src`. `{1,3}` means the first and third. Put one after every fact.

## If it can hurt someone

Add `tox` (`people`, `pets`, `cats`, `livestock` or `both`) and `warn`. The warning says what's poisonous, to whom, and what to do. For thorns or irritating sap, use `warn` alone.

If you looked and found nothing, write that. Don't call it safe yourself. If a source like the ASPCA lists it as non-toxic, you can say so and cite it.

## Plants we list but don't suggest

Add `byHand: true` when a native spreads hard, is very poisonous, or doesn't suit most yards. Give the reason in `notes`. People can still place it themselves.

## The other files

- `web/plant-ground.js` holds how it handles wet ground, thin soil and slopes. Facts go in `research/ground/`, then run `python scripts/plant_ground.py`.
- `web/pot-data.js` says whether it grows in a pot. Facts go in `research/pots/`, then run `python scripts/plant_pots.py`.
- `web/plants.js` has its drawing.
- `web/plant-spot.js` has one thing to go look for, used in the quiz.
- `web/plant-photos.js` has photo credits. Use public domain, CC0, CC BY or CC BY-SA photos, and keep the photographer's name, the license and the link.

## Before you send it

```
node scripts/check_plants.js
python scripts/build_site.py
```

Then look at your plant's page and put it in a bed on the map.
