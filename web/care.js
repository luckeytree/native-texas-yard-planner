// What to do through the year for the plants in a plan, how to water while they settle in, where to buy, and what an HOA wants to see.
// Pure rules, no page access. Evidence: research/facts/care.json and buy.json. Months are for North Texas. Spring cleanup moves with the usual last freeze.
(function (g) {
  'use strict';
  var SRC = {
    start: ['Native Plant Society of Texas, starting a native garden', 'https://www.npsot.org/resources/start-a-native-garden/'],
    grass: ['Native Plant Society of Texas, native grasses', 'https://www.npsot.org/posts/using-native-grasses-in-the-landscape/'],
    stems: ['Xerces Society, stems for nesting bees (PDF)', 'https://xerces.org/sites/default/files/publications/22-005_01_web-press.pdf'],
    leaves: ['Xerces Society, leave the leaves', 'https://xerces.org/leave-the-leaves'],
    prune: ['Texas AgriLife Extension, pruning (PDF)', 'https://aggie-horticulture.tamu.edu/wp-content/uploads/2013/06/Pruning-with-a-Purpose.pdf'],
    oak: ['Texas A&M Forest Service, oak wilt', 'https://tfsweb.tamu.edu/prevent-the-spread-of-oak-wilt-in-texas-2/'],
    trees: ['Texas A&M Forest Service, watering new trees (PDF)', 'https://tfsweb.tamu.edu/wp-content/uploads/2025/03/Watering-Newly-Planted-Trees.pdf'],
    water: ['Texas Water Development Board, landscape water guide (PDF)', 'https://www.twdb.texas.gov/publications/brochures/conservation/doc/Texas-Landscape-Water-Guide-2505_eBook.pdf'],
    fall: ['TCEQ, fall is ideal for planting trees and shrubs', 'https://content.govdelivery.com/accounts/TXTCEQ/bulletins/11cf412'],
    seed: ['Texas Parks and Wildlife, planting wildflower seed', 'https://tpwd.texas.gov/newsmedia/releases/?req=20241016a'],
    reseed: ['Rockwall County Master Gardeners, annuals that reseed', 'https://txmg.org/rockwall/annuals-that-reseed/'],
    oats: ['City of Austin, inland sea oats', 'https://www.austintexas.gov/watershed-protection/plant-guide/inland-seaoats'],
    sedge: ['City of Austin, sedges', 'https://www.austintexas.gov/watershed-protection/plant-guide/sedges'],
    frog: ['City of Austin, frogfruit', 'https://www.austintexas.gov/watershed-protection/plant-guide/frogfruit'],
    horse: ['City of Austin, horseherb', 'https://www.austintexas.gov/watershed-protection/plant-guide/horseherb'],
    basics: ['North Texas water utilities, landscape basics (PDF)', 'https://waterisawesome.com/wp-content/uploads/2025/06/Landscape-Basics_Guide-to-Gardening-in-North-Texas.pdf']
  };
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var OAK = /^(liveoak|escarpmentoak|shumard|buroak|chinquapin|postoak|texasredoak|oak)$/, SEDGE = { sedge: 1, texassedge: 1, whitetopsedge: 1, emorysedge: 1, creeksedge: 1 }, TURF = { buffalograss: 1 };
  // Trees whose flowers come early, so a winter trim would cut them off. In the plant facts, a tree's months can mean fall color or fruit.
  var SPRINGTREE = { redbud: 1, mexplum: 1, blackhaw: 1, evesnecklace: 1, mexbuckeye: 1, mountainlaurel: 1, redbuckeye: 1, cherrylaurel: 1, pear: 1, dogwood: 1, magnolia: 1, huisache: 1 };
  var FRUIT = { peach: 1, plum: 1, apple: 1, fig: 1, blackberry: 1, dewberry: 1 }, NOCUT = { redyucca: 1, paleyucca: 1, arkansasyucca: 1, palmetto: 1, twistleafyucca: 1, texassotol: 1, sacahuista: 1, centuryplant: 1, candelilla: 1, leatherstem: 1, pricklypear: 1, claretcup: 1, lacecactus: 1, spicelily: 1, maidenhair: 1 };
  // Which kind of care a plant gets
  function kind(p) {
    if (p.standin) return 'standin'; // a whole group at once, so only the jobs every plant shares
    if (OAK.test(p.key)) return 'oak'; if (FRUIT[p.key]) return 'fruit'; if (p.tree) return SPRINGTREE[p.key] ? 'springtree' : 'tree'; if (SEDGE[p.key]) return 'sedge'; if (TURF[p.key]) return 'turf';
    if (p.grass) return 'grass'; if (p.annual) return p.adapted ? 'potcolor' : p.warm ? 'summerseed' : 'seed'; if (NOCUT[p.key]) return 'nocut'; if (p.key === 'frogfruit') return 'frog'; if (p.key === 'horseherb') return 'horse';
    if (p.vine) return p.bloom[0] <= 5 && p.bloom[1] <= 6 ? 'springshrub' : 'vine';
    if (p.key === 'hydrangea') return 'oldwood'; if (p.kind === 'shrub') return p.bloom[0] <= 5 && p.bloom[1] <= 6 ? 'springshrub' : 'shrub'; return 'flower';
  }
  // Each job: months (1 to 12), which kinds it's for ('' = everyone), what to do, and its sources
  var JOBS = [
    { m: [1, 2], k: ['shrub', 'vine'], t: 'Trim if you need to', d: 'These flower later in the year on new growth, so trim them now while they rest. Skip it if you like their size.', s: ['prune'] },
    { m: [6, 7], k: ['oldwood'], t: 'Prune hydrangeas right after they bloom', d: 'Finish before August, since next year\'s flowers form on this year\'s stems. In winter, cut only what a hard freeze killed.', s: ['prune'] },
    { m: [1, 2], k: ['tree'], t: 'Prune, if a branch needs to go', d: 'Shade trees are easiest to prune while they\'re bare. Young ones rarely need much.', s: ['prune'] },
    { m: [1], k: ['oak'], t: 'Prune oaks now, if you must', d: 'Finish before February. From February through June, a fresh cut can spread oak wilt, a disease that can kill the tree. Paint every cut right away, in any month.', s: ['oak'] },
    { m: [2, 3, 4, 5, 6], k: ['oak'], t: 'Don\'t prune oaks', d: 'Oak wilt spreads through fresh cuts from February through June. If a branch breaks, paint the wound right away.', s: ['oak'], quiet: true },
    { m: [2], f: 1, k: ['grass'], t: 'Cut grasses back before they wake up', d: 'If they look untidy, cut them to 6 or 8 inches before new green shows. The plant doesn\'t need it.', s: ['grass'], not: ['oats'] },
    { m: [2], f: 1, only: ['oats'], t: 'Cut back the sea oats', d: 'Cut them to about 4 inches. They drop a lot of seed, so do it sooner if you don\'t want more.', s: ['oats'] },
    { m: [2], f: 1, k: ['frog'], t: 'Cut frogfruit to 3 inches', d: 'It turns brown in winter and comes back from low stems.', s: ['frog'] },
    { m: [3], f: 1, k: ['flower'], t: 'Cut old stems, and leave some stubble', d: 'Cut last year\'s dead stems to between 8 and 24 inches. Native bees nest inside, and new leaves soon hide them.', s: ['stems', 'start'] },
    { m: [3], f: 1, k: [''], t: 'Top up the mulch', d: 'Bring it back to 2 or 3 inches, and keep it off stems and trunks. Leave some bare soil where you want flowers to reseed.', s: ['trees', 'basics'] },
    { m: [3, 4, 5, 9, 10], k: [''], t: 'Pull weeds while they\'re small', d: 'A few minutes a week now saves hours later. Check your plants\' photos first, since seedlings look alike.', s: [], own: true, quiet: true },
    { m: [6], k: ['springshrub', 'springtree'], t: 'Trim spring bloomers now that they\'re done', d: 'A light trim is plenty. If you wait until fall or winter, you\'ll cut off next year\'s flowers.', s: ['prune'] },
    { m: [6, 7], k: ['seed'], t: 'Let the flowers drop their seed', d: 'Wait until the seed heads are dry and empty before you cut or pull them. That\'s next spring\'s flowers.', s: ['seed'] },
    { m: [11], k: ['summerseed'], t: 'Let the last seed drop', d: 'It comes back from its own seed, so leave the plants standing until the pods or seed heads are empty.', s: ['seed'] },
    { m: [6, 7, 8, 9], k: [''], t: 'Water in dry spells', d: 'Most settled plants need no more than one deep watering a week. Skip it when it rains. Some, like hydrangea, need more, so check each plant\'s page.', s: ['water'], quiet: true },
    { m: [8], k: ['shrub', 'springshrub', 'oldwood', 'vine', 'tree', 'springtree'], t: 'Stop trimming for the year', d: 'New growth that starts now can be hurt by the first freeze.', s: ['prune'] },
    { m: [10, 11], k: ['seed'], t: 'Sow or let seed settle', d: 'Rake mulch off a patch of soil so seed can touch the ground. Barely cover it, and don\'t use weed preventer there.', s: ['reseed', 'seed'] },
    { m: [9, 10, 11, 12], k: ['tree', 'oak', 'springtree', 'shrub', 'springshrub', 'oldwood', 'vine'], t: 'Best time to plant', d: 'Trees and shrubs planted in fall grow roots all winter, before the heat comes.', s: ['fall'], quiet: true },
    { m: [10, 11], k: ['flower', 'grass', 'sedge', 'frog', 'horse', 'nocut'], t: 'A good time to plant', d: 'Fall planting gives roots a cool season to grow.', s: ['start'], quiet: true },
    { m: [11, 12], k: ['flower', 'grass', 'sedge'], t: 'Leave the stems and seed heads', d: 'Birds eat the seed, and bees spend the winter in the stems.', s: ['stems', 'start'] },
    { m: [11, 12], k: [''], t: 'Leave the leaves in your beds', d: 'A couple of inches shelters butterflies and other insects. Rake them off lawn grass and horseherb, since thick leaves can kill them.', s: ['leaves'] },
    { m: [12, 1, 2], k: ['fruit'], t: 'Plant fruit while it\'s dormant', d: 'Winter is the usual time for most fruit trees. Your county\'s extension office can tell you about yours, and about berries.', s: [], own: true, quiet: true },
    { m: [12, 1], k: ['fruit'], t: 'Check how to prune your fruit', d: 'Each fruit is pruned its own way. Search your county\'s extension office for the one you have.', s: [], own: true },
    { m: [4, 10], k: ['potcolor'], t: 'Swap out seasonal color', d: 'These last one season. A native perennial in the same spot can come back each year.', s: [], own: true }
  ];
  // calendar: twelve months, each with the jobs these plants need and which plants they're for
  // weather.last is the usual last freeze in days after July 1. North Texas is around the first half of March, or 245 to 260. Our own estimate, a month at a time.
  function shift(weather) { var d = weather && weather.last; return d == null ? 0 : d < 230 ? -1 : d > 305 ? 2 : d > 275 ? 1 : 0; }
  function calendar(plants, by) {
    var K = plants.map(function (p) { return { p: p, k: kind(p) }; });
    return MONTHS.map(function (name, i) {
      var L = []; JOBS.forEach(function (j) { var M = j.f && by ? j.m.map(function (n) { return n + by; }) : j.m; if (M.indexOf(i + 1) < 0) return;
        var who = K.filter(function (q) { return j.only ? j.only.indexOf(q.p.key) >= 0 : (j.k[0] === '' || j.k.indexOf(q.k) >= 0) && !(j.not && j.not.indexOf(q.p.key) >= 0); }).map(function (q) { return q.p; });
        if (who.length) L.push({ title: j.t, text: j.d, who: j.k && j.k[0] === '' ? [] : who, quiet: !!j.quiet, src: j.s, first: M[0] === i + 1 || M.indexOf(i === 0 ? 12 : i) < 0 }); });
      return { m: i + 1, name: name, jobs: L };
    });
  }
  // watering while plants settle in
  function firstYear(plants) {
    var tree = plants.some(function (p) { return p.tree; }), other = plants.some(function (p) { return !p.tree; }), L = [];
    var dry = plants.some(function (p) { return !p.tree && (/^very low/i.test(p.water || '') || /yucca/.test(p.key)); });
    if (other) L.push(['Flowers, grasses and shrubs', 'In the first year, water deeply once or twice a week in dry spells. Check the soil first, and wait if it\'s still damp. You\'ll rarely need to in winter.' + (dry ? ' Yuccas and other dry-ground plants need less.' : ''), ['start', 'basics']]);
    if (tree) L.push(['Trees', 'When it doesn\'t rain, water three times a week in the first month, twice a week in the second and once a week in the third. After that, water once or twice a month through the first year. Give it 2 to 4 gallons for each inch of trunk thickness.', ['trees']]);
    L.push(['Later on', 'Water less and less. Many natives can live on rain once they\'re settled.' + (tree ? ' Give trees water in dry spells through their second summer.' : ''), tree ? ['start', 'trees'] : ['start']]); return L;
  }
  function sources(list) { var seen = {}; return list.filter(function (k) { return SRC[k] && !seen[k] && (seen[k] = 1); }).map(function (k) { return SRC[k]; }); }

  // Where to buy. Pages that keep their own lists, so nothing here goes out of date.
  var BUY = [
    ['Native nurseries near you', 'The Native Plant Society of Texas works with local nurseries, chapter by chapter.', 'https://www.npsot.org/our-work/nice-native-plant-partners/', 'tx'],
    ['Native nurseries around Dallas and Fort Worth', 'A list kept by the society\'s North Central chapter.', 'https://www.npsot.org/chapters/north-central/programs-nice/', 'ntx'],
    ['Plant sales', 'Most are in spring and fall. The society lists its chapters\' sales here.', 'https://www.npsot.org/resources/upcoming-plant-sales/', 'tx'],
    ['H-E-B native plants', 'A seasonal sale at some stores. Check the dates and which stores take part.', 'https://www.npsot.org/our-work/texas-native-plant-week/h-e-b-native-plant-sale/', 'tx'],
    ['Native seed', 'Native American Seed, a Texas seller, ships seed and seed mixes.', 'https://seedsource.com/', 'tx'],
    ['Growers in other states', 'The Lady Bird Johnson Wildflower Center\'s supplier directory.', 'https://www.wildflower.org/suppliers/index.php', '']
  ];
  var ASK = [
    'Ask by the plant\'s scientific name. One common name can mean several plants.',
    'Ask if it was treated with neonicotinoids or other insecticides that stay inside the plant. They can harm the bees and caterpillars you\'re planting for.',
    'Ask where it was grown, and choose plants native to your part of the state when you can.'
  ];
  // Plant now, or wait? The Native Plant Society of Texas says to plan in summer and plant in fall, and that even late spring is too hot. Our prep steps also allow early spring.
  function when(m, woody) { // woody: there are shrubs or vines on the list
    var who = 'the <a href="https://www.npsot.org/resources/start-a-native-garden/" target="_blank" rel="noopener">Native Plant Society of Texas</a>';
    if (m >= 9 && m <= 11) return 'Now is a good time. Fall is best, says ' + who + '.';
    if (m === 12 && woody) return 'Trees, shrubs and vines can still go in this month. For flowers and grasses, fall is best, says ' + who + '. If you don\'t want to wait that long, plant them in March, before it gets hot.';
    if (m === 12 || m <= 2) return 'Fall is best, says ' + who + '. If you don\'t want to wait that long, plant in March, before it gets hot. Winter is a good time to clear the ground.';
    if (m <= 4) return 'You can plant now, but finish before it gets hot. Fall is best, says ' + who + ', because roots can grow before summer.';
    return 'Wait for fall if you can. It\'s too hot now for new plants, says ' + who + '. Use the time to clear the ground.';
  }
  function buy(place) { // place: { texas, north }
    return BUY.filter(function (b) { return !b[3] || (b[3] === 'tx' ? place.texas : place.north); }).filter(function (b) { return b[3] || !place.texas; });
  }

  // What to put in a letter to an HOA. The Texas law part only shows for Texas.
  var HOA = {
    steps: ['Read your HOA\'s landscaping rules first, and follow its steps for sending a request.', 'Send this plan before you start. Work done without approval may have to come out.', 'Add a photo or two of a yard you like that has these plants.', 'Include your city\'s water-wise planting guide, if it has one.'],
    src: [['Native Plant Society of Texas, working with your HOA', 'https://www.npsot.org/posts/tips-for-working-with-your-hoa/'], ['Save Tarrant Water, HOA guide', 'https://savetarrantwater.com/hoaguide/'], ['Texas Property Code 202.007', 'https://texas.public.law/statutes/tex._prop._code_section_202.007']]
  };
  // the same request, for a school, church or other shared place
  var GROUP = {
    steps: ['Ask who owns the land and who mows it. You may need a yes from both.', 'Get a name for each week of the first summer, when new plants need water and schools are out.', 'Ask where the sprinkler lines run, and call 811 at least two business days before you dig.', 'Keep plants off the paths. A wheelchair route needs a clear width of at least 36 inches.'],
    src: [['National Wildlife Federation, gardens at school', 'https://www.nwf.org/schoolyard'], ['U.S. Access Board, walking surfaces', 'https://www.access-board.gov/ada/chapter/ch04/']]
  };
  g.YardCare = { SRC: SRC, MONTHS: MONTHS, JOBS: JOBS, kind: kind, calendar: calendar, shift: shift, firstYear: firstYear, sources: sources, buy: buy, when: when, ASK: ASK, HOA: HOA, GROUP: GROUP };
})(typeof window !== 'undefined' ? window : globalThis);
