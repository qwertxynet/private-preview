# Max Plankar edition, playable

A playable 3D simulation of a wooden box instrument: two rows of twelve piano keys, an eight fret guitar neck, strings to strum, a bow strip, drones and a bellows, plus a 16 step sequencer that can loop everything with your own sound files.

Open `index.html` in a browser (serve the folder with any static server, for example `python3 -m http.server`, so the files load).

## Computer keys

| Key | What it does |
| --- | --- |
| Z to M | Lower notes, with sharps on the row above |
| Q to U | Higher notes, with sharps on the numbers |
| Shift | Hold for vibrato |
| Space | Play or stop the sequencer |
| Enter | Record |
| Left / Right arrows | Hold to bend every note down or up, like a pitch bend wheel; it glides back when you let go |
| 1 / 0 | Same as the left and right arrows |
| Down arrow | Hold and let go to pump the bellows |

The pitch bend range can be set to 1, 2 or 12 semitones with the buttons on the page.

## Files

- `index.html`: the page
- `sim.js`: the instrument, controls and sequencer
- `sound.js`: the sound engine
- `model.js`: the 3D model (about 9 MB)
- `paper.jpg`, `walnut.jpg`: textures
