# Cursors website

<a href="https://buymeacoffee.com/rohzzn"><img src="https://raw.githubusercontent.com/rohzzn/.github/main/coffee.gif" width="262" alt="Buy me a coffee"></a>

The landing page for [Cursors](https://github.com/rohzzn/cursors), one-click cursor packs for Windows. It is one screen:
a koi pond in which nineteen real packs swim. Click one and it is your pointer on the page, animated ones included. Click
the water and it goes back in. Click the water with nothing caught and they come to look.

## Files

- `index.html`, `css/pond.css`: the page. The name is an SVG in it, so it is there before the scripts are, and without
  them.
- `js/pond.js`: paints the pond dot by dot on a canvas and moves what swims in it.
- `js/wear.js`: wears a pack. Browsers can't play Windows `.ani` cursors, so animated packs are played by stepping two
  CSS custom properties through their frames at the timings the pack sets.
- `js/keys.js`: asks GitHub for the newest release and the number of stars. `index.html` has both as they were when it
  was written, for when GitHub doesn't answer.
- `js/sets.js`, `cursors.webp`: the packs, written by the export below. Don't edit by hand.
- `fonts/hill-bold.woff`: the pixel letters, drawn for this page and its relatives.
- `pond.png`: the picture that shows when somebody shares the link.
- `tools/export_cursors.py`: turns `.cur` and `.ani` files into one picture of all frames, with their hotspots and
  timings.

## Changing the packs

The list is `PACKS` at the top of `tools/export_cursors.py`. Bundled packs come from a checkout of the Cursors repo;
community sets are fetched from their rw-designer.com pages. Only use community sets whose authors released them
to the public domain or under an open license, and keep franchise characters out.

```bash
python tools/export_cursors.py ../cursors/packs .
```

Needs Python 3 with Pillow. It prints the rows for the table below. Packs that don't point anywhere, like the bear, are
listed as `UPRIGHT` in `js/pond.js`: they float instead of swimming.

## Preview locally

```bash
python -m http.server 5180
```

Open http://localhost:5180. The page needs to be served, not opened as a file, for the cursors to load.

## Credits

Every pack belongs to its author. The bundled packs are redistributed under their own licenses as listed in the Cursors
repo's [`packs/NOTICE.md`](https://github.com/rohzzn/cursors/blob/main/packs/NOTICE.md); the community sets were released
to the public domain. The letters of the name are Satoshi Black by the Indian Type Foundry.

| Pack | Author | License |
| --- | --- | --- |
| [Lightning Plasma](https://www.rw-designer.com/cursor-set/lightning-plasma) | Censor_Not | Public domain |
| [Internal Combustion](https://www.rw-designer.com/cursor-set/internal-combustion-animated-) | Censor_Not | Public domain |
| [Glitch](https://www.rw-designer.com/cursor-set/szubidub-s-glitch-pack) | Szubidub | Public domain |
| [Psychedelic](https://www.rw-designer.com/cursor-set/psychedeliic-animated) | Censor_Not | Public domain |
| [Rainbow Modern](https://github.com/ful1e5/Bibata_Cursor_Rainbow) | Kaiz Khatri (ful1e5) | GPL-3.0-only |
| [Bee](https://github.com/ful1e5/Bibata-Bee-Cursor) | Kaiz Khatri (ful1e5) | GPL-3.0-only |
| [Kawaii Little Bear](https://www.rw-designer.com/cursor-set/kawaiilitbearmimidestino) | NaLexnu | Public domain |
| [Sparkly Bunny](https://www.rw-designer.com/cursor-set/bunnysparkle) | Lights | Public domain |
| [Banana](https://github.com/ful1e5/banana-cursor) | Kaiz Khatri (ful1e5) | GPL-3.0-only |
| [Catppuccin Mocha](https://github.com/catppuccin/cursors) | Catppuccin, based on Volantes by varlesh | GPL-2.0-only |
| [Neon Magenta](https://github.com/ful1e5/Bibata_Cursor) | Kaiz Khatri (ful1e5); neon glow by Cursors | GPL-3.0-only |
| [Electric Cyan Blue Fire](https://www.rw-designer.com/cursor-set/electric-cyan-blue-fire) | TheCurGuy | Public domain |
| [Purple Glowing](https://www.rw-designer.com/cursor-set/purple-glowing) | Diamond | Public domain |
| [Pixel](https://kenney.nl/assets/cursor-pixel-pack) | Kenney (kenney.nl) | CC0-1.0 |
| [Retrosmart Terminal](https://github.com/useless-anvil/retrosmart-cursor) | Manuel Domínguez López, useless-anvil | GPL-3.0-only |
| [Steampunk](https://www.rw-designer.com/cursor-set/steampunk-cursors) | JDDellGuy | Public domain |
| [Space Theme](https://www.rw-designer.com/cursor-set/space-theme) | nightklp | Public domain |
| [macOS](https://github.com/ful1e5/apple_cursor) | Kaiz Khatri (ful1e5) | GPL-3.0-only |
| [Ghost](https://github.com/silica-dev/Bibata_Cursor_Translucent) | silica-dev, based on Bibata by Kaiz Khatri (ful1e5) | GPL-3.0-only |

Not affiliated with Microsoft.
