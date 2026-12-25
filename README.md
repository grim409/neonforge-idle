# NEONFORGE // SECTOR-09

A cyberpunk pixel-art idle game for phones and tablets. You run a smuggler's factory in a rain-soaked high-rise: every assembly line you unlock is lowered onto the tower as a new glowing floor, while the sentry on the roof holds off the repo company's drones.

## How it plays

- **Build up.** Eight assembly lines, from Scrap Bots to the Singularity Core. Lines jump at levels 10, 25, 50, 100 and beyond. Crates ride the shaft down to the trucks, which pay out when they leave.
- **Hold the lever.** Overclocking multiplies everything. Let go in the gold zone for a steam payout; hold too long and it overheats.
- **Hold the roof.** Raids never stop. Every wave raises income for the run, and every tenth is a boss. If the shield breaks you drop a few waves and hold there until the sentry is stronger. The sentry starts as one small gun. Damage upgrades mount more of them until seven stand along the roof, and only then do they start to grow.
- **Think long.** 33 tech upgrades per run, three jobs open at once, permanent labs that research in real time (even while you're away), 37 medals, radio calls and gold couriers.
- **Reboot.** Trade the run for Ψ, worth +5% income each, forever. Beat enough waves to open harder districts that pay far more. Each of the eight has its own sky, skyline, weather, street and soundtrack.

Controls: touch or mouse. On a keyboard, Space is the lever, 1–5 open the decks and Esc closes them.

## Running it

There is no build step. Serve the folder and open it:

```
python3 -m http.server 8000
```

## Code map

| File | What it does |
| --- | --- |
| `src/data.js` | All content and every balance number (`BAL`) |
| `src/engine.js` | Game rules, saving, offline progress. No DOM, so it also runs in Node |
| `src/ui.js`, `src/styles.css` | HUD, decks, lever, tutorial, dialogs |
| `src/renderer.js` | The tower: camera, floors, raids, trucks, particles |
| `src/pixelkit.js` | Low-res pixel pipeline: shaders, lighting, dithering, pixel fonts |
| `src/models.js` | Machines, the eight rooms and their crews, sentry, drones and vehicles, built from code |
| `src/places.js` | The eight districts: colours, skylines, weather, streets |
| `src/icons.js`, `src/sprites.js` | UI icons and character portraits |
| `src/audio.js` | Synthesised sound effects |
| `src/music.js` | The soundtrack, composed live: one track per district, no audio files |

## Tools

```
node tools/check.js                 # engine rules, saves, music, districts and edge cases
node tools/balance.js active 10     # play 10 simulated hours; also: casual, idle
```

Run `balance.js` after touching a number in `data.js`. It prints when each floor, tech and district is reached, and how much each reboot helped.

Fonts: Jersey 10 and Pixelify Sans, both under the SIL Open Font License (see `vendor/fonts`).
