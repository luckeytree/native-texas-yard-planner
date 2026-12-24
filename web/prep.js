// How to turn what's growing now into a new bed: one method, dated steps, what to buy, and what can go wrong. Pure rules, no page access.
// Sources and the evidence behind each rule: research/bed-prep.json. "Hard" grasses regrow from bits of root or runner.
(function (g) {
  'use strict';
  var GRASS = { bermuda: 'Bermuda grass', augustine: 'St. Augustine', zoysia: 'Zoysia', fescue: 'Fescue', buffalo: 'Buffalograss', weeds: 'Weeds', bare: 'Bare dirt', unsure: 'Grass, not sure what kind' };
  var HOW = { cardboard: 'Cardboard and mulch', plastic: 'Clear plastic in summer', dig: 'Dig it out' };
  var HARD = { bermuda: 1, zoysia: 1, unsure: 1 }, WARM = { bermuda: 1, zoysia: 1, unsure: 1, augustine: 1 };
  var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var SRC = {
    npsot: ['Native Plant Society of Texas, starting a native garden', 'https://npsot.org/resources/start-a-native-garden'],
    yolo: ['University of California Extension, removing a lawn (PDF)', 'https://class.ucanr.edu/sites/default/files/2014-03/187332.pdf'],
    ipm: ['University of California, Bermuda grass', 'https://ipm.ucanr.edu/home-and-landscape/bermudagrass/'],
    austin: ['Austin Water, removing turf', 'https://www.austintexas.gov/water/water-wise-landscaping-rebate-faqs'],
    tamu: ['Texas A&M AgriLife, solarizing soil (PDF)', 'https://aggie-horticulture.tamu.edu/vegetable/files/2013/09/soil_solarization.pdf'],
    iowa: ['Iowa State Extension, killing grass for a new bed', 'https://yardandgarden.extension.iastate.edu/how-to/how-kill-grass-create-new-garden-bed'],
    rrc: ['Railroad Commission of Texas, call 811', 'https://rrc.texas.gov/news/081120-811-day'],
    seed: ['Native American Seed, turning a lawn native', 'https://seedsource.com/thunder-turf/'],
    duble: ['Texas Cooperative Extension, buffalograss', 'https://plantanswers.com/turf/publications/buffalo.html']
  };
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  // Months are counted from year 0, so December plus one is January of the next year.
  function name(n, now, full) { var y = Math.floor(n / 12); return MON[n % 12] + (full || y !== Math.floor(now / 12) ? ' ' + y : ''); }
  function nextOf(n, L) { while (L.indexOf(n % 12) < 0) n++; return n; }
  function clean(p) { return p && p.grass === 'none' ? { grass: 'none', how: '', start: 0 } : p && own(GRASS, p.grass) ? { grass: p.grass, how: own(HOW, p.how) ? p.how : '', start: typeof p.start === 'number' && p.start > 24000 && p.start < 26400 ? Math.floor(p.start) : 0 } : null; }
  // Our pick. Plastic needs strong summer sun; digging is the only quick one, and cuts tree roots.
  function pick(p, start, bed) {
    var m = start % 12, sunny = bed.sun == null || bed.sun >= 6;
    if (bed.seed) return WARM[p.grass] && sunny && !bed.shaded ? 'plastic' : 'dig'; // seed has to touch bare soil, so cardboard and chips would only be in the way
    if (WARM[p.grass] && m >= 3 && m <= 6 && sunny && !bed.shaded) return 'plastic'; // ready that fall; cardboard from spring takes until the next one
    if (WARM[p.grass]) return 'cardboard';
    if (p.grass === 'buffalo' && !bed.shaded) return 'dig';
    return !bed.shaded && (m === 8 || m === 9 || m === 1 || m === 2) ? 'dig' : 'cardboard'; // a planting season is close
  }
  // p: { grass, how, start (month number, 0 = now) }. bed: { area, w and h (feet), around, sun, shaded, seed (from turf.js, when it's for seed) }. now: month number.
  function plan(p, bed, now) {
    var start = Math.max(now, p.start || now), hard = HARD[p.grass], warm = WARM[p.grass], weeds = p.grass === 'weeds', S = [], buy = [], why = [], warn = [], src = [], ready, how = p.how || pick(p, start, bed), it = weeds ? 'weeds' : 'grass';
    var CALL = 'Do it at least two business days before you dig. It\'s free. They mark the utility lines, but usually not sprinkler lines, so find those yourself.';
    function step(n, m, title, text) { S.push({ when: name(n, now, m != null && m > n && Math.floor(m / 12) !== Math.floor(n / 12)) + (m != null && m > n ? ' to ' + name(m, now) : ''), title: title, text: text }); }
    function use() { for (var i = 0; i < arguments.length; i++) if (src.indexOf(arguments[i]) < 0) src.push(arguments[i]); }
    use('npsot');
    if (p.grass === 'bare') {
      how = 'none'; step(start, null, 'Rake it and wait', 'Rake the soil smooth, then wait two to four weeks. In warm weather, weed seeds will sprout. Hoe them off while they\'re small.'); ready = start + 1; use('iowa');
      why.push('There\'s no grass to kill, so you only need to clear the weeds that are waiting in the soil.');
    } else if (how === 'cardboard') {
      var layers = warm ? 4 : 1, deep = warm ? 5 : 3; ready = start + (warm ? 8 : 4);
      if (warm && (ready % 12 < 4 || ready % 12 > 9)) ready = nextOf(ready, [8]); // brown winter grass can still be alive, so nobody can check it until it should be green
      step(start, null, 'Mow low, then water', 'Mow as short as the mower goes and leave the clippings. Water the area well.');
      step(start, null, 'Lay the cardboard', 'Use plain brown boxes with the tape and staples off. ' + (layers > 1 ? 'Lay it four layers thick' : 'Lay it flat') + ' and overlap the edges at least 6 inches so no light gets in. Wet it so it stays put.');
      step(start, null, 'Cover it with wood chips', 'Spread them ' + deep + ' inches deep' + (deep > 3 ? '. Skip the compost, since it may help the grass grow.' : ', then water them in.') + (bed.shaded ? ' Keep the chips a few inches away from the tree trunk.' : ''));
      var winter = false; for (var w = start; w < ready; w++) if (w % 12 === 0) winter = true;
      step(start + 1, ready - 1, 'Leave it covered', (warm && winter ? 'The grass is asleep in winter, so the cardboard does most of its work in warm weather. ' : '') + 'If it hasn\'t rained, water enough to keep the cardboard damp. Fill thin spots, and pull anything that pokes through.');
      var sq = Math.ceil(bed.area * layers * 1.4 / 10) * 10, boxes = Math.ceil(sq / 24);
      buy.push(['Cardboard', 'about ' + sq.toLocaleString('en-US') + ' square feet' + (layers > 1 ? ', enough for four layers' : '') + '. That\'s about ' + boxes + (boxes === 1 ? ' large moving box' : ' large moving boxes') + ', opened flat'], ['Wood chips', deep, bed.area]); use('yolo'); if (!warm) use('iowa');
      why.push('You don\'t have to dig up the ' + (weeds ? 'weeds' : 'lawn') + ', and it works in sun or shade.');
      why.push(warm ? 'It\'s slow. The University of California says it may take six to eight months for grasses like this' + (ready - start > 8 ? ', and longer when it runs through a winter.' : '.') : 'It usually takes several months.');
    } else if (how === 'plastic') {
      var at = nextOf(start, [5, 6]), wk = warm ? 8 : 6; ready = at + 2;
      if (at > start) step(start, at - 1 > start ? at - 1 : null, 'Wait for June', 'Clear plastic only works in strong summer sun.');
      step(at, null, 'Mow low, then soak it', 'Mow as short as you can, rake off the clippings and sticks, and water until the soil is wet about a foot down. The wet soil carries the heat.');
      step(at, null, 'Call 811', CALL);
      step(at, null, 'Seal it under clear plastic', 'Use clear plastic, not black. Dig a trench 4 to 6 inches deep, 2 feet outside the bed all the way around. Stretch the plastic tight, lay its edges in the trench, and pack the soil back on top so no air gets out. Anything growing in those extra 2 feet will die too.');
      step(at, at + 1, 'Leave it ' + wk + ' weeks', 'Patch any holes with clear tape. Don\'t water on top of it.');
      step(ready, null, 'Take it off', 'Rake out the dead ' + it + ', but don\'t dig deeper than 3 inches, or you\'ll bring up new weed seeds.');
      buy.push(['Clear plastic', Math.ceil(bed.w + 6) + ' by ' + Math.ceil(bed.h + 6) + ' ft, 1.5 to 4 mil thick, marked UV treated or greenhouse plastic. Plain painter\'s plastic may fall apart before the ' + wk + ' weeks are up']); use('tamu', 'yolo', 'rrc'); if (hard) use('ipm');
      why.push('Summer sun cooks what\'s under the plastic, so you only dig around the edges.'); if (warm) warn.push('Sources disagree on whether plastic finishes off grass with deep roots. Plan on some coming back.');
      if (bed.sun != null && bed.sun < 6 || bed.shaded) warn.push('This spot may be too shady for plastic to get hot enough. Cardboard is a better bet here.');
      if (bed.shaded) warn.push('Digging the trench can cut the tree\'s roots.');
    } else {
      var go = hard ? nextOf(start, [3, 4, 5, 6, 7, 8]) : start; how = 'dig'; use('rrc', 'iowa');
      if (go > start) step(start, go - 1 > start ? go - 1 : null, 'Wait for it to green up', 'That\'s usually in April. Then you can see what\'s still alive as you dig.');
      step(go, null, 'Call 811', CALL);
      step(go, null, 'Slice off the ' + it, 'Dig when the soil is damp but not soggy. Cut about an inch under the ' + it + ' with a flat shovel' + (weeds ? '' : ' or a rented sod cutter') + ', and lift ' + (weeds ? 'them' : 'it') + ' off in strips.');
      if (hard) { step(go, null, 'Pull every root and runner', 'Go back with a fork and bag what you find. Don\'t till, because chopped pieces grow into new plants.'); step(go + 1, go + 2, 'Check every two weeks', 'Pull what comes back. Expect two or three rounds.'); use('austin', 'ipm'); } else if (p.grass === 'augustine') { step(go, null, 'Rake off the runners', 'Pieces left on top can root again.'); use('seed'); }
      ready = go + (hard ? 3 : 1); why.push(hard ? 'It\'s hard work, but you can see what you\'ve missed and pull it.' : p.grass === 'buffalo' ? 'Buffalograss has no deep runners, so digging gets rid of it.' : 'It\'s the quickest way to get to ' + (bed.seed ? 'sowing.' : 'planting.')); if (p.grass === 'buffalo') use('duble');
      if (bed.shaded) warn.push(bed.seed ? 'This area is under a tree, and digging can cut its roots. Cardboard is safer, or make it a bed with shade plants instead.' : 'This bed is under a tree. Digging can cut its roots, so cardboard is safer here.');
    }
    if (p.grass === 'buffalo') warn.push('Buffalograss is a Texas native. You may want to keep it.');
    if (weeds) warn.push('If the weeds are mostly grass, or they come back after you pull them, choose "' + GRASS.unsure + '" instead. That plan is tougher.');
    if (hard) { warn.push('This kind of grass often comes back. Pull new shoots as soon as you see them, and keep checking for at least the first year.'); if (p.grass === 'unsure') why.push('We planned for the toughest kind, since you\'re not sure what it is.'); }
    if (warm) {
      step(ready, null, 'Edge the bed', bed.shaded ? 'Set stones or bricks along the lawn side instead of digging, since a trench can cut the tree\'s roots. Trim any runners that cross them.' : (how === 'cardboard' ? 'Call 811 before you dig. It\'s free. Then cut' : 'Cut') + ' a trench 6 inches deep along the lawn side, or set edging that deep.' + ' Trim any runners that cross it.');
      buy.push(['Edging', 'up to ' + Math.round(bed.around) + ' ft. Skip it ' + (bed.shaded ? '' : 'if you cut a trench, or ') + 'where the bed meets the house or a walk']); use('austin'); if (how === 'cardboard' && !bed.shaded) use('rrc');
    }
    var sow = bed.seed; if (sow) return seeded();
    var plant = nextOf(ready, [8, 9, 10, 2, 3]), fall = plant % 12 >= 8, covered = how === 'cardboard';
    if (plant - ready > 1 && !covered) step(ready, plant - 1, 'Cover the soil', 'Spread 2 to 4 inches of mulch so weeds don\'t move in while you wait. Pull any that do.');
    if (covered) step(plant, null, 'Check that it\'s dead', 'Pull back the chips in a few spots and lift the cardboard. If you see green or firm white runners, cover it again and wait.');
    step(plant, plant - plant % 12 + (fall ? 10 : 3), 'Plant', (covered ? 'Rake the chips aside, cut a hole in the cardboard for each plant, and plant in the soil. ' : '') + 'Put 1 to 2 inches of ' + (covered ? 'chips back' : 'mulch') + ' around each plant. ' + (fall ? 'Fall is the best time, because roots can grow before summer.' : 'Spring works too, but finish before it gets hot.') + ' Water deeply once or twice a week for the first year, most of all in dry spells.');
    return done(plant);
    function done(at) { return { how: how, steps: S, buy: buy, why: why, warn: warn, src: src.map(function (k) { return SRC[k]; }), plant: at, ready: ready, when: name(at, now) }; }
    function seeded() {
      var at = nextOf(ready, sow.months), best = sow.best ? nextOf(ready, sow.best) : at, end = at - at % 12 + (sow.best && at === best ? sow.best[sow.best.length - 1] : sow.last);
      if (at - ready > 1) step(ready, at - 1, 'Keep it clear', how === 'cardboard' ? 'Leave the cardboard and chips on until it\'s time to sow.' : 'Cover the soil with 2 to 4 inches of mulch so weeds don\'t move in while you wait.');
      if (how === 'cardboard') step(at, null, 'Take it all off', 'Rake up the chips and lift off what\'s left of the cardboard. If you see green or firm white runners underneath, cover it again and wait.');
      step(at, null, 'Get the soil ready', (at - ready > 1 && how !== 'cardboard' ? 'Rake off the mulch and pull any weeds. ' : '') + sow.ready);
      step(at, end, 'Sow the seed', sow.sow + (sow.best && at !== best ? ' April and May are the best months, but July and August work if you can water.' : ''));
      step(at, Math.min(end + 1, at + 2), 'Keep it damp', sow.water);
      if (warm) warn.push('Clear every bit of the old grass first. Once your seed is up, it\'s hard to pull one grass out of another.');
      var area = function (t) { return typeof t === 'string' ? t.replace(/\bthe bed\b/g, 'the area') : t; };
      S.forEach(function (s) { s.title = area(s.title); s.text = area(s.text); }); buy = buy.map(function (b) { return b.map(area); });
      return done(at);
    }
  }
  g.YardPrep = { plan: plan, pick: pick, clean: clean, name: name, GRASS: GRASS, HOW: HOW, HARD: HARD, WARM: WARM, MON: MON };
})(typeof window !== 'undefined' ? window : globalThis);
