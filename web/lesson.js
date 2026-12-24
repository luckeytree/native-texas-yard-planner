// Practice yards: a neighbor asks for help, one small thing at a time, and the lesson watches for each thing to be done.
(function (g) {
  'use strict';
  var FACES = {
    june: [{ Y: '#e8c46a', y: '#c79a45', R: '#b8453a', H: '#c9c6c0', S: '#e8b48c', s: '#d1946b', C: '#e58f78', E: '#2f2a26', M: '#8f3d36', G: '#4f8a55' },
      ['................', '.....YYYYYY.....', '....YYYYYYYY....', '....RRRRRRRR....', '.YYYYYYYYYYYYYY.', '..yyyyyyyyyyyy..', '...HSSSSSSSSH...', '...HSESSSSESH...', '...HSESSSSESH...', '...HSSSssSSSH...', '...HCSSSSSSCH...', '....SMSSSSMS....', '.....SMMMMS.....', '....GGSSSSGG....', '...GGGGGGGGGG...', '..GGGGGGGGGGGG..']],
    pearl: [{ H: '#efece6', h: '#cfcac1', S: '#b97a52', s: '#9c6240', C: '#c9705c', E: '#2a211c', F: '#d8a02f', M: '#6f2c28', G: '#7a5aa0' },
      ['......HHHH......', '.....HHHHHH.....', '......hhhh......', '....HHHHHHHH....', '...HHHHHHHHHH...', '...HHSSSSSSHH...', '...HSSSSSSSSH...', '...HFFFSSFFFH...', '...HFEFFFFEFH...', '...HFFFssFFFH...', '....CSSSSSSC....', '....SMSSSSMS....', '.....SMMMMS.....', '....GGSSSSGG....', '...GGGGGGGGGG...', '..GGGGGGGGGGGG..']],
    biscuit: [{ B: '#7a4a28', T: '#c98a4e', W: '#f4e6d0', E: '#241a14', K: '#241a14', P: '#e07a86', R: '#c0392f', Y: '#f0c94a' },
      ['................', '................', '....TTTTTTTT....', '..BBTTTTTTTTBB..', '.BBBTTTWWTTTBBB.', '.BBBTETWWTETBBB.', '.BBBTETWWTETBBB.', '.BBBTTWWWWTTBBB.', '.BB.TWWKKWWT.BB.', '.BB.TWWKKWWT.BB.', '..B.TWWWWWWT.B..', '....TWWPPWWT....', '.....WWPPWW.....', '....RRRRRRRR....', '....TTTYYTTT....', '...TTTTTTTTTT...']]
  };
  function face(k) { var f = FACES[k], c = document.createElement('canvas'), x; c.width = c.height = 16; x = c.getContext('2d'); f[1].forEach(function (r, j) { for (var i = 0; i < 16; i++) if (f[0][r[i]]) { x.fillStyle = f[0][r[i]]; x.fillRect(i, j, 1, 1); } }); return c.toDataURL(); }
  function box(a) { var xs = a.map(function (p) { return p[0]; }), ys = a.map(function (p) { return p[1]; }); return [Math.min.apply(null, xs), Math.min.apply(null, ys), Math.max.apply(null, xs), Math.max.apply(null, ys)]; }
  function overlap(a, b) { var w = Math.min(a[2], b[2]) - Math.max(a[0], b[0]), h = Math.min(a[3], b[3]) - Math.max(a[1], b[1]), i = Math.max(0, w) * Math.max(0, h); return i / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - i); }

  // c, what a step can see: { doc, sel, viewing, season, listRead, shown(selector), side } side: where the details panel is
  var CORNER = [-13, -52, 3, -40], PEARL = { house: [-22, -14, 22, 16], tree: [-34, 14, 15], drive: 40, wide: 120, high: 84 };
  function newBed(c) { return c.doc.objs.filter(function (o) { return o.type === 'bed' && !o.kind && overlap(box(o.pts), CORNER) > 0.3; }).pop() || null; }
  function pick(c, then) { var b = newBed(c); return b && c.sel !== b.id ? '#list [data-pick="' + b.id + '"]' : then; }
  var LESSONS = {
    june: {
      who: 'june', name: 'June', end: ['Thank you! That corner has a plan now, and so do I. Want to do your own yard next?', 'bed'],
      hello: ['Hi, I\'m June! The grass keeps dying in my back corner, under the big pecan. Could you help me fix it?', 'Let\'s look'],
      steps: [
        { say: 'First, is it too shady? Let\'s see how much sun that corner gets.', act: function () { return 'Press <b>Sun layer</b>, at the top.'; }, at: function () { return '#sunBtn'; }, done: function (c) { return !!c.doc.sunOn; }, mark: CORNER, yes: 'So that\'s it. The colors show hours of sun, and the pecan shades that corner for a good part of the day.' },
        { say: 'Then let\'s stop fighting the grass and make it a bed.', act: function () { return 'Choose <b>Bed</b>. Then drag across the dashed box, from one corner to the opposite corner.'; }, at: function () { return '[data-tool=bed]'; }, done: function (c) { return !!newBed(c); }, mark: CORNER, yes: 'Look at that, a bed! If you ever slip, press <b>Undo</b>. I use it all the time.' },
        { say: 'Now, what likes shade? I always buy the wrong thing.', act: function (c) { return newBed(c) && c.sel !== newBed(c).id ? 'Under <b>On the map</b>, choose your new bed.' : 'Press <b>Suggest a planting</b>, ' + c.side + '.'; }, at: function (c) { return pick(c, '#f-mix'); }, done: function (c) { var b = newBed(c); return !!b && (b.plants || []).length > 0; }, yes: 'Those suit the light back there. Press the <b>i</b> beside any plant to read about it.' },
        { face: 'biscuit', say: 'Oh, that\'s Biscuit. He chews everything he finds, so let\'s skip the plants known to be toxic.', act: function (c) { var b = newBed(c); return b && b.mix && b.mix.safe ? 'Now press <b>Try another mix</b> to swap out the toxic ones.' : 'Under <b>More choices</b>, tick <b>Skip plants known to be toxic</b>.'; }, at: function (c) { var b = newBed(c); return pick(c, b && b.mix && b.mix.safe ? '#f-mix' : c.shown('#f-safe') ? '#f-safe' : '#mixMore summary'); }, done: function (c) { var b = newBed(c); return !!b && !!b.mix && !!b.mix.safe && (b.plants || []).length > 0 && !c.toxic(b.plants); }, yes: 'That helps. I\'ll still keep an eye on him, since no list catches everything.' },
        { say: 'Can I see it? I\'m no good with maps.', act: function (c) { return c.viewing ? 'Drag to turn it. Then change <b>Time of year</b>.' : 'Press <b>View</b>, at the top.'; }, at: function (c) { return c.viewing ? '#vWhen' : '#toView'; }, done: function (c) { return c.viewing && c.season; }, yes: function (c) { return c.month === 1 ? 'So that\'s winter. Good to know the plants turn brown, and that most of them come back in spring.' : c.month === 10 ? 'Oh, so that\'s fall. I like it.' : 'Oh, that\'s so much better than dead grass.'; } },
        { say: 'Now I just need to know what to buy.', act: function (c) { return newBed(c) && c.sel !== newBed(c).id ? 'Pick your bed from the list.' : 'Press <b>Get the shopping list</b>, ' + c.side + '. Close it when you\'re done looking.'; }, at: function (c) { return pick(c, '#f-list'); }, done: function (c) { return c.listRead; }, yes: '' }
      ]
    },
    pearl: {
      who: 'pearl', name: 'Pearl', end: ['That\'s my whole yard, and it only took a picture. Ready to try yours?', 'draw'],
      hello: ['I\'m Pearl, June\'s sister. I took a screenshot of my yard in a map app. Can you turn it into a map we can plan on?', 'Let\'s try'],
      steps: [
        { say: 'It doesn\'t know how big anything is yet. My driveway is 40 feet long.', act: function (c) { return 'Click the very top of the driveway, then the very bottom. Type <b>40</b> on the left and press <b>Set scale</b>.'.replace('on the left', c.side === 'on the right' ? 'on the left' : 'below the map'); }, at: function (c) { return c.shown('#scaleFt') ? '#scaleGo' : c.tool === 'scale' ? '#mapWrap' : '#scaleAgain'; }, done: function (c) { return !!c.doc.bg && Math.abs(c.doc.bg.w / PEARL.wide - 1) < 0.12; }, off: function (c) { return !!c.doc.bg && Math.abs(c.doc.bg.w / 76 - 1) > 0.02; }, no: 'Hm, that\'s not quite it. Press <b>Set the scale</b>, click the very top and bottom of the driveway, and type <b>40</b>.', yes: 'Now it knows. For your own yard, use something you can measure, like a fence or a driveway.' },
        { say: 'Now trace my house.', act: function () { return 'Choose <b>House</b>. Then drag from one corner of the roof to the opposite corner.'; }, at: function () { return '[data-tool=house]'; }, done: function (c) { return c.doc.objs.some(function (o) { return o.type === 'house' && overlap(box(o.pts), c.fit(PEARL.house)) > 0.6; }); }, off: function (c) { return c.doc.objs.some(function (o) { return o.type === 'house'; }); }, no: 'Close! Drag the corners until the outline sits on my roof.', yes: 'That\'s my house, all right. You can drag any corner that\'s a little off.' },
        { say: 'My elm shades half the yard, so it had better go on there.', act: function () { return 'Choose <b>Tree</b>, then click the middle of the tree.'; }, at: function () { return '[data-tool=tree]'; }, done: function (c) { var t = c.fit([PEARL.tree[0], PEARL.tree[1], PEARL.tree[0], PEARL.tree[1]]); return c.doc.objs.some(function (o) { return o.type === 'tree' && Math.hypot(o.x - t[0], o.y - t[1]) < 9; }); }, off: function (c) { return c.doc.objs.some(function (o) { return o.type === 'tree'; }); }, no: 'Almost. Drag the tree to the middle of the one in the picture.', yes: 'You can pick the kind of tree and its height in its details, ' + '{side}.' },
        { say: 'So where\'s my shade?', act: function () { return 'Press <b>Sun layer</b>, at the top.'; }, at: function () { return '#sunBtn'; }, done: function (c) { return !!c.doc.sunOn; }, yes: 'There it is! For your own yard, add your address too, so we know where the sun is.' }
      ]
    }
  };
  g.YardLesson = { LESSONS: LESSONS, face: face, PEARL: PEARL };
})(typeof window !== 'undefined' ? window : globalThis);
