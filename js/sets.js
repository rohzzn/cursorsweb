// Written by tools/export_cursors.py, not by hand. For each pack, its arrow and its hand: the first frame in
// cursors.webp and how many follow, the dot that points, and how long a frame stays (or, where the frames
// don't simply play in order, every step as [frame, milliseconds]).
window.CURSOR_SETS = [
  {"id": "plasma", "name": "Lightning Plasma", "arrow": {"at": 0, "n": 9, "hx": 0, "hy": 0, "ms": 100}, "hand": {"at": 9, "n": 9, "hx": 8, "hy": 0, "ms": 100}},
  {"id": "fire", "name": "Internal Combustion", "arrow": {"at": 18, "n": 25, "hx": 0, "hy": 0, "ms": 33}, "hand": {"at": 43, "n": 25, "hx": 8, "hy": 0, "ms": 33}},
  {"id": "glitch", "name": "Glitch", "arrow": {"at": 68, "n": 18, "hx": 6, "hy": 0, "steps": [[0, 167], [1, 167], [2, 167], [3, 167], [4, 167], [0, 167], [5, 167], [0, 167], [0, 167], [6, 167], [7, 167], [8, 167], [9, 167], [10, 167], [8, 167], [11, 167], [8, 167], [12, 167], [13, 167], [14, 167], [15, 167], [16, 167], [17, 167]]}, "hand": {"at": 86, "n": 8, "hx": 10, "hy": 5, "steps": [[0, 167], [0, 167], [1, 167], [2, 167], [3, 167], [0, 167], [4, 167], [0, 167], [5, 167], [0, 167], [6, 167], [7, 167]]}},
  {"id": "psychedelic", "name": "Psychedelic", "arrow": {"at": 94, "n": 50, "hx": 8, "hy": 0, "ms": 50}, "hand": {"at": 144, "n": 32, "hx": 8, "hy": 0, "ms": 83}},
  {"id": "rainbow", "name": "Rainbow Modern", "arrow": {"at": 176, "n": 34, "hx": 1, "hy": 1, "ms": 33}, "hand": {"at": 210, "n": 34, "hx": 1, "hy": 1, "ms": 33}},
  {"id": "bee", "name": "Bee", "arrow": {"at": 244, "n": 12, "hx": 1, "hy": 1, "ms": 33}, "hand": {"at": 256, "n": 12, "hx": 1, "hy": 1, "ms": 33}},
  {"id": "bear", "name": "Kawaii Little Bear", "arrow": {"at": 268, "n": 3, "hx": 2, "hy": 7, "steps": [[0, 333], [0, 333], [0, 333], [1, 167], [2, 167], [0, 333], [0, 333], [0, 333]]}, "hand": {"at": 271, "n": 3, "hx": 14, "hy": 0, "steps": [[0, 333], [0, 333], [0, 333], [1, 167], [2, 167], [0, 333], [0, 333], [0, 333]]}},
  {"id": "bunny", "name": "Sparkly Bunny", "arrow": {"at": 274, "n": 6, "hx": 1, "hy": 2, "ms": 83}, "hand": {"at": 280, "n": 2, "hx": 0, "hy": 0, "steps": [[0, 83], [1, 83], [1, 83], [1, 83], [0, 83], [0, 83]]}},
  {"id": "banana", "name": "Banana", "arrow": {"at": 282, "n": 1, "hx": 4, "hy": 4}, "hand": {"at": 283, "n": 1, "hx": 3, "hy": 3}},
  {"id": "mocha", "name": "Catppuccin Mocha", "arrow": {"at": 284, "n": 1, "hx": 2, "hy": 2}, "hand": {"at": 285, "n": 1, "hx": 13, "hy": 7}},
  {"id": "magenta", "name": "Neon Magenta", "arrow": {"at": 286, "n": 1, "hx": 6, "hy": 3}, "hand": {"at": 287, "n": 1, "hx": 10, "hy": 3}},
  {"id": "bluefire", "name": "Electric Cyan Blue Fire", "arrow": {"at": 288, "n": 16, "hx": 0, "hy": 0, "ms": 167}, "hand": {"at": 304, "n": 16, "hx": 0, "hy": 0, "ms": 167}},
  {"id": "purple", "name": "Purple Glowing", "arrow": {"at": 320, "n": 22, "hx": 0, "hy": 0, "steps": [[0, 167], [0, 167], [0, 167], [0, 167], [1, 83], [2, 83], [3, 83], [4, 83], [5, 83], [6, 83], [7, 83], [8, 83], [9, 83], [10, 83], [11, 83], [12, 83], [13, 83], [14, 83], [15, 83], [16, 83], [17, 83], [18, 83], [19, 83], [20, 83], [21, 83], [0, 83]]}, "hand": {"at": 342, "n": 19, "hx": 13, "hy": 7, "steps": [[0, 167], [0, 167], [0, 167], [0, 167], [1, 167], [2, 167], [3, 167], [4, 167], [5, 167], [6, 167], [7, 167], [8, 167], [9, 167], [10, 167], [11, 167], [12, 167], [13, 167], [14, 167], [15, 167], [16, 167], [17, 167], [18, 167]]}},
  {"id": "pixel", "name": "Pixel", "arrow": {"at": 361, "n": 1, "hx": 2, "hy": 0}, "hand": {"at": 362, "n": 1, "hx": 8, "hy": 2}},
  {"id": "terminal", "name": "Retrosmart Terminal", "arrow": {"at": 363, "n": 1, "hx": 0, "hy": 0}, "hand": {"at": 364, "n": 1, "hx": 0, "hy": 2}},
  {"id": "steampunk", "name": "Steampunk", "arrow": {"at": 365, "n": 40, "hx": 0, "hy": 0, "ms": 33}, "hand": {"at": 405, "n": 40, "hx": 13, "hy": 0, "ms": 33}},
  {"id": "space", "name": "Space Theme", "arrow": {"at": 445, "n": 7, "hx": 0, "hy": 0, "ms": 167}, "hand": {"at": 452, "n": 14, "hx": 4, "hy": 0, "ms": 117}},
  {"id": "macos", "name": "macOS", "arrow": {"at": 466, "n": 1, "hx": 6, "hy": 3}, "hand": {"at": 467, "n": 1, "hx": 7, "hy": 4}},
  {"id": "ghost", "name": "Ghost", "arrow": {"at": 468, "n": 1, "hx": 8, "hy": 4}, "hand": {"at": 469, "n": 1, "hx": 14, "hy": 8}},
];
