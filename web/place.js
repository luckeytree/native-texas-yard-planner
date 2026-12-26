// Where the yard is, and what that means for plants: hardiness zone, frost dates, rain, native region, soil. United States only.
// Every lookup is a public service that a browser can ask directly. Each part can fail alone, and the page says which.
(function (g) {
  'use strict';
  var DAY = 864e5, MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var STATES = 'AL Alabama,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,DC District of Columbia,FL Florida,GA Georgia,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming'.split(',').reduce(function (o, s) { o[s.slice(0, 2)] = s.slice(3); return o; }, {});
  // The Texas line, in hundredths of a degree north and west (US Census Bureau, simplified to about a mile)
  var LINE = '3408,9842 3416,9837 3411,9817 3415,9811 3412,9809 3407,9812 3404,9808 3403,9811 3399,9803 3401,9797 3394,9795 3390,9798 3385,9787 3399,9767 3395,9759 3390,9758 3391,9746 3384,9746 3382,9743 3382,9737 3389,9731 3386,9726 3392,9721 3385,9717 3382,9720 3376,9719 3372,9713 3382,9705 3385,9709 3384,9704 3389,9698 3395,9699 3396,9692 3386,9687 3387,9679 3382,9676 3384,9670 3392,9666 3389,9659 3384,9663 3382,9653 3377,9650 3378,9642 3369,9635 3377,9629 3376,9619 3384,9615 3384,9602 3388,9593 3383,9583 3386,9582 3385,9576 3389,9575 3390,9563 3394,9559 3393,9555 3388,9554 3390,9551 3387,9544 3389,9533 3387,9529 3396,9522 3393,9512 3390,9512 3392,9508 3388,9509 3392,9507 3386,9505 3386,9497 3381,9495 3383,9492 3379,9492 3374,9486 3373,9482 3377,9482 3373,9480 3376,9476 3374,9479 3371,9475 3373,9473 3369,9474 3372,9473 3370,9470 3369,9472 3370,9464 3367,9467 3366,9465 3368,9462 3366,9460 3369,9459 3367,9456 3365,9459 3366,9455 3363,9457 3364,9452 3362,9453 3364,9445 3360,9447 3358,9438 3355,9439 3354,9435 3357,9434 3355,9431 3359,9424 3356,9425 3359,9418 3355,9413 3358,9407 3355,9407 3355,9404 3199,9404 3189,9393 3190,9390 3181,9387 3178,9382 3175,9384 3170,9379 3167,9383 3159,9383 3153,9379 3151,9371 3147,9375 3146,9370 3141,9370 3137,9364 3131,9369 3127,9362 3117,9359 3118,9353 3109,9356 3103,9351 3100,9358 3096,9353 3088,9357 3082,9355 3064,9368 3059,9368 3054,9374 3052,9371 3044,9370 3039,9376 3033,9377 3029,9370 3021,9372 3014,9369 3009,9373 3006,9370 3007,9372 2988,9384 2981,9393 2960,9381 2963,9403 2940,9463 2938,9465 2934,9462 2929,9465 2907,9509 2901,9511 2883,9533 2842,9624 2829,9638 2808,9675 2788,9696 2780,9698 2775,9705 2750,9720 2728,9729 2711,9732 2683,9730 2625,9713 2596,9709 2596,9729 2594,9728 2591,9737 2584,9737 2584,9741 2593,9758 2604,9766 2603,9776 2607,9786 2607,9803 2604,9804 2604,9808 2607,9808 2605,9815 2608,9818 2605,9819 2610,9829 2612,9827 2610,9831 2617,9834 2616,9839 2622,9844 2620,9848 2625,9856 2622,9856 2626,9858 2624,9867 2637,9881 2635,9890 2639,9893 2637,9894 2640,9897 2640,9909 2650,9910 2654,9917 2684,9927 2688,9933 2692,9932 2694,9939 2698,9938 2702,9945 2725,9944 2726,9949 2730,9949 2732,9954 2734,9950 2748,9948 2750,9953 2757,9951 2764,9960 2766,9971 2777,9981 2776,9984 2780,9988 2790,9989 2794,9994 2798,9993 2799,9999 2814,10008 2819,10021 2828,10029 2848,10037 2850,10033 2851,10039 2859,10040 2866,10050 2881,10054 2890,10060 2891,10064 2910,10068 2917,10077 2926,10081 2937,10101 2946,10106 2952,10125 2962,10125 2958,10131 2965,10130 2965,10136 2975,10142 2977,10140 2975,10145 2979,10146 2976,10154 2981,10154 2975,10164 2978,10181 2981,10182 2978,10193 2982,10198 2979,10207 2988,10232 2976,10239 2979,10249 2974,10255 2977,10257 2973,10263 2974,10267 2952,10281 2940,10281 2935,10288 2926,10291 2922,10287 2922,10291 2917,10295 2918,10300 2910,10303 2906,10310 2898,10312 2898,10329 2904,10333 2902,10339 2916,10355 2918,10372 2922,10378 2927,10378 2932,10404 2939,10417 2948,10421 2952,10434 2963,10451 2993,10468 3023,10471 3033,10481 3038,10482 3039,10486 3060,10492 3061,10497 3069,10501 3078,10522 3081,10522 3079,10526 3083,10529 3081,10532 3085,10540 3089,10540 3099,10556 3108,10560 3117,10577 3129,10587 3132,10594 3136,10595 3147,10621 3173,10638 3175,10649 3190,10665 3192,10661 3198,10664 3200,10662 3200,10306 3650,10304 3650,10000 3456,10000 3457,9992 3438,9969 3437,9960 3442,9957 3437,9941 3444,9940 3446,9936 3434,9921 3421,9919 3422,9899 3412,9876 3416,9860 3406,9849'.split(' ').map(function (p) { p = p.split(','); return [p[0] / 100, -p[1] / 100]; });
  function inTexas(lat, lon) {
    var c = false; LINE.forEach(function (a, i) { var b = LINE[(i + 1) % LINE.length]; if ((a[0] > lat) !== (b[0] > lat) && lon < (b[1] - a[1]) * (lat - a[0]) / (b[0] - a[0]) + a[1]) c = !c; }); return c;
  }
  // The region map draws one shape across several states and names only one of them, so Houston comes back as Louisiana. The soil survey's area code (TX201) has the real state; the line above fills in when the survey doesn't answer.
  function stateOf(at, survey, map) { return own(STATES, survey) ? survey : inTexas(at[0], at[1]) ? 'TX' : map === 'TX' ? '' : map || ''; }
  function own(o, k) { return Object.prototype.hasOwnProperty.call(o, k); }
  var SOILS = { clay: 'Clay', loam: 'Loam', sand: 'Sand' };

  function timed(url, ms, opt) { var c = new AbortController(), t = setTimeout(function () { c.abort(); }, ms); return fetch(url, Object.assign({ signal: c.signal }, opt)).then(function (r) { if (!r.ok) throw new Error('status ' + r.status); return r.json(); }).finally(function () { clearTimeout(t); }); }
  function mid(L) { L = L.slice().sort(function (a, b) { return a - b; }); var n = L.length, h = n >> 1; return n % 2 ? L[h] : (L[h - 1] + L[h]) / 2; }

  // The Census Bureau's address search only answers by running a script, so it runs in a frame that can't reach this page.
  function census(text) {
    return new Promise(function (ok, no) {
      var f = document.createElement('iframe'), t = setTimeout(function () { end(); no(new Error('slow')); }, 15000);
      function end() { clearTimeout(t); removeEventListener('message', got); f.remove(); }
      function got(e) { if (e.source !== f.contentWindow) return; end(); try { ok(readCensus(JSON.parse(e.data))); } catch (x) { no(x); } }
      addEventListener('message', got); f.hidden = true; f.title = 'Address search'; f.setAttribute('sandbox', 'allow-scripts');
      f.srcdoc = '<script>function cb(d){parent.postMessage(JSON.stringify(d),"*")}<\/script><script src="https://geocoding.geo.census.gov/geocoder/locations/onelineaddress?benchmark=Public_AR_Current&format=jsonp&callback=cb&address=' + encodeURIComponent(text).replace(/'/g, '%27') + '" onerror="parent.postMessage(\'null\',\'*\')"><\/script>';
      document.body.appendChild(f);
    });
  }
  function readCensus(d) {
    var m = d && d.result && d.result.addressMatches && d.result.addressMatches[0]; if (!m) return null;
    var c = m.coordinates, a = m.addressComponents || {}, lat = +c.y, lon = +c.x; if (!isFinite(lat) || !isFinite(lon)) return null;
    return { lat: lat, lon: lon, zip: /^\d{5}$/.test(a.zip) ? a.zip : '', label: String(m.matchedAddress || '').slice(0, 120), near: false };
  }
  function osm(text) {
    return timed('https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&addressdetails=1&countrycodes=us&q=' + encodeURIComponent(text), 15000).then(function (L) {
      var m = L[0]; if (!m) return null; var a = m.address || {};
      return { lat: +m.lat, lon: +m.lon, zip: (String(a.postcode || '').match(/^\d{5}/) || [''])[0], label: String(m.display_name || '').slice(0, 120), near: !!a.house_number, credit: 'OpenStreetMap' };
    });
  }
  // An address or "lat, lon" to a spot. near is false when only a street or town was found.
  async function find(text) {
    var ll = g.YardMath.parseLL(text); if (ll) return { lat: ll.lat, lon: ll.lon, zip: '', label: '', near: true };
    // OpenStreetMap knows the exact building for some addresses. The Census knows nearly all of them, but only to the street.
    var got = await Promise.allSettled([osm(text), census(text)]), a = got[0].value || null, b = got[1].value || null;
    if (got[0].status === 'rejected' && got[1].status === 'rejected') throw new Error('down');
    if (a && a.near) { if (!a.zip && b) a.zip = b.zip; return a; }
    // Both can be a block off, so in Texas ask the state's list of address points for this exact house.
    var hit = b || a, dot = null;
    if (hit ? hit.lat > 25.8 && hit.lat < 36.6 && hit.lon > -106.7 && hit.lon < -93.5 : /\b(tx|texas)\b|\b7[5-9]\d{3}\s*$/i.test(text)) {
      dot = await exact(text, hit).catch(function () { return null; });
      if (!dot && hit && !b) dot = await exact(text, null).catch(function () { return null; }); // only a town or a road came back, and the house can be miles from its middle
    }
    return dot || hit;
  }
  // ---------- the exact house, from Texas's statewide address points (TxGIO, CC0) ----------
  var KINDS = { STREET: 'ST', DRIVE: 'DR', LANE: 'LN', ROAD: 'RD', AVENUE: 'AVE', AV: 'AVE', COURT: 'CT', BOULEVARD: 'BLVD', CIRCLE: 'CIR', TRAIL: 'TRL', PLACE: 'PL', PARKWAY: 'PKWY', TERRACE: 'TER', COVE: 'CV', HIGHWAY: 'HWY', NORTH: 'N', SOUTH: 'S', EAST: 'E', WEST: 'W' };
  function words(t) { return (String(t || '').toUpperCase().match(/[A-Z0-9]+/g) || []).map(function (w) { return own(KINDS, w) ? KINDS[w] : w; }); }
  // Country roads go by a number, and every county writes them its own way: County Rd 12, CR 12, C R 12, AB COUNTY ROAD 12.
  var ROADS = [['CR', '(?:COUNTY|CNTY|CO) ?R(?:OA)?D|[A-Z]{0,2}CR|C R'], ['PR', '(?:PRIVATE|PVT) ?R(?:OA)?D|PR|P R'], ['FM', '(?:FARM|RANCH) TO MARKET(?: R(?:OA)?D)?|RANCH R(?:OA)?D|(?:FM|F M|RM|RR)(?: R(?:OA)?D)?'], ['HWY', '(?:HIGHWAY|HWY)|SH|US|U S'], ['I', 'INTERSTATE(?: (?:HIGHWAY|HWY))?|IH|I'], ['LOOP', 'LOOP'], ['SPUR', 'SPUR']].map(function (r) { return [r[0], new RegExp('\\b(?:' + r[1] + ') (\\d{1,4}[A-Z]?)\\b')]; });
  function road(text) {
    var t = ' ' + (String(text || '').toUpperCase().match(/[A-Z0-9]+/g) || []).join(' '), i, m;
    for (i = 0; i < ROADS.length; i++) if ((m = t.match(ROADS[i][1]))) return { kind: ROADS[i][0], num: m[1].replace(/^0+(?=\d)/, ''), rest: t.slice(m.index + m[0].length).trim() };
    return null;
  }
  // True when the text is only a number and a street. Without a town, the search can land in another one.
  function noTown(text) {
    if (/,|\b\d{5}(-\d{4})?\s*$|^\s*-?\d+\.\d/.test(text) || !/^\s*\d+\s+\S/.test(text)) return false;
    var r = road(text.replace(/^\s*\d+/, '')); if (r) return !r.rest.replace(/\b(N|S|E|W|NORTH|SOUTH|EAST|WEST)\b/g, '').trim();
    var W = words(text), last = -1; W.forEach(function (w, i) { if (i > 1 && /^(ST|DR|LN|RD|AVE|CT|BLVD|CIR|TRL|PL|PKWY|TER|CV|WAY|LOOP|RUN|PATH|PASS|XING|SQ)$/.test(w)) last = i; });
    return last > 0 && W.slice(last + 1).every(function (w) { return /^(N|S|E|W|NE|NW|SE|SW)$/.test(w); });
  }
  // The point whose street is the one typed. Close to the rough spot wins, but the wrong kind of street (Oak Dr for Oak Ln) or the wrong side of town (N for S) costs a mile.
  function choose(L, text, spot) {
    var W = words(text).slice(1), best = null, low = Infinity, R = road(String(text).replace(/^\s*\d+/, '')), zip = (String(text).match(/\s(\d{5})(?:-\d{4})?\s*$/) || [])[1];
    L.forEach(function (f) {
      var a = f.attributes || {}, g = f.geometry, N = words(a.st_name); if (!g || !isFinite(g.x) || !isFinite(g.y) || !N.length) return;
      var q = R && road((a.st_pretyp || '') + ' ' + a.st_name); if (R ? !q || q.num !== R.num || (q.kind !== R.kind && /CR|PR/.test(q.kind + R.kind)) : N.some(function (w) { return W.indexOf(w) < 0; })) return;
      var town = words(a.post_comm), far = spot ? Math.hypot((g.y - spot.lat) * 69, (g.x - spot.lon) * 58) : (town.length && town.every(function (w) { return W.indexOf(w) >= 0; })) || (zip && String(a.post_code || '').slice(0, 5) === zip) ? 0 : Infinity; if (R && q.kind !== R.kind) far += 1;
      [a.st_postyp, R ? '' : a.st_predir].forEach(function (k) { if (k && W.indexOf(words(k)[0]) < 0) far += 1; }); if (far < low) { low = far; best = f; }
    });
    return best && { lat: best.geometry.y, lon: best.geometry.x, zip: /^\d{5}/.test(best.attributes.post_code || '') ? best.attributes.post_code.slice(0, 5) : spot && spot.zip || '', label: String(best.attributes.full_addr || '').slice(0, 120), near: true };
  }
  function exact(text, spot) {
    var r, n = text.trim().match(/^(\d{1,6})\s+(.+)/); if (!n) return Promise.resolve(null);
    var q = { outFields: 'full_addr,st_name,st_pretyp,st_postyp,st_predir,post_comm,post_code', outSR: '4326', resultRecordCount: '300', f: 'json', where: "add_number='" + n[1] + "'" };
    if (spot) Object.assign(q, { geometry: spot.lon + ',' + spot.lat, geometryType: 'esriGeometryPoint', inSR: '4326', spatialRel: 'esriSpatialRelIntersects', distance: '2500', units: 'esriSRUnit_Meter' });
    else if ((r = road(n[2]))) q.where += " AND (st_name IN ('" + r.num + "','" + r.num.padStart(4, '0') + "') OR st_name LIKE '% " + r.num + "')"; // a house number and a road number together are rare enough to ask the whole state
    else { var w = words(n[2]).filter(function (t) { return !/^(N|S|E|W|NE|NW|SE|SW)$/.test(t); })[0]; if (!w) return Promise.resolve(null); q.where += " AND UPPER(st_name) LIKE '" + w + "%'"; } // words() leaves only letters and digits
    return timed('https://feature.geographic.texas.gov/arcgis/rest/services/Address_Points/stratmap_address_points_48_most_recent/MapServer/0/query?' + new URLSearchParams(q), spot ? 9000 : 20000).then(function (d) { return choose(d.features || [], text, spot); });
  }

  // ---------- frost and rain, from 20 years of daily weather (PRISM, through the Applied Climate Information System) ----------
  function span(now) { var y = now.getFullYear() - (now.getMonth() < 6 ? 1 : 0); return [(y - 20) + '-07-01', y + '-06-30']; }
  function climate(rows) { // rows: [date, low in F, rain in inches], July to June
    var W = {}, R = {}, n = 0;
    rows.forEach(function (r) {
      var y = +r[0].slice(0, 4), m = +r[0].slice(5, 7), w = m >= 7 ? y : y - 1, low = +r[1], rain = +r[2];
      if (low > -90) { n++; var q = W[w] = W[w] || { min: 999, first: null, last: null }, d = Math.round((Date.parse(r[0]) - Date.parse(w + '-07-01')) / DAY); q.min = Math.min(q.min, low); if (low <= 32) { if (q.first == null) q.first = d; q.last = d; } }
      if (rain >= 0) R[w] = (R[w] || 0) + rain;
    });
    var L = Object.keys(W).map(function (k) { return W[k]; }); if (L.length < 10 || n < 3000) return null;
    var F = L.filter(function (q) { return q.first != null; }), rains = Object.keys(R).map(function (k) { return R[k]; });
    var out = { low: L.reduce(function (a, q) { return a + q.min; }, 0) / L.length, rain: Math.round(rains.reduce(function (a, b) { return a + b; }, 0) / rains.length), first: null, last: null };
    if (F.length >= L.length / 2) { // days after July 1: usual, and what 9 winters in 10 beat
      var a = F.map(function (q) { return q.first; }).sort(function (x, y) { return x - y; }), b = F.map(function (q) { return q.last; }).sort(function (x, y) { return x - y; }), k = Math.floor(F.length / 10);
      out.first = Math.round(mid(a)); out.early = a[k]; out.last = Math.round(mid(b)); out.late = b[b.length - 1 - k];
    }
    return out;
  }
  function zoneFor(low) { var z = Math.max(1, Math.min(13.5, Math.floor((low + 60) / 5) / 2 + 1)); return Math.floor(z) + (z % 1 ? 'b' : 'a'); }
  function dayName(n) { var d = new Date(Date.UTC(2025, 6, 1) + n * DAY); return MON[d.getUTCMonth()] + ' ' + d.getUTCDate(); }

  // ---------- soil, from the national soil survey ----------
  function soil(rows) { // rows from SDA, biggest share first, top layer first
    var r = rows.find(function (q) { return q.clay != null && q.sand != null; }); if (!r) return null;
    var clay = +r.clay, sand = +r.sand, ph = r.ph == null ? null : +r.ph, k = clay >= 35 ? 'clay' : sand >= 70 && clay < 15 ? 'sand' : 'loam';
    return { kind: k, word: clay >= 40 ? 'heavy clay' : clay >= 35 ? 'clay' : clay >= 27 ? 'clay loam' : k === 'sand' ? 'sandy soil' : sand >= 52 ? 'sandy loam' : 'loam', name: String(r.name || '').slice(0, 60), ph: ph, drain: String(r.drain || '').slice(0, 40).toLowerCase(), city: rows.some(function (q) { return /urban/i.test(q.name || ''); }), sand: sand, clay: clay };
  }
  // The lie of the land around a yard: percent slope, inches to rock, how often it floods, and how much the clay swells. Any of them can be missing.
  var FLOODS = ['none', 'very rare', 'rare', 'occasional', 'frequent', 'very frequent'];
  function land(rows) {
    var real = rows.filter(function (q) { return !/urban|water|pits|unnamed/i.test(q.name || ''); }), first = real.find(function (q) { return q.slope != null; }), any = rows[0]; if (!any) return null;
    var has = function (v) { return v != null && v !== '' && isFinite(v); }, l = {}, near = first ? real.filter(function (q) { return q.name === first.name && has(q.swell) && +(q.top || 0) < 100; }) : [];
    if (first && has(first.slope)) l.slope = Math.round(+first.slope * 10) / 10; if (has(any.rock)) l.rock = Math.round(+any.rock / 2.54);
    var f = String(any.flood || '').toLowerCase(); if (FLOODS.indexOf(f) >= 0) l.flood = f; if (has(any.pond)) l.pond = +any.pond; if (near.length) l.swell = Math.max.apply(null, near.map(function (q) { return +q.swell; }));
    return Object.keys(l).length ? l : null;
  }
  // Only what would change what someone does. [label, text] pairs.
  function landText(l) {
    var L = []; if (!l) return L;
    if (l.slope != null) L.push(['Slope', l.slope < 2 ? 'mostly flat' : (l.slope < 5 ? 'gentle' : l.slope < 10 ? 'gentle to steep' : l.slope < 20 ? 'steep' : 'very steep') + ', about ' + Math.round(l.slope) + ' ft down for every 100 ft across']);
    if (l.rock != null && l.rock <= 40) L.push(['Rock', 'as little as ' + l.rock + ' inches down']);
    if (l.flood && FLOODS.indexOf(l.flood) >= 2) L.push(['Flooding', { rare: 'rare, but possible', occasional: 'happens now and then', frequent: 'happens often', 'very frequent': 'happens very often' }[l.flood]]);
    if (l.pond >= 15) L.push(['Standing water', 'likely in low spots']);
    if (l.swell >= 6) L.push(['Clay', 'swells when it\'s wet and shrinks when it\'s dry' + (l.swell >= 9 ? ', more than most' : '')]);
    return L;
  }
  function soilText(s) {
    var d = /very poorly|^poorly|somewhat poorly/.test(s.drain) ? 'It drains slowly.' : /excessively/.test(s.drain) ? 'Water runs through it fast.' : '';
    if (!d && s.kind === 'clay') d = 'Clay soaks up water slowly and holds it.';
    return 'Likely ' + s.word + (s.ph == null ? '' : s.ph >= 7.4 ? ', on the alkaline side' : s.ph < 6 ? ', on the acidic side' : '') + '. ' + d;
  }
  var SQL = 'SELECT c.compname, c.comppct_r, c.drainagecl, h.claytotal_r, h.sandtotal_r, h.ph1to1h2o_r, c.slope_r, h.lep_r, h.hzdept_r, a.brockdepmin, a.flodfreqdcd, a.pondfreqprs, l.areasymbol FROM component c LEFT JOIN muaggatt a ON a.mukey=c.mukey LEFT JOIN mapunit m ON m.mukey=c.mukey LEFT JOIN legend l ON l.lkey=m.lkey LEFT JOIN chorizon h ON h.cokey=c.cokey WHERE c.mukey IN (SELECT mukey FROM SDA_Get_Mukey_from_intersection_with_WktWgs84(\'point(LON LAT)\')) ORDER BY c.comppct_r DESC, h.hzdept_r';
  function askSoil(o) {
    return timed('https://sdmdataaccess.sc.egov.usda.gov/Tabular/post.rest', 30000, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ format: 'JSON', query: SQL.replace('LON', o.lon.toFixed(5)).replace('LAT', o.lat.toFixed(5)) }) })
      .then(function (d) { var R = (d.Table || []).map(function (r) { return { name: r[0], share: r[1], drain: r[2], clay: r[3], sand: r[4], ph: r[5], slope: r[6], swell: r[7], top: r[8], rock: r[9], flood: r[10], pond: r[11] }; }), s = soil(R), l = land(R), st = String((d.Table || [[]])[0][12] || '').slice(0, 2); return s || l || own(STATES, st) ? { soil: s, land: l, state: st } : null; });
  }
  function askRegion(o) {
    return timed('https://geodata.epa.gov/arcgis/rest/services/ORD/USEPA_Ecoregions_Level_III_and_IV/MapServer/7/query?geometry=' + o.lon.toFixed(4) + ',' + o.lat.toFixed(4) + '&geometryType=esriGeometryPoint&inSR=4326&spatialRel=esriSpatialRelIntersects&outFields=US_L4NAME,US_L3CODE,US_L3NAME,STATE_NAME&returnGeometry=false&f=json', 25000)
      .then(function (d) { var a = d.features && d.features[0] && d.features[0].attributes; if (!a) return null; var st = Object.keys(STATES).find(function (k) { return STATES[k].toLowerCase() === String(a.STATE_NAME).toLowerCase(); }); return { l3: String(a.US_L3CODE), name: String(a.US_L3NAME).slice(0, 60), part: String(a.US_L4NAME).slice(0, 60), state: st || '' }; });
  }
  function askWeather(o) {
    var s = span(new Date());
    return timed('https://data.rcc-acis.org/GridData', 45000, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: 'params=' + encodeURIComponent(JSON.stringify({ loc: o.lon.toFixed(3) + ',' + o.lat.toFixed(3), grid: '21', sdate: s[0], edate: s[1], elems: [{ name: 'mint' }, { name: 'pcpn' }] })) }).then(function (d) { return climate(d.data || []); });
  }
  function askZone(zip) { return !zip ? Promise.resolve(null) : timed('https://phzmapi.org/' + zip + '.json', 12000).then(function (d) { return /^\d{1,2}[ab]$/.test(d.zone) ? d.zone : null; }); }

  // All of it at once. Whatever didn't answer is named in "missing".
  async function look(o) {
    var got = await Promise.allSettled([askRegion(o), askWeather(o), askSoil(o), askZone(o.zip)]), v = got.map(function (r) { return r.status === 'fulfilled' ? r.value : null; }), p = { at: [+o.lat.toFixed(4), +o.lon.toFixed(4)], missing: [] };
    if (v[0]) p.region = Object.assign(v[0], { state: stateOf(p.at, v[2] && v[2].state, v[0].state) }, v[2] && own(STATES, v[2].state) ? { sure: true } : {}); else p.missing.push('native region');
    if (v[1]) p.weather = v[1]; else p.missing.push('frost dates and rain');
    if (v[2] && v[2].soil) p.soil = v[2].soil; else p.missing.push('soil');
    if (v[2]) p.land = v[2].land || {}; // empty means we asked and the survey didn't say
    if (v[3]) { p.zone = v[3]; p.zoneFrom = 'zip'; } else if (v[1]) { p.zone = zoneFor(v[1].low); p.zoneFrom = 'lows'; } else p.missing.push('hardiness zone');
    return p;
  }

  // A saved place comes back through here, so a damaged file can't break the page.
  function clean(p) {
    function num(n, a, b) { return typeof n === 'number' && isFinite(n) && n >= a && n <= b; }
    function s(t, n) { return typeof t === 'string' ? t.slice(0, n) : ''; }
    if (!p || !Array.isArray(p.at) || !num(p.at[0], -85, 85) || !num(p.at[1], -180, 180)) return null;
    var o = { at: [p.at[0], p.at[1]], missing: (Array.isArray(p.missing) ? p.missing : []).slice(0, 4).map(function (t) { return s(t, 40); }) };
    if (/^\d{1,2}[ab]$/.test(p.zone)) { o.zone = p.zone; o.zoneFrom = p.zoneFrom === 'zip' ? 'zip' : 'lows'; }
    if (p.region) o.region = { l3: s(p.region.l3, 4), name: s(p.region.name, 60), part: s(p.region.part, 60), state: own(STATES, p.region.state) ? p.region.state : '' }; if (o.region) { if (p.region.sure === true && o.region.state) o.region.sure = true; else o.region.state = stateOf(o.at, '', o.region.state); } // yards saved before 2026-12-25 may have the wrong state
    if (p.weather && num(p.weather.low, -80, 90) && num(p.weather.rain, 0, 500)) { var w = p.weather; o.weather = { low: w.low, rain: w.rain, first: null, last: null }; if (['first', 'early', 'last', 'late'].every(function (k) { return num(w[k], 0, 366); })) ['first', 'early', 'last', 'late'].forEach(function (k) { o.weather[k] = w[k]; }); }
    if (p.soil && own(SOILS, p.soil.kind)) o.soil = { kind: p.soil.kind, word: s(p.soil.word, 20), name: s(p.soil.name, 60), ph: num(p.soil.ph, 0, 14) ? p.soil.ph : null, drain: s(p.soil.drain, 40), city: !!p.soil.city }; if (o.soil && num(p.soil.sand, 0, 100) && num(p.soil.clay, 0, 100) && p.soil.sand + p.soil.clay <= 100.5) { o.soil.sand = p.soil.sand; o.soil.clay = p.soil.clay; }
    if (p.land && typeof p.land === 'object') { var l = p.land; o.land = {}; if (num(l.slope, 0, 200)) o.land.slope = l.slope; if (num(l.rock, 0, 500)) o.land.rock = l.rock; if (FLOODS.indexOf(l.flood) >= 0) o.land.flood = l.flood; if (num(l.pond, 0, 100)) o.land.pond = l.pond; if (num(l.swell, 0, 60)) o.land.swell = l.swell; }
    if (own(SOILS, p.mySoil)) o.mySoil = p.mySoil; if (p.jar && num(p.jar.sand, 0, 100) && num(p.jar.clay, 0, 100) && p.jar.sand + p.jar.clay <= 100.5) o.jar = { sand: p.jar.sand, clay: p.jar.clay };
    return o;
  }

  // ---------- plants against a place ----------
  // Where a plant is native. Texas has checked region lists; other states only have USDA's records of it growing wild.
  function native(p, place) {
    if (p.adapted) return { is: 'foreign', text: 'Not a Texas native' };
    var r = place && place.region, T = p.tx || [];
    if (!r) return { is: 'unknown', text: '' };
    if (r.state === 'TX') return T.indexOf(r.l3) >= 0 ? { is: 'yes', text: 'Native to your region' } : T.length ? { is: 'near', text: 'Native elsewhere in Texas' } : { is: 'unknown', text: '' };
    if (r.state && p.states && p.states.indexOf(r.state) >= 0) return { is: 'state', text: 'Grows wild in ' + STATES[r.state] };
    return r.state && p.states && p.states.length ? { is: 'no', text: 'No wild records in ' + STATES[r.state] } : { is: 'unknown', text: '' };
  }
  // One sentence naming the plants known to be toxic if eaten. Silence about the rest isn't a promise that they're safe.
  function toxTo(p) { return p.tox === 'both' ? 'people and pets' : p.toxWho || (p.tox === 'livestock' ? 'livestock, pets unknown' : p.tox || ''); }
  function toxic(L) {
    var T = L.filter(function (p) { return p.tox; }); if (!T.length) return '';
    return 'Toxic if eaten: ' + T.map(function (p) { return p.name + ' (' + toxTo(p) + ')'; }).join(', ') + '.' + (T.some(function (p) { return p.standin; }) ? ' For most stand-ins we only checked dogs and cats, so keep children from eating them too.' : '');
  }
  function soilHere(place) { return place && (place.mySoil || place.soil && place.soil.kind) || ''; }
  // Reasons this plant could struggle here. inGround is false for pots and raised beds, which get their own soil.
  function doubts(p, place, inGround) {
    var L = [], z = place && place.zone ? parseInt(place.zone, 10) : 0, s = soilHere(place);
    if (z && p.zones && !p.annual && native(p, place).is !== 'yes') { // growing wild there beats a zone range from another state
      if (z < p.zones[0]) L.push('winters may be too cold'); if (z > p.zones[1]) L.push('summers may be too hot'); }
    if (inGround && s && p.ground && p.ground.indexOf(s) < 0) L.push(s === 'clay' ? 'heavy clay may stay too wet' : s === 'sand' ? 'sand may dry out too fast' : 'may not like loam');
    if (inGround && p.phMax && place && place.soil && place.soil.ph != null && place.soil.ph > p.phMax) L.push('your soil may be too alkaline');
    return L;
  }
  // Plants whose own sources ask for soil that drains, with nothing saying clay is fine. On clay they're a second choice, not a no.
  function wary(p) {
    if (p.standin || p.adapted) return false; var s = p.soil || '', n = (p.notes || []).join(' ');
    if (/not for heavy clay|heavy,?( wet)? clay, (a|planting)|deep clay|heavy wet clay is trouble/i.test(n + ' ' + s)) return true;
    return /drain|soggy/i.test(s) && !/clay/i.test(s) && !(p.ground && p.ground.indexOf('clay') >= 0) || /not soggy clay/i.test(s);
  }
  g.YardPlace = { wary: wary, choose: choose, exact: exact, noTown: noTown, find: find, look: look, clean: clean, climate: climate, zoneFor: zoneFor, soil: soil, land: land, landText: landText, askSoil: askSoil, soilText: soilText, soilHere: soilHere, dayName: dayName, toxic: toxic, toxTo: toxTo, native: native, doubts: doubts, inTexas: inTexas, stateOf: stateOf, readCensus: readCensus, STATES: STATES, SOILS: SOILS };
})(typeof window !== 'undefined' ? window : globalThis);
