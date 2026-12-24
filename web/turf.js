// Swapping lawn for native grass or a small meadow: which one suits the sun, how much seed to buy, and what the first year is like.
// Pure rules, no page access. Evidence: research/facts/lawn.json. The clearing steps come from prep.js.
(function (g) {
  'use strict';
  var SRC = {
    thunder: ['Native American Seed (a seller), three-grass lawn mix', 'https://seedsource.com/thunder-turf/'],
    buffalo: ['Native American Seed (a seller), buffalograss', 'https://seedsource.com/buffalograss/'],
    prairie: ['Native American Seed (a seller), pocket prairie mix', 'https://seedsource.com/pocket-prairie-mix/'],
    howto: ['Native American Seed (a seller), planting native seed', 'https://seedsource.com/how-to-grow-native-seeds/'],
    duble: ['Texas Cooperative Extension, buffalograss', 'https://plantanswers.com/turf/publications/buffalo.html'],
    usda: ['USDA, buffalograss plant guide (PDF)', 'https://plants.sc.egov.usda.gov/DocumentLibrary/plantguide/pdf/pg_boda2.pdf'],
    tpwd: ['Texas Parks and Wildlife, buffalograss', 'https://tpwd.texas.gov/wildlife/wildlife-diversity/wildscapes/buffalograss/'],
    turf: ['Texas A&M AgriLife, choosing a turfgrass (PDF)', 'https://agrilifeextension.tamu.edu/wp-content/uploads/2025/06/Turfgrass-Selection-for-Texas.pdf'],
    forest: ['Texas A&M Forest Service, starting wildflowers (PDF)', 'https://tfsweb.tamu.edu/wp-content/uploads/2024/05/Wildflower_Establishment.pdf'],
    parks: ['Texas Parks and Wildlife, planting wildflower seed', 'https://tpwd.texas.gov/newsmedia/releases/?req=20241016a'],
    txdot: ['Texas Department of Transportation, planting wildflowers', 'https://www.txdot.gov/about/campaigns-outreach/bluebonnets-wildflowers/wildflower-program/planting-wildflowers.html'],
    rockwall: ['Rockwall County Master Gardeners, annuals that reseed', 'https://txmg.org/rockwall/annuals-that-reseed/']
  };
  // rate: pounds for 1,000 sq ft. months: when to sow (0 = January); the first ones are the better ones.
  var KINDS = {
    mix: { name: 'Native lawn mix', line: 'Buffalograss, blue grama and curly mesquite', rate: 1000 / 340, warm: true, buy: 'Buffalograss, blue grama and curly mesquite seed mix', src: ['thunder', 'duble', 'usda', 'turf', 'tpwd', 'howto'], tall: 'About 6 to 18 inches if you never mow it. Soft, a little shaggy, and tan all winter.' },
    buffalo: { name: 'Buffalograss', line: 'One native grass, the closest to a plain lawn', rate: 1000 / 300, warm: true, buy: 'Buffalograss seed. Ask for treated seed, which sprouts better', src: ['buffalo', 'duble', 'usda', 'turf', 'tpwd', 'howto'], tall: 'About 5 to 12 inches if you never mow it. Fine, soft, and pale straw all winter.' },
    meadow: { name: 'Small meadow', line: 'Wildflowers and native grasses, left to grow', rate: 1000 / 2500, meadow: true, buy: 'Native wildflower and grass seed mix for your area', src: ['prairie', 'forest', 'parks', 'txdot', 'rockwall', 'howto'], tall: 'Often waist high or more, so ask the seller for a short mix if you want it lower.' }
  };
  function has(k) { return Object.prototype.hasOwnProperty.call(KINDS, k); }
  function clean(k) { return has(k) ? k : ''; }
  // fit: yes, maybe (the sources disagree on part sun), no
  function fit(k, sun) { return sun == null ? 'unknown' : sun >= 6 ? 'yes' : KINDS[k].meadow ? 'no' : sun >= 4 ? 'maybe' : 'no'; }
  // Seed is sold by the ounce and the pound. Always round up.
  function amount(k, area) { var lb = KINDS[k].rate * area / 1000; return lb < 0.95 ? Math.max(1, Math.ceil(lb * 16 - 0.05)) + (Math.ceil(lb * 16 - 0.05) <= 1 ? ' ounce' : ' ounces') : Math.ceil(lb * 2 - 0.05) / 2 + (Math.ceil(lb * 2 - 0.05) / 2 === 1 ? ' pound' : ' pounds'); }
  // What prep.js needs to finish the plan with seed in place of plants
  function sowing(k) {
    var K = KINDS[k];
    return K.meadow ? { months: [8, 9, 10], last: 10, ready: 'Rake the top inch loose and pick out dead roots. Don\'t till deeper, because that brings up weed seeds. Don\'t use weed preventer (pre-emergent) here, because it can stop your seed too. Check the label on any weed and feed.', sow: 'Mix the seed with a few times as much dry sand so it spreads evenly. Scatter it by hand, then rake lightly so it\'s barely covered, and walk over it to press it in.', water: 'If it doesn\'t rain, water gently every few days for the first three to six weeks. After that, water every two or three weeks through a dry winter.' }
      : { months: [3, 4, 5, 6, 7], best: [3, 4], last: 7, ready: 'Loosen the surface with a rake, pick out dead roots, and leave the soil smooth and firm. Don\'t use weed preventer (pre-emergent) here, because it can stop your seed too. Check the label on any weed and feed.', sow: 'Wait until nights have stayed above 55 degrees for 10 nights in a row. Then scatter half the seed walking one way and half walking across it. Rake lightly so it\'s barely covered, then walk over it to press it in.', water: 'Soak it once, then water lightly and often so the top never dries out until you see leaf blades. That can take one to three weeks. In July or August, count on watering every day.' };
  }
  function firstYear(k) {
    return KINDS[k].meadow ? ['It may look like weeds at first. Some seeds sprout in two or three weeks, and others wait until spring.', 'Keep pulling weeds for the first two years. That\'s what makes or breaks a meadow.', 'Skip fertilizer. It grows leaves in place of flowers.', 'Wait until late August to mow. By then nesting season is ending and most of the spring flowers have dropped their seed. Leave at least 8 inches.']
      : ['It can fill in within about three months if it gets steady water. On rain alone it can take more than one season.', 'Pull any Bermuda grass you see.', 'Once it has filled in, stop the extra water. Skip fertilizer too. Both help Bermuda grass take over.', 'Mow it to 2 or 3 inches if you like it neat, or hardly at all.', 'It turns tan in winter and greens up in spring. It isn\'t dead.'];
  }
  function cautions(k, sun) {
    var L = [], f = fit(k, sun), K = KINDS[k];
    if (f === 'no') L.push('This spot is too shady for ' + (K.meadow ? 'a meadow. It needs at least 6 hours of sun.' : 'these grasses. They want full sun.') + ' A bed of shade plants would do better here.');
    if (f === 'maybe') L.push('This spot may be too shady. Texas A&M says buffalograss wants full sun, while Texas Parks and Wildlife says 4 to 6 hours can work. Expect it to be thin.');
    L.push(K.meadow ? 'Don\'t put it where people walk every day.' : 'It takes light foot traffic only, so keep tougher grass where kids play.');
    L.push(K.meadow ? 'Check your city and HOA rules on plant height first. Some limit it to 12 inches.' : 'Check your city and HOA rules on grass height. If there\'s a limit, mow to stay under it.');
    return L;
  }
  g.YardTurf = { KINDS: KINDS, SRC: SRC, clean: clean, fit: fit, amount: amount, sowing: sowing, firstYear: firstYear, cautions: cautions, pick: function (sun) { return 'mix'; } };
})(typeof window !== 'undefined' ? window : globalThis);
