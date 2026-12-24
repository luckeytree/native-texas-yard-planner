// What to do about a wet spot, a slope or shallow rock in one bed. Pure rules, no page access. Evidence: research/ground/guidance.json.
(function (g) {
  'use strict';
  var WET = { no: 'No, it drains', hours: 'Yes, for a few hours', days: 'Yes, for a day or more' }, SLOPE = { flat: 'Flat, or close to it', gentle: 'Gentle, easy to mow', steep: 'Steep, hard to mow' };
  var SRC = {
    rain: ['Texas Community Watershed Partners, rain gardens (PDF)', 'https://tcwp.tamu.edu/wp-content/uploads/sites/3/2015/11/Rain-Gardens-A-Homeowners-Guide-FINAL.pdf'],
    agri: ['Texas A&M AgriLife, rain gardens (PDF)', 'https://cibolo.tamu.edu/wp-content/uploads/sites/10/2025/06/Raingarden-1.pdf'],
    grade: ['Building America, sloping soil away from the house', 'https://basc.pnnl.gov/resource-guides/final-grade-slopes-away-foundation'],
    clay: ['Civil engineers\' guide to swelling clay (PDF)', 'https://geoinstitute.org/sites/default/files/inline-files/LivingWithShrinkSwellSoils_updated.pdf'],
    mix: ['University of Kentucky Extension, adding soil (PDF)', 'https://publications.ca.uky.edu/sites/publications.ca.uky.edu/files/agr203.pdf'],
    law: ['Texas State Law Library, water and neighbors', 'https://guides.sll.texas.gov/neighbor-law/water-damage'],
    roots: ['Iowa State Extension, soil over tree roots', 'https://yardandgarden.extension.iastate.edu/how-to/preventing-grade-change-damage-trees'],
    grayson: ['Grayson County Master Gardeners, erosion (PDF)', 'https://txmg.org/grayson/files/2020/03/Homeowners-Guide-to-Erosion-Control-2020a.pdf'],
    slope: ['Iowa State Extension, gardening on slopes', 'https://yardandgarden.extension.iastate.edu/how-to/gardening-slopes-and-hillsides'],
    steep: ['NC State Extension, erosion control', 'https://burke.ces.ncsu.edu/2024/07/erosion-control-for-the-homeowner/'],
    test: ['Iowa State Extension, improving drainage', 'https://yardandgarden.extension.iastate.edu/how-to/testing-and-improving-soil-drainage'],
    stem: ['Oklahoma State Extension, soil against trunks', 'https://extension.okstate.edu/fact-sheets/site-disturbance-and-tree-decline.html'],
    dig: ['Railroad Commission of Texas, call 811', 'https://rrc.texas.gov/news/081120-811-day'],
    raised: ['AgriLife Today, raised beds', 'https://agrilifetoday.tamu.edu/2021/03/09/basics-of-raised-garden-beds/']
  };
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  function clean(w) { // { wet, slope, fix: '' | 'fill', dip: inches }
    if (!w || typeof w !== 'object') return null; var o = {};
    if (own(WET, w.wet)) o.wet = w.wet; if (own(SLOPE, w.slope)) o.slope = w.slope; if (w.fix === 'fill') o.fix = 'fill'; if (typeof w.dip === 'number' && w.dip >= 1 && w.dip <= 24) o.dip = w.dip;
    return o.wet || o.slope ? o : null;
  }
  function soggy(w) { return !!w && w.wet === 'days' && w.fix !== 'fill'; } // plants have to live with the water
  var DIG = 'Call 811 at least two business days before you dig. It\'s free, and they mark the utility lines.';
  var LEAK = 'Is it wet even when it hasn\'t rained? Check your sprinklers for a leak. If they\'re fine, have a plumber check your water and sewer lines.';
  var SPOUT = 'Watch where the water comes from in the next rain. If it\'s a downspout, run it past the bed, at least 3 feet from the house, to a spot that drains and isn\'t toward a neighbor. That may be all you need.';
  // bed: { area, house (feet from the nearest wall, or null when none is drawn), under (is it under a tree) }. rock: inches down, or null.
  function plan(w, bed, rock) {
    var R = [], src = []; w = w || {};
    function part(title, L, warn) { R.push({ title: title, lines: L.filter(Boolean), warn: warn || '', list: /^How to fill/.test(title) ? 'ol' : 'ul' }); }
    function use() { for (var i = 0; i < arguments.length; i++) if (src.indexOf(arguments[i]) < 0) src.push(arguments[i]); }
    var near = bed.house != null && bed.house < 10, lost = bed.house == null, buy = null;
    if (w.wet === 'days' && w.fix === 'fill' && bed.under) {
      use('roots'); part('Don\'t fill this one', ['This bed is under a tree. As little as 2 inches of clay over its roots can do lasting harm.', LEAK, 'If it\'s only rain, grow plants that like it wet here instead, or move the bed.']);
    } else if (w.wet === 'days' && w.fix === 'fill') {
      buy = { depth: w.dip || 4, guess: !w.dip, cuft: bed.area * (w.dip || 4) / 12 * 0.6 }; // our estimate: a bowl holds about half of area times depth, plus some for settling
      use('grade', 'mix', 'law', 'clay', 'roots', 'stem', 'dig');
      part('How to fill it in', [LEAK, SPOUT,
        'Decide where the water will go instead. It has to have somewhere to drain.', DIG,
        'Use soil like what\'s already there. Mix the first 2 inches into the ground, then add the rest.',
        'Don\'t add soil over tree roots, and never pile it against a trunk. As little as 2 inches of clay can do lasting harm.',
        'Shape it so the ground falls away from the house, at least half an inch for every foot, for 10 feet.',
        near || lost ? 'Next to the house, use clay soil, not sandy soil, and pack it down. Keep it several inches below the top of the foundation. If you don\'t have 10 feet to slope, you\'ll need a drain or a shallow ditch to carry the water away.' : '',
        'Wait for a good rain and check it again before you plant.'],
      'In Texas, you can be liable if you send water onto a neighbor\'s land and it does damage. If you\'d need to move water toward their yard or your foundation, ask a drainage professional first.');
    } else if (w.wet === 'days') {
      use('rain', 'agri', 'clay'); if (!bed.under) use('test', 'dig');
      part('How to work with it', [LEAK, SPOUT, 'Put the plants that like water most in the lowest part.', 'Wet after rain isn\'t wet all summer. Some of these plants can\'t dry out, so plan to water them in dry spells.', 'Water should be gone within two days. If it isn\'t, fix the drainage. Mosquitoes can grow from egg to adult in as little as 7 days of standing water.',
        bed.under ? '' : DIG, bed.under ? '' : 'Mix compost into the top 6 inches before you plant. Don\'t use sand.', lost ? 'Keep standing water at least 10 feet from the house. If this bed is closer than that, fix the drainage instead.' : ''], // no digging in over tree roots
        near ? 'This bed is close to the house. Standing water should be at least 10 feet from the foundation, so fixing the drainage is safer here.' : '');
      if (near) use('grade');
    } else if (w.wet === 'hours') part('Water that comes and goes', ['A few hours is fine for many plants. We\'ll leave out the ones that need ground that drains fast.'], near ? 'If the water sits against the house, fix that first.' : '');
    if (w.slope === 'steep') { use('grayson', 'slope', 'steep', 'clay'); part('Planting a steep slope', ['Don\'t clear it all at once. Bare soil washes away.', 'Mix plants with deep roots and plants with wide ones. Together they hold the soil.', 'Cover bare spots with shredded bark, or pin down a blanket made of jute or coconut fiber. The blanket rots away on its own.', 'The top dries out faster than the bottom. Water a little at a time, so it soaks in and doesn\'t run off.'], 'On a very steep slope, or where water runs fast, plants may not be enough. It may need terraces or a drain.'); }
    else if (w.slope === 'gentle') { use('slope'); part('Planting a gentle slope', ['Mulch right after you plant, so rain doesn\'t carry the soil off. Shredded bark stays put better than chips.', 'The top dries out faster than the bottom.']); }
    if (rock != null && rock <= 24) { use('raised', 'dig'); part('Rock may be close', ['The soil survey says there can be rock as little as ' + rock + ' inches down around here. Dig a test hole before you buy anything. ' + DIG, 'If there\'s hardly any soil over the rock, build a raised bed 18 to 24 inches deep. If roots can still grow down into the ground, 8 to 10 inches is enough. Trees need more room than that.']); }
    return { parts: R, buy: buy, src: src.map(function (k) { return SRC[k]; }) };
  }
  function sig(w) { return w ? [w.wet || '', w.slope || '', w.fix || ''].join('/') : '//'; } // what a mix was picked for
  // Why a plant would struggle with this bed's water, slope or rock. Empty when it's fine.
  function doubts(p, w, rock) {
    var L = [], wet = w && w.wet, t = p.wet || 'unknown';
    if (soggy(w)) { if (t !== 'likes' && t !== 'takes') L.push(t === 'unknown' ? 'we don\'t know if it can take a wet spot' : t === 'short' ? 'it may not take water that sits for days' : 'it can\'t take water that sits for days'); }
    else if (wet === 'hours' && !(w.fix === 'fill')) { if (t === 'no') L.push('it needs ground that drains'); if (p.thirsty) L.push('it needs ground that stays moist'); }
    else if (p.thirsty) L.push('it needs ground that stays moist');
    if (rock != null && rock <= 18 && p.thin === 'no') L.push('rock may be too close to the surface');
    return L;
  }
  function score(p, w) { return (soggy(w) ? (p.wet === 'likes' ? 2 : 0) : 0) + (w && w.slope === 'steep' ? (p.holds === 'holds' ? 2.5 : p.holds === 'ok' ? 0.5 : 0) : 0); }
  g.YardGround = { plan: plan, doubts: doubts, score: score, clean: clean, soggy: soggy, sig: sig, WET: WET, SLOPE: SLOPE };
})(typeof window !== 'undefined' ? window : globalThis);
