# amirshayanorfi.com

**The site is a door.** A visitor knocks at a wall as high as the night, looks in through a hatch, and falls in one unbroken take through the round openings in the films: a pupil, water, a rusted mirror, a guitar, a carpet, a coat, a ring of cold fire, ink. At the bottom is a wall where every door is a film, then the man who made them, then the same door again, which opens if you ask to come in.

## Rules
- One idea, kept everywhere: hatches are square, doors are planks, nothing else is decorated. No cards, no rounded corners, no gradients as ornament.
- Two typefaces: Archivo (condensed for titles, normal width for text) and Noto Nastaliq Urdu for the Persian titles. Both live in `/f/` with their licences.
- Palette from the films: night `#0c0d0e`, plank wood, bone light `#f3e9d6`, and the colour of whichever film the visitor is in.
- Film titles are written into the picture of their own world (light, water, rust, ink). The Persian title is the image; the English title is the text.
- Motion answers the visitor: scroll moves the camera, the pointer touches the water, the rust and the strings. Sound is off until asked for. With reduced motion, or without WebGL2, the same pages stand still and stay complete.
- His name stays on every page and small in the corner of every film.

## Files
| Path | What it is |
|---|---|
| `_build/films.json` | The twenty films: titles, texts, credits, files, frames, hatch position on the door |
| `_build/build.py` | Writes `index.html`, the film pages, the showreel, `404.html`, `sitemap.xml`, `robots.txt` and copies the styles and scripts |
| `_build/src/` | `site.css`, `worlds.js` (the films as depth plates), `dive.js` (the WebGL2 camera), `sound.js`, `site.js`. Edit these, never the copies in the root |
| `a/` | Pictures of the worlds (`_w` wide, `_t` tall), the door, the share picture |
| `d/` | Pictures behind the doors, the portrait, posters of the newest films |
| `previews/` | Silent loops that play behind an open door |
| `assets/stills/` | Four frames for each film page |

`/assets/site.css`, `/assets/site.js` and `/assets/fonts/` belong to the private page only. Leave them as they are.

## Adding a film
1. Put the film in the root as `vN.mp4` (H.264, 1080 x 1920, faststart), its four frames in `assets/stills/sN_1..4.jpg`, a door picture `d/<slug>.webp` (480 wide), a poster and a ten second silent loop in `previews/<slug>.mp4`.
2. Add it at the top of `_build/films.json`. `hatch` is `[x %, y %, width %]` of the square opening on its door: put it on the eyes.
3. Run `python3 _build/build.py`, look at the home page and the film page on a desktop and on a phone, then commit and push `main`. Vercel publishes it.

The email link appears only when `/contact.json` exists.
