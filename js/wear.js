// Wears a pack: its arrow on the page and its hand on everything that can be clicked. Browsers can't play Windows .ani
// cursors, so animated packs are played here by stepping two CSS variables (--arrow and --hand, used in css/pond.css)
// through their frames at the timings the pack itself sets. The frames are all in cursors.webp; js/sets.js says where.
window.wear = (() => {
  const SETS = Object.fromEntries(window.CURSOR_SETS.map((set) => [set.id, set]));
  const VARS = { arrow: ['--arrow', 'default'], hand: ['--hand', 'pointer'] };
  const SIZE = 32, ROW = 32;
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const page = document.documentElement;

  const sheet = new Image();
  sheet.src = 'cursors.webp';

  let every = null; // all the dots of the picture, read once
  /** The dots of one frame, 32 by 32. */
  function dots(role, frame) {
    if (!every) {
      const canvas = document.createElement('canvas');
      canvas.width = sheet.naturalWidth;
      canvas.height = sheet.naturalHeight;
      const pen = canvas.getContext('2d', { willReadFrequently: true });
      pen.drawImage(sheet, 0, 0);
      every = new Uint32Array(pen.getImageData(0, 0, canvas.width, canvas.height).data.buffer);
    }
    const i = role.at + frame, wide = ROW * SIZE, from = Math.floor(i / ROW) * SIZE * wide + (i % ROW) * SIZE;
    const out = new Uint32Array(SIZE * SIZE);
    for (let y = 0; y < SIZE; y++) out.set(every.subarray(from + y * wide, from + y * wide + SIZE), y * SIZE);
    return out;
  }

  /** The frame a role shows after some seconds. */
  function frameAt(role, seconds) {
    if (role.n < 2 || calm.matches) return role.steps ? role.steps[0][0] : 0;
    if (!role.steps) return Math.floor((seconds * 1000) / role.ms) % role.n;
    role.long ??= role.steps.reduce((sum, [, ms]) => sum + ms, 0);
    let left = (seconds * 1000) % role.long;
    for (const [frame, ms] of role.steps) if ((left -= ms) < 0) return frame;
    return 0;
  }

  const links = new Map();
  const images = []; // kept, so that the browser keeps the frames ready
  function link(role, frame) {
    const i = role.at + frame;
    if (!links.has(i)) {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = SIZE;
      canvas.getContext('2d').drawImage(sheet, (i % ROW) * SIZE, Math.floor(i / ROW) * SIZE, SIZE, SIZE, 0, 0, SIZE, SIZE);
      links.set(i, canvas.toDataURL());
      const image = new Image();
      image.src = links.get(i);
      images.push(image);
    }
    return links.get(i);
  }

  const timers = {};
  let worn = '';

  /** Puts a pack on, or takes it off again with ''. */
  function on(id) {
    worn = id;
    for (const [part, [name, plain]] of Object.entries(VARS)) {
      clearTimeout(timers[part]);
      const role = SETS[id]?.[part];
      if (!role) { page.style.removeProperty(name); continue; }
      const steps = role.steps ?? Array.from({ length: role.n }, (_, i) => [i, role.ms]);
      steps.forEach(([frame]) => link(role, frame)); // every frame ready before it is needed
      let i = 0;
      const step = () => {
        const [frame, ms] = steps[i];
        page.style.setProperty(name, `url("${link(role, frame)}") ${role.hx} ${role.hy}, ${plain}`);
        if (steps.length < 2 || calm.matches) return;
        i = (i + 1) % steps.length;
        timers[part] = setTimeout(step, ms);
      };
      step();
    }
  }

  return { ready: sheet.decode(), sets: SETS, dots, frameAt, on, get worn() { return worn; } };
})();
