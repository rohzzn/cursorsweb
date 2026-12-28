// The koi pond. The koi are the packs of the app: click one and it leaves the water and becomes your pointer, click the
// water and it goes back in. With nothing caught, a click on the water is a crumb, and they come to look.
//
// Everything is painted dot by dot on one canvas. The water, the leaves and the lotus are painted once for each size of
// the window; what moves is drawn 30 times a second: rows of water that sway, rings, the koi with their shadows, and
// the seven letters of the name, which float.
(() => {
  const pond = document.querySelector('.pond');
  const canvas = pond.querySelector('canvas');
  const pen = canvas.getContext('2d');
  const name = pond.querySelector('.name');
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const wear = window.wear;

  const now = () => performance.now() / 1000;
  const clamp = (v) => Math.max(0, Math.min(1, v));
  const mix = (a, b, k) => a + (b - a) * k;
  /** A number from 0 to 1 that looks like chance, but is always the same for the same two numbers. */
  const chance = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
  /** The way from one direction to another, the short way round. */
  const turn = (from, to) => Math.atan2(Math.sin(to - from), Math.cos(to - from));

  // ── inks ──

  /** A colour the way the canvas keeps it in memory. */
  const ink = (hex) => {
    const n = parseInt(hex.slice(1), 16);
    return ((255 << 24) | ((n & 255) << 16) | (((n >> 8) & 255) << 8) | (n >> 16)) >>> 0;
  };
  // each run goes from dark to light. A value between two inks of a run is dithered from both
  const RUNS = [
    ['#042039', '#063C5E', '#0A6184', '#128C9F', '#33BCB8', '#8CE4D0', '#E9FFF3'], // water, 0 to 6
    ['#0A3A35', '#146544', '#2F9C4D', '#8AD056', '#E2F58A'], // leaves, 7 to 11
    ['#7A1450', '#CF2F74', '#FF6F9C', '#FFB5C9', '#FFF2EE'], // petals, 12 to 16
    ['#C46A14', '#FFB42A', '#FFE677'], // pollen, 17 to 19
  ];
  const INK = RUNS.flat().map(ink);
  const DARKEST = RUNS.flatMap((run, i) => run.map(() => RUNS.slice(0, i).flat().length)); // of each ink's own run
  const LETTER = ink('#FFFCEE'), LETTER_SIDE = ink('#8CAECF');

  // thresholds for dithering, 8 by 8: a dot takes the lighter ink if its value is above the one for its place
  const FINE = (() => {
    let m = [[0]];
    while (m.length < 8) {
      const n = m.length;
      m = Array.from({ length: 2 * n }, (_, j) => Array.from({ length: 2 * n }, (_, i) =>
        4 * m[j % n][i % n] + [0, 2, 3, 1][(j >= n ? 2 : 0) + (i >= n ? 1 : 0)]));
    }
    return m.flat().map((v) => (v + 0.5) / 64);
  })();
  const fine = (x, y) => FINE[(y & 7) * 8 + (x & 7)];

  // ── what grows in the pond. Shapes are measured in heights of the pond, x from its middle, y from the top ──

  // which side, how far in from it, how far down, how big, which way it's turned
  const PADS = [
    [-1, 0.1, 0.07, 0.21, 60], [-1, 0.4, -0.02, 0.13, 130], [-1, 0.02, 0.84, 0.18, 310], [-1, 0.26, 1.02, 0.14, 250],
    [1, 0.05, 0.16, 0.17, 160], [1, 0.13, 0.9, 0.21, 215], [1, 0.42, 1.03, 0.13, 280],
    [-1, 0.36, 0.72, 0.065, 20], [1, 0.36, 0.1, 0.07, 95], [1, 0.29, 0.03, 0.045, 200],
  ];
  const LOTUS = [[-1, 0.23, 0.02, 0.13, 0.5], [1, 0.27, 0.86, 0.165, 0.2], [-1, 0.12, 0.98, 0.12, 0.8], [1, 0.02, 0.05, 0.1, 0]];

  /** A lily pad: a disc with a notch, eight ribs on each side of it and a lip that catches the light. */
  function pad([x, y, r, degrees]) {
    return {
      box: [x - r * 1.05, y - r * 1.05, x + r * 1.05, y + r * 1.05],
      value(px, py) {
        const p = px - x, q = py - y, d = Math.hypot(p, q) / r;
        const a = ((Math.atan2(q, p) / Math.PI - degrees / 180 + 3) % 2) - 1;
        if (d > 1 + 0.018 * Math.sin(a * 27) || (Math.abs(a) < 0.105 - 0.05 * d && d > 0.06)) return -1;
        const k = a * 8;
        const rib = d > 0.08 && Math.abs(k - Math.round(k)) < (0.075 / Math.max(0.2, d)) * (1.1 - d * 0.75);
        const lip = d > 0.9 ? 0.3 : d > 0.84 ? -0.16 : 0;
        const light = 0.46 - (0.34 * (p + q)) / r / 1.4 + (rib ? 0.24 : 0) + lip * (p + q < 0 ? 1 : 0.35);
        return mix(7.2, 11, clamp(light + 0.1 * Math.sin(k * Math.PI * 2)));
      },
    };
  }

  function petal(x, y, angle, long, wide, dark, light) {
    const cos = Math.cos(angle), sin = Math.sin(angle), x1 = x + long * cos, y1 = y + long * sin;
    return {
      box: [Math.min(x, x1) - wide, Math.min(y, y1) - wide, Math.max(x, x1) + wide, Math.max(y, y1) + wide],
      value(px, py) {
        const p = px - x, q = py - y, along = (p * cos + q * sin) / long, across = (q * cos - p * sin) / wide;
        if (along < 0 || along > 1) return -1;
        const half = along < 0.55 ? Math.sin(Math.PI * 0.5 * (0.25 + (0.75 * along) / 0.55))
          : Math.sqrt(Math.max(0, 1 - ((along - 0.55) / 0.45) ** 1.7));
        const edge = Math.abs(across) / Math.max(0.01, half);
        if (edge > 1) return -1;
        const vein = edge < 0.09 ? 0.12 : 0, rim = edge > 0.84 ? 0.14 : 0;
        return mix(dark, light, clamp(0.12 + 0.86 * along ** 1.2 - across * cos * 0.22 - vein + rim));
      },
    };
  }

  /** A lotus from above: three rings of petals, the inner ones shorter and lighter, and the pollen. */
  function lotus([x, y, r, angle]) {
    const rings = [[9, 1, 0.3, 12.7, 15.2], [8, 0.8, 0.27, 13, 15.8], [6, 0.56, 0.21, 13.6, 16]];
    const petals = rings.flatMap(([n, long, wide, dark, light], j) => Array.from({ length: n }, (_, i) =>
      petal(x, y, angle + j * 0.37 + (i / n) * 2 * Math.PI, r * long * (0.94 + 0.12 * chance(i, j)), r * wide, dark, light)));
    const pollen = {
      box: [x - r * 0.24, y - r * 0.24, x + r * 0.24, y + r * 0.24],
      value(px, py) {
        const p = px - x, q = py - y, d = Math.hypot(p, q) / r;
        if (d > 0.23) return -1;
        if (d > 0.13) return Math.sin(Math.atan2(q, p) * 11) > -0.1 ? 18.9 : 17.6;
        return 18.2 - (p + q) / r;
      },
    };
    return [...petals, pollen];
  }

  // ── painting it, once for each size of the window ──

  let dot = 3; // how big a dot is on the page, in css pixels
  let W = 0, H = 0; // the pond in dots
  let water, plants; // what stands still, as colours; 0 where there's no plant
  let shade = []; // where the bigger plants are: x, y, radius
  let letters = [];
  let quiet = [0, 0, 0, 0]; // the words and the keys, which the koi swim round; in a small pond the name too
  const small = () => W < 260;
  let picture, dots;

  /** Adds a shape to the values in `on`. What lies under its shadow, in `below`, gets darker. */
  function lay({ box: [x0, y0, x1, y1], value }, below, dark, dx, dy, on) {
    const left = Math.floor(x0 * H + W / 2), right = Math.ceil(x1 * H + W / 2);
    for (let j = Math.floor(y0 * H); j < Math.ceil(y1 * H); j++) {
      for (let i = left; i < right; i++) {
        const v = value((i + 0.5 - W / 2) / H, (j + 0.5) / H);
        if (v < 0) continue;
        const x = i + dx, y = j + dy, old = x >= 0 && y >= 0 && x < W && y < H ? below[y * W + x] : -1;
        if (old >= 0) below[y * W + x] = Math.max(DARKEST[Math.floor(old)], old - dark);
        if (on && i >= 0 && j >= 0 && i < W && j < H) on[j * W + i] = v;
      }
    }
  }

  /** Values to colours, dithered. */
  function dither(values) {
    const out = new Uint32Array(W * H);
    for (let j = 0, k = 0; j < H; j++) {
      for (let i = 0; i < W; i++, k++) {
        if (values[k] < 0) continue;
        const n = Math.floor(values[k]);
        out[k] = INK[values[k] - n > fine(i, j) ? n + 1 : n];
      }
    }
    return out;
  }

  function paint() {
    const side = W / H / 2;
    const deep = new Float32Array(W * H), grown = new Float32Array(W * H).fill(-1);
    for (let j = 0, k = 0; j < H; j++) {
      const y = (j + 0.5) / H;
      for (let i = 0; i < W; i++, k++) {
        const x = (i + 0.5 - W / 2) / H;
        const glow = Math.exp(-((x / (side * 0.92)) ** 2 + ((y - 0.4) / 0.6) ** 2)); // the sun is over the middle
        const p = x * 9 + 1.5 * Math.sin(y * 7 + 1) + 0.6 * Math.sin(y * 17);
        const q = y * 10 + 1.5 * Math.sin(x * 8 + 2) + 0.6 * Math.sin(x * 19);
        const net = Math.max(0, 1 - 1.9 * Math.abs(Math.sin(p) + Math.sin(q + 0.6 * Math.sin(p)))); // its light on the ground
        const near = Math.hypot(Math.max(quiet[0] - i, 0, i - quiet[2]), Math.max(quiet[1] - j, 0, j - quiet[3]));
        const calmer = 0.3 + 0.7 * clamp(near / 40); // where the words are, so that they can be read
        deep[k] = Math.max(0.1, 0.75 + 2.3 * glow ** 1.1 + (0.25 + 1.05 * glow) * net ** 1.6 * calmer);
      }
    }
    // narrow windows get smaller plants, further out
    const narrow = side < 0.6;
    const place = ([way, inward, y, r, angle]) => (narrow
      ? [way * (side - inward * 0.55), y < 0.5 ? y * 0.5 - 0.02 : 1 - (1 - y) * 0.55, r * 0.55, angle]
      : [way * (side - inward), y, r, angle]);
    const pads = PADS.map(place), flowers = LOTUS.map(place);
    for (const p of pads) lay(pad(p), deep, 1.1, Math.round(0.02 * H), Math.round(0.045 * H));
    for (const p of pads) lay(pad(p), grown, 0.9, Math.round(0.012 * H), Math.round(0.02 * H), grown);
    for (const shape of flowers.flatMap(lotus)) lay(shape, grown, 0.9, 2, 3, grown);
    water = dither(deep);
    plants = dither(grown);
    shade = [...pads, ...flowers].filter(([, , r]) => r > (narrow ? 0.05 : 0.09)).map(([x, y, r]) => [x * H + W / 2, y * H, r * H]);
  }

  /** The letters of the name as dots, each by itself so that it can float, where index.html has them. */
  function spell() {
    const box = name.getBoundingClientRect(), at = pond.getBoundingClientRect();
    const k = box.width / dot / name.viewBox.baseVal.width; // dots in a unit of the svg
    const line = 560; // the y the letters stand on
    const left = (box.left - at.left) / dot, base = Math.round((box.top - at.top) / dot + line * k);
    letters = [...name.children].map((path, i) => {
      const b = path.getBBox(), x = Math.floor(b.x * k) - 1, y = Math.floor((b.y - line) * k) - 1;
      const w = Math.ceil((b.x + b.width) * k) + 1 - x, h = Math.ceil((b.y + b.height - line) * k) + 1 - y;
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const p = c.getContext('2d', { willReadFrequently: true });
      p.setTransform(k, 0, 0, k, -x, -y - line * k);
      p.fill(new Path2D(path.getAttribute('d')));
      const { data } = p.getImageData(0, 0, w, h);
      const on = Uint8Array.from({ length: w * h }, (_, n) => (data[n * 4 + 3] > 127 ? 1 : 0));
      return { on, w, h, x: Math.round(left + path.transform.baseVal.getItem(0).matrix.e * k) + x, y: base + y, p: i * 0.9 };
    });
  }

  /** The ones that are in the water. */
  const swimming = () => koi.filter((k, i) => i < room && k.id !== wear.worn);

  function measureWords() {
    const at = pond.getBoundingClientRect();
    const boxes = [...pond.querySelectorAll(`.words p, .key${small() ? ', .name' : ''}`)].map((el) => el.getBoundingClientRect());
    quiet = [
      (Math.min(...boxes.map((b) => b.left)) - at.left) / dot, (Math.min(...boxes.map((b) => b.top)) - at.top) / dot,
      (Math.max(...boxes.map((b) => b.right)) - at.left) / dot, (Math.max(...boxes.map((b) => b.bottom)) - at.top) / dot,
    ];
    room = Math.round((W * H - (quiet[2] - quiet[0]) * (quiet[3] - quiet[1])) / 5000);
  }

  function layOut() {
    window.setDots();
    const before = [W, H];
    dot = parseFloat(getComputedStyle(pond).getPropertyValue('--dot'));
    W = Math.ceil(pond.clientWidth / dot);
    H = Math.ceil(pond.clientHeight / dot);
    if (W !== before[0] || H !== before[1]) {
      canvas.width = W;
      canvas.height = H;
      picture = pen.createImageData(W, H);
      dots = new Uint32Array(picture.data.buffer);
      measureWords();
      paint();
      for (const k of koi) { k.x *= W / before[0]; k.y *= H / before[1]; }
    }
    canvas.style.width = `${W * dot}px`;
    canvas.style.height = `${H * dot}px`;
    spell();
    measureWords();
    stale = true;
  }

  // ── the koi ──

  const TIP = [-0.383, -0.924]; // which way a pointer points, up and to the left
  const TIP_ANGLE = Math.atan2(TIP[1], TIP[0]);
  const UPRIGHT = new Set(['bear', 'bunny', 'steampunk']); // these don't point anywhere, so they float instead of swimming
  let koi = [];
  let room = 0; // for how many there is room; the first ones of js/sets.js come first
  let over = null; // the one under the mouse
  let leaving = null; // the one that was just caught, on its way to the mouse
  let mouse = null; // in dots, or null when it's somewhere else
  let onKey = false; // the mouse is on one of the two keys
  let crumb = null;
  let rings = [];

  /** What a pack's arrow looks like: its frames as dots, and the box of what they draw. */
  function bodyOf({ arrow }) {
    const frames = Array.from({ length: arrow.n }, (_, f) => wear.dots(arrow, f));
    let left = 32, top = 32, right = 0, bottom = 0;
    for (const frame of frames) {
      frame.forEach((colour, i) => {
        if (colour >>> 24 <= 24) return;
        left = Math.min(left, i & 31); right = Math.max(right, (i & 31) + 1);
        top = Math.min(top, i >> 5); bottom = Math.max(bottom, (i >> 5) + 1);
      });
    }
    const w = right - left, h = bottom - top;
    return { arrow, frames, w, h, x: left + w / 2, y: top + h / 2, long: Math.max(w, h) };
  }

  function stock() {
    koi = Object.values(wear.sets).map((set, i) => ({
      id: set.id,
      body: bodyOf(set),
      upright: UPRIGHT.has(set.id),
      x: W * (0.06 + 0.88 * ((i * 0.7549 + 0.1) % 1)),
      y: H * (0.08 + 0.84 * ((i * 0.5698 + 0.42) % 1)),
      a: chance(i, 3) * 2 * Math.PI, // which way it swims
      size: UPRIGHT.has(set.id) ? 1.25 : 1.2 + 0.45 * chance(i, 7), // dots of the pond to a dot of the cursor
      v: 9 + 6 * chance(i, 9), // dots a second
      p: i * 1.7, // so that no two move alike
      dash: 0,
      big: 1,
      there: calm.matches ? 1 : -0.12 * (i % 6), // comes up from the deep, one after the other
    }));
    // they have been swimming for a while
    for (let i = 300; i > 0; i--) swim(now() - i / 30, 1 / 30);
    stale = true;
  }

  function swim(t, dt) {
    const [left, top, right, bottom] = [quiet[0] - 34, quiet[1] - 16, quiet[2] + 34, quiet[3] + 18];
    const all = swimming();
    if (crumb && t > crumb.until) crumb = null;
    for (const k of all) {
      k.z = k.size * (small() ? 0.8 : 1);
      let x = 0, y = 0, speed = k.v; // where it would like to go, and how fast

      // away from the edge
      const edge = 26;
      if (k.x < edge) x += 1;
      if (k.x > W - edge) x -= 1;
      if (k.y < edge) y += 1;
      if (k.y > H - edge) y -= 1;

      // round the words, the more the closer it gets
      const inX = Math.min(k.x - left + 26, right + 26 - k.x), inY = Math.min(k.y - top + 22, bottom + 22 - k.y);
      if (inX > 0 && inY > 0) {
        const push = Math.min(3.2, 0.5 + Math.min(inX, inY) * 0.09);
        if (inX < inY) x += k.x < W / 2 ? -push : push;
        else y += k.y < (top + bottom) / 2 ? -push : push;
      }

      // rather out in the open than under a leaf
      for (const [px, py, r] of shade) {
        const p = k.x - px, q = k.y - py, far = Math.hypot(p, q);
        if (far < r) { x += (p / (far + 1)) * 1.1; y += (q / (far + 1)) * 1.1; }
      }

      // not too close to each other
      for (const other of all) {
        if (other === k) continue;
        const p = k.x - other.x, q = k.y - other.y, far = p * p + q * q;
        if (far < 1500) { x += (p / (far + 40)) * 13; y += (q / (far + 40)) * 13; }
      }

      // a crumb is worth hurrying for, and a mouse is worth a look, as long as it hasn't caught anybody
      const food = crumb ? Math.hypot(crumb.x - k.x, crumb.y - k.y) + 1 : Infinity;
      if (food < 170) {
        const pull = 1.1 * clamp((food - 24) / 30);
        x += ((crumb.x - k.x) / food) * pull;
        y += ((crumb.y - k.y) / food) * pull;
        speed *= 0.5 + 2.6 * clamp((food - 36) / 80);
      } else if (mouse && !wear.worn && k !== over && !k.dash) {
        const p = mouse[0] - k.x, q = mouse[1] - k.y, far = Math.hypot(p, q) + 1;
        if (far < 95) { x += (p / far) * 0.5; y += (q / far) * 0.5; }
        if (far < 60) speed *= 0.45;
      }
      if (k === over) speed = 1.5;

      // it can only turn so fast
      let by = 0.16 * Math.sin(t * 0.43 + k.p * 2) + 0.12 * Math.sin(t * 0.21 + k.p);
      if (x || y) by += turn(k.a, Math.atan2(y, x)) * Math.min(1.6, Math.hypot(x, y));
      k.a += by * dt * (1 + 3 * k.dash);
      k.x += Math.cos(k.a) * speed * dt * (1 + 7 * k.dash);
      k.y += Math.sin(k.a) * speed * dt * (1 + 7 * k.dash);
      k.dash = Math.max(0, k.dash - 0.8 * dt);
    }
  }

  // ── drawing ──

  /** A shadow: the same dot at half its light, dithered. */
  const darken = (i, x, y) => { if (fine(x, y) < 0.62) dots[i] = (0xff000000 | ((dots[i] >>> 1) & 0x7f7f7f)) >>> 0; };

  /** A koi or its shadow. Each dot near it is looked up in its picture, turned the way it swims, with a tail that wags. */
  function drawKoi(k, t, shadow = false) {
    const { body, upright } = k, z = k.z * k.big;
    const frame = body.frames[wear.frameAt(body.arrow, t + k.p)];
    const angle = upright ? 0.12 * Math.sin(t * 1.1 + k.p) : k.a;
    const cos = Math.cos(angle), sin = Math.sin(angle), [ax, ay] = upright ? [1, 0] : TIP;
    const half = (body.h * z) / 2, reach = Math.ceil(body.long * z * 0.72) + 3;
    const lift = k === over ? 3 : 0;
    const x = k.x + (shadow ? 4 + lift : 0), y = k.y + (shadow ? 8 + lift : -lift);
    for (let j = Math.max(0, Math.floor(y - reach)); j < Math.min(H, Math.ceil(y + reach)); j++) {
      for (let i = Math.max(0, Math.floor(x - reach)); i < Math.min(W, Math.ceil(x + reach)); i++) {
        const p = i + 0.5 - x, q = j + 0.5 - y, along = p * cos + q * sin;
        let across = q * cos - p * sin;
        if (!upright) {
          const tail = clamp((half * 0.55 - along) / (half * 1.6)) ** 2;
          across -= tail * z * 5.2 * Math.sin(t * (3.4 + k.v * 0.12 + k.dash * 6) - (along / half) * 1.7 + k.p);
        }
        const u = Math.floor(body.x + (along * ax - across * ay) / z), v = Math.floor(body.y + (along * ay + across * ax) / z);
        if (u < 0 || v < 0 || u > 31 || v > 31) continue;
        const colour = frame[v * 32 + u], f = fine(i, j);
        if ((colour >>> 24) / 255 <= Math.max(0.12, f * 0.98) || f > k.there) continue;
        if (shadow) darken(j * W + i, i, j);
        else dots[j * W + i] = (colour | 0xff000000) >>> 0;
      }
    }
  }

  function drawWater(t) {
    for (let j = 0; j < H; j++) {
      const row = j * W, sway = Math.round(1.6 * Math.sin(t * 0.9 + j * 0.071) + 0.7 * Math.sin(t * 1.7 + j * 0.16));
      if (sway >= 0) {
        dots.set(water.subarray(row + sway, row + W), row);
        dots.fill(water[row + W - 1], row + W - sway, row + W);
      } else {
        dots.set(water.subarray(row, row + W + sway), row - sway);
        dots.fill(water[row], row, row - sway);
      }
    }
  }

  function drawRings(t) {
    rings = rings.filter((r) => t - r.t < r.long);
    for (const r of rings) {
      for (const [late, strong] of [[0, 1], [0.3, 0.6]]) {
        const age = t - r.t - late, wide = age * r.fast, there = strong * (1 - age / r.long);
        if (wide < 1 || there <= 0) continue;
        const n = Math.ceil(wide * 9);
        for (let i = 0; i < n; i++) {
          const a = (i / n) * 2 * Math.PI, w = wide + 0.8 * Math.sin(a * 6 + r.t * 9);
          const x = Math.round(r.x + w * Math.cos(a)), y = Math.round(r.y + w * Math.sin(a));
          if (x < 0 || y < 0 || x >= W || y >= H) continue;
          const f = fine(x, y);
          if (f < there * 1.15) dots[y * W + x] = INK[f < there * 0.6 ? 6 : 5];
        }
      }
    }
  }

  function drawName(t) {
    const each = (draw) => {
      for (const l of letters) {
        const y0 = l.y + Math.round(1.1 * Math.sin(t * 1.1 + l.p));
        for (let j = 0; j < l.h + 3; j++) for (let i = 0; i < l.w; i++) draw(l, i, j, l.x + i, y0 + j);
      }
    };
    const inside = (x, y) => x >= 0 && y >= 0 && x < W && y < H;
    each((l, i, j, x, y) => { // the shadow of all of them first
      if (j < l.h && l.on[j * l.w + i] && inside(x + 5, y + 10)) darken((y + 10) * W + x + 5, x + 5, y + 10);
    });
    each((l, i, j, x, y) => { // then the letters, three dots thick
      if (!inside(x, y)) return;
      if (j < l.h && l.on[j * l.w + i]) { dots[y * W + x] = LETTER; return; }
      for (let n = 1; n <= 3; n++) if (j - n >= 0 && j - n < l.h && l.on[(j - n) * l.w + i]) { dots[y * W + x] = LETTER_SIDE; return; }
    });
  }

  let last = 0;
  let stale = true; // for people who asked for less motion, it's only drawn again when something changed

  function frame() {
    requestAnimationFrame(frame);
    const real = now();
    if (real - last < 0.0305 || (calm.matches && !stale)) return;
    const dt = Math.min(0.06, real - last), t = calm.matches ? 4 : real;
    last = real;
    stale = false;

    if (!calm.matches) swim(t, dt);
    look();
    for (const k of koi) {
      const size = k === over ? 1.22 : 1;
      k.big = calm.matches ? size : k.big + (size - k.big) * Math.min(1, dt * 10);
      k.there = Math.min(1, k.there + dt * 1.6);
    }

    const inWater = swimming();
    drawWater(t);
    drawRings(t);
    for (const k of inWater) drawKoi(k, t, true);
    for (const k of inWater) if (k !== over) drawKoi(k, t);
    drawName(t);
    if (over) drawKoi(over, t);
    for (let i = 0; i < dots.length; i++) if (plants[i]) dots[i] = plants[i];
    if (leaving) drawLeaving(t);
    pen.putImageData(picture, 0, 0);
    pond.classList.add('painted');
  }

  /** The caught koi shrinks to the size of a pointer on its way to the mouse. */
  function drawLeaving(t) {
    const { k, from } = leaving, done = (t - from) / 0.17;
    if (done >= 1 || !mouse) { leaving = null; return; }
    const e = done * (2 - done), { arrow, x, y } = k.body;
    drawKoi({
      ...k,
      x: mix(k.x, mouse[0] + (x - arrow.hx) / dot, e),
      y: mix(k.y, mouse[1] + (y - arrow.hy) / dot, e),
      a: k.a + turn(k.a, TIP_ANGLE) * e,
      z: mix(k.z * k.big, 1 / dot, e),
      big: 1,
    }, t);
  }

  // ── the mouse ──

  const place = (e) => {
    const at = pond.getBoundingClientRect();
    return [(e.clientX - at.left) / dot, (e.clientY - at.top) / dot];
  };
  const ring = ([x, y], fast = 62, long = 2.6) => { if (!calm.matches) rings.push({ x, y, t: now(), fast, long }); };

  /** The koi at a point, unless a leaf is in the way. The one already lit up keeps its place a little longer. */
  function koiAt([x, y]) {
    if (plants[Math.floor(y) * W + Math.floor(x)]) return null;
    let best = null, least = 1;
    for (const k of swimming()) {
      if (k.there < 0.5 || k.dash > 0.35) continue; // not up yet, or just let go
      const far = Math.hypot(k.x - x, k.y - y) / (k.body.long * k.z * (k === over ? 0.72 : 0.6));
      if (far < least) { least = far; best = k; }
    }
    return best;
  }

  /** Which koi is under the mouse. They swim, so this is asked for every frame and not only when the mouse moves. */
  function look() {
    over = mouse && !onKey ? koiAt(mouse) : null;
    pond.classList.toggle('over', Boolean(over));
  }

  let wake = [0, 0];
  pond.addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') return; // a finger has no pointer to put on
    mouse = place(e);
    onKey = Boolean(e.target.closest('a'));
    if (Math.hypot(wake[0] - mouse[0], wake[1] - mouse[1]) > 26) { wake = mouse; ring(mouse, 24, 0.9); }
    stale = true;
  });
  pond.addEventListener('pointerleave', () => { mouse = null; stale = true; });

  let touch = false;
  pond.addEventListener('pointerdown', (e) => { touch = e.pointerType === 'touch'; });

  pond.addEventListener('click', (e) => {
    if (e.target.closest('a') || !koi.length) return;
    const at = place(e), found = touch ? null : koiAt(at), back = koi.find((k) => k.id === wear.worn);
    if (!found && back && e.detail > 1) return; // the second half of a double click that caught one
    ring(at);
    stale = true;
    if (back && (found || !touch)) {
      Object.assign(back, { x: at[0], y: at[1], a: chance(at[0], at[1]) * 2 * Math.PI, dash: 0.9, big: 1 / dot / back.z });
    }
    if (found) {
      if (!calm.matches) leaving = { k: { ...found }, from: now() };
      wear.on(found.id);
    } else if (back) wear.on('');
    else crumb = { x: at[0], y: at[1], until: now() + 5 };
  });

  // ── go ──

  layOut();
  document.fonts.ready.then(measureWords);
  let wait = 0;
  addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(layOut, 80); });
  wear.ready.then(stock, () => {}); // without the picture it's still a pond, only an empty one
  frame();
})();
