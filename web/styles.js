// How a bed can look. Each look says which jobs plants do in it, how much of the bed each job gets, and how the plants are set out.
// The reading behind these is in research/design/. Where no source gives a number, it's our judgment, and that covers every share below.
(function (g) {
  'use strict';
  // share: how much of the planted ground goes to shrubs, grasses, tall flowers, middle flowers and low plants. kinds: under 50 sq ft, up to 150, over 150.
  var L = {
    meadow: { name: 'Prairie meadow', line: 'Grass that moves in the breeze, with flowers coming up through it.', sun: [6, 24], min: 50, share: { shrub: 0, grass: 0.5, tall: 0.1, mid: 0.27, low: 0.13 }, kinds: [4, 6, 9], how: 'clumps', base: 'grass', depth: 1.5,
      did: 'Grass runs all through the bed, and flowers come up in small groups.', like: 'the Lurie Garden in Chicago and the High Line in New York',
      todo: ['Keep a mowed strip or a clean edge all the way around, so it looks planned.', 'Leave the grass and seed heads standing through winter. Cut them back in late winter, before new growth starts.'] },
    ribbons: { name: 'Ribbons of color', line: 'Long bands of flowers that lead your eye down the bed.', sun: [5, 24], min: 80, share: { shrub: 0.05, grass: 0.25, tall: 0.12, mid: 0.36, low: 0.22 }, kinds: [4, 5, 7], how: 'areas', stretch: 4, slant: 0.2, reps: 2, depth: 6,
      did: 'Each kind runs in a long, slanted band, and the bands come back further down the bed.', like: 'the Lurie Garden in Chicago',
      todo: ['Give it one smooth, curved edge.', 'Leave the grasses standing for winter.'] },
    calm: { name: 'Calm and simple', line: 'A few plants, room to breathe, and one thing to look at.', sun: [0, 24], min: 30, share: { shrub: 0.3, grass: 0.3, tall: 0, mid: 0.12, low: 0.28 }, kinds: [3, 4, 5], how: 'clumps', open: 0.3, depth: 3, hue: true,
      did: 'One main plant stands off center, with a few uneven groups around it and open ground between them.', like: 'Japanese gardens',
      todo: ['Cover the open ground with gravel or flat stone. Bare soil will fill with weeds.', 'One good rock or a bench can be the thing you look at.'] },
    woods: { name: 'Woodland edge', line: 'A cool, leafy spot with plants at every height.', sun: [0, 6], min: 50, share: { shrub: 0.28, grass: 0.22, tall: 0.05, mid: 0.15, low: 0.3 }, kinds: [4, 6, 9], how: 'areas', reps: 2, depth: 5,
      did: 'Shrubs stand over low plants and shade grasses, the way they do at the edge of the woods.', like: 'Mt. Cuba Center in Delaware',
      todo: ['Let fallen leaves stay where they land. They\'re free mulch.', 'If there\'s room, wind a path past it.'] },
    neat: { name: 'Neat and neighborly', line: 'Cheerful flowers in tidy groups. A good fit for a front yard.', sun: [4, 24], min: 20, share: { shrub: 0.12, grass: 0.18, tall: 0.05, mid: 0.37, low: 0.28 }, kinds: [3, 5, 7], how: 'areas', reps: 3, even: 4, depth: 9, tidy: true,
      did: 'Each kind grows in its own solid group, the groups repeat, and low plants run along the front.', like: 'garden borders, and what studies say neighbors like',
      todo: ['Keep a crisp edge along the sidewalk and driveway.', 'Put up a small sign, like "Butterfly garden," so people know it\'s on purpose.'] },
    thicket: { name: 'Bird and butterfly thicket', line: 'Loose flowering shrubs that give birds and butterflies a reason to visit.', sun: [3, 24], min: 100, share: { shrub: 0.45, grass: 0.13, tall: 0.15, mid: 0.17, low: 0.1 }, kinds: [4, 6, 9], how: 'areas', reps: 2, depth: 6, wild: true,
      did: 'Shrubs gather at the back, with flowers in an open patch in front of them.', like: 'Jens Jensen\'s parks in Chicago',
      todo: ['Let the shrubs grow into their own shape. Don\'t shear them.', 'Add a shallow dish of water, and change it often.'] }
  };
  var SRC = {
    meadow: [['Horticulture: planting in a matrix of grasses', 'https://www.hortmag.com/gardens/matrix-planting-garden-design'], ['Colorado State Extension: groups and repeats', 'https://extension.colostate.edu/resource/perennial-gardening/']],
    ribbons: [['Lurie Garden: plant size and layers', 'https://www.luriegarden.org/exploring-elements-of-garden-design-plant-size/'], ['University of Arizona Extension: drifts and color', 'https://www.extension.arizona.edu/sites/default/files/2024-10/PerennialBorderDesign.pdf']],
    calm: [['Garden Design: Japanese gardens', 'https://www.gardendesign.com/landscape-design/japanese-garden.html'], ['Colorado State Extension: groups and repeats', 'https://extension.colostate.edu/resource/perennial-gardening/']],
    woods: [['Garden Design: Mt. Cuba Center', 'https://www.gardendesign.com/delaware/mt-cuba-center.html'], ['University of Vermont Extension: leaf texture', 'https://www.uvm.edu/~pass/perry/oh67desg.html']],
    neat: [['Wild Ones: showing a garden is cared for', 'https://wildones.org/cues-to-care-the-language-of-neighborly-landscaping/'], ['University of Arizona Extension: heights and groups', 'https://www.extension.arizona.edu/sites/default/files/2024-10/PerennialBorderDesign.pdf']],
    thicket: [['National Park Service: Jens Jensen\'s Columbus Park', 'https://www.nps.gov/articles/chicago-s-columbus-park-the-prairie-idealized-teaching-with-historic-places.htm'], ['Chicago Botanic Garden: plants for winter', 'https://www.chicagobotanic.org/plant-information/tips/creating-winter-interest']]
  };
  function get(k) { return Object.prototype.hasOwnProperty.call(L, k) ? L[k] : null; }
  function role(p) { return p.kind === 'shrub' ? 'shrub' : p.grass ? 'grass' : p.cover || p.tall <= 0.9 ? 'low' : p.tall >= 3 ? 'tall' : 'mid'; }
  function doubt(k, sun, area) { // why this look may not come off here, in words, or ''
    var s = get(k); if (!s) return '';
    if (area && area < s.min) return 'It looks best in a bed of ' + s.min + ' square feet or more, and this one is about ' + Math.max(1, Math.round(area)) + '.';
    if (sun != null && sun < s.sun[0]) return 'It\'s at its best with ' + s.sun[0] + ' or more hours of sun, and we estimate about ' + Math.round(sun) + ' here.';
    if (sun != null && sun > s.sun[1]) return 'It\'s at its best in shade, and we estimate about ' + Math.round(sun) + ' hours of sun here.'; return '';
  }
  g.YardStyles = { LOOKS: L, SRC: SRC, get: get, role: role, doubt: doubt };
})(typeof window !== 'undefined' ? window : globalThis);
