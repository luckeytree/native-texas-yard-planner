# Plant research brief

You are filling in facts for a free native garden planner. The starting place is North Texas (Dallas area, Blackland Prairie, USDA zone 8),
but each plant's facts should hold anywhere it is grown. Readers range from "what fits here?" to people who want an expert's nuance.

## Sources
- Use: university extension services (AgriLife, Oklahoma State, NC State, Missouri, Arkansas...), USDA PLANTS / NRCS plant guides and fact
  sheets, US Forest Service, state wildlife agencies (TPWD), native plant societies (npsot.org), botanic gardens, Xerces, moth and butterfly
  references (butterfliesandmoths.org), peer-reviewed papers.
- DO NOT collect from wildflower.org (its terms bar commercial use and bulk collection). Don't open its pages.
- Nursery pages only for size or spacing, when nothing better exists, and mark them.
- Find pages with WebSearch, read them with curl in Bash (plain requests, one at a time per site, a second apart). If a site refuses, move on.
  A search result's summary is a lead, not a source: open the page before you cite it.
- Facts only, in your own words. Never copy sentences. No source, no fact: use null and say so in "gaps".

## One JSON file per batch: an array of objects
{ "key": "short-id", "common": "", "other_names": [], "scientific": "", "usda_symbol": "",
  "form": "clump|spike|daisy|grass|sedge|shrub|groundcover|vine|rosette|tall-perennial",  // what it looks like from a few steps away
  "life": "perennial|annual|biennial|short-lived perennial", "life_years": null or "text",
  "zones": [min, max],                       // USDA zones where it lives through winter; colder than min means grow as an annual or not at all
  "height_ft": [lo, hi], "spread_ft": [lo, hi], "spacing_ft": n,
  "sun": ["full","part","shade"], "water": "low|medium|high", "drought": "text", "soil": "text", "clay_ok": true/false/null,
  "bloom_months": [first, last], "bloom_colors": ["plain words"], "flower_hex": "#rrggbb", "leaf_hex": "#rrggbb",  // hex are your estimates
  "winter": "evergreen|semi-evergreen|dies back|standing dry|rosette|bare stems|gone (annual)",
  "native_to": "text: regions, and whether it is native to North Texas (Blackland Prairie or Cross Timbers)", "north_texas_native": true/false,
  "hosts": [{"insect": "", "scientific": "", "note": ""}],   // caterpillars that eat it; only named, sourced ones
  "wildlife": "1-3 sentences: who uses it and how",
  "role": "1-2 sentences: its part in the plant community or in the garden's structure and soil",
  "pairs_with": [{"plant": "", "why": ""}], 
  "tips": ["what an experienced grower would tell you: cutting back, starting from seed, reseeding, first-year behavior, common mistakes"],
  "cautions": ["spreads hard, toxic to dogs or livestock, thorns, short-lived in wet clay..."],
  "sources": [{"id": 1, "title": "", "publisher": "", "url": ""}],
  "cites": {"height_ft": [1], "zones": [1,2], "...one entry per field above that has a value": []},
  "conflicts": ["where good sources disagree, and what you chose"], "gaps": ["what you could not find"] }

Rules: at least two independent sources a plant; every non-null fact field has a cite; toxicity needs a poison-control, veterinary,
extension or federal source, otherwise put it in gaps (never write "non-toxic" from silence). Folk or "traditional" uses are out.
Validate the file with python -m json.tool before you finish. Your final message: plants done, the biggest conflicts, gaps, and sites that refused.
