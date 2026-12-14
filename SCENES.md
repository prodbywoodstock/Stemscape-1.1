# How to make a scene (a theme)

A scene is one file in `scenes/`, listed in `index.html` (after any change, raise the `?v=` number there, or browsers may show the old version). That is all it takes to appear in the theme menu, which previews every
theme live with the user's own song, at about 220 px wide. The menu comes after loading, and the Theme button returns to it.
The controls next to the menu are the same ones as in a theme, but there they change every theme at once, and Export makes one MP4 for each ticked theme.
**`scenes/train-map.js` (Metro map) is the benchmark**, and `scenes/basic-notes.js` is the plain one. `botanical.js`, `birds.js` and `vending.js` show three different ways to dress the same behaviour.
`mountains.js`, `printshop.js`, `cats.js`, `aquarium.js`, `city.js`, `ramen.js` and `marbles.js` go further: material, texture, characters and one growing picture instead of objects that light up. A new scene is done when it stands next to it without looking weaker.

## The benchmark

A new theme is **the Metro map's behaviour with different art**. Start by copying `scenes/template.js`, which already behaves this way.

| Stays the same in every theme | Where it lives |
| --- | --- |
| 1080 x 1920, one exact cycle, MP4 export, loop on, stems auto-named | `app.js`, nothing to do |
| Each stem has Visual, Sound and Remove (both) buttons in the controls; one stem always stays visible | `app.js`; use `toLines` and `midi.notes`, never `midi.parts`, to see what is visible |
| A muted stem is taken out of the recording using its notes (approximate, and more so for audio alone), and out of MIDI-only sound exactly | `unmix.js`, nothing to do |
| Light and Dark buttons in the controls; the choice is remembered per theme and used in previews and export | `app.js` has the switch; the theme has `LOOKS.light`, `LOOKS.dark` and `starts` |
| A stem keeps its colour when others are removed | `COLORS[line.tint]`, eight colours per theme |
| The user can pick a colour per stem and for the drums, and save it with the looks and the camera as a style | `wear` takes its palette through `tinted(LOOKS[look])`; list `looks: LOOKS` in `SCENES.push`; words on a stem's colour use `wordsOn`, because that colour can be anything |
| Opens on Whole picture, punch 0 and sway 0. Other shots: closeness 0.5, punch 0.4, sway 0.3 | `app.js`, nothing to do |
| All five camera shots, landing on the bars and the beat | `planCamera`, `cameraAt`, `beatsOf` |
| Title, credit, BPM, key, and the board: notes with up and down arrows, vocals as live frequencies, drums as K S H pads | `headerSize`, `boardOf`, `extraKeys`, `drawHeader` |
| **Vocals and drums are hits and frequencies, never notes.** Each has its own thing in the picture that visibly reacts the moment it hits (a singer, a sign, mushrooms) | `toLines` gives `voice` and `drums` apart from `lines`; then `sung`, `voiceBars`, `soundWaves`, `stayPut`, and `drumKit`, `struck` |
| Up is always higher, bigger jumps are further apart, bass low and lead high | `spreadPitches` |
| A note swells on the hit, stays filled while it sounds, sends out one ring, then settles | `notePulse` |
| The note's name is on its mark, at least 18 px in radius when named | the theme, see `template.js` |
| Things appear the first time they are played and stay, so the last frame is the whole song | the theme, from `opens` |
| Audio alone: the stems are Vocals, Melody, Harmony, Bass and Drums, never frequency bands and never "Other" | `listen.js`, nothing to do |
| Audio alone never stands still while something sounds: held or repeated notes are struck again on the next rise or beat | `keepMoving` in `listen.js`, nothing to do |
| Calm: one effect per event, no counters, few labels | the theme |

**Free to change:** the idea, setting, colours, type, shapes, materials, how marks are laid out from side to side, how things travel between
notes, what drums and song progress look like, and small details.

Two rules about changing shared code: the Metro map must not change by accident, and a setting that works well in one theme belongs in the shared tools, not in that theme.

## The contract

```js
(() => {
  function prepare(song, w, h, look) { wear(look); ... return plan; }   // once per song and look: all layout and timing
  function draw(g, w, h, f, plan) { wear(f.look); ... }                 // one frame, from f alone
  SCENES.push({ id: 'my-scene', name: 'My scene', starts: 'light', looks: LOOKS, prepare, draw });
})();
```

- **The picture is always 1080 x 1920 (9:16).** The preview is the same drawing scaled down, and the MP4 export is the same drawing, frame by frame.
- Keep text inside 72 px side margins, the title near y = 150, and nothing important in the bottom 130 px, where apps put captions.
- `song`: `{ info, midi, audio, duration }`, already trimmed to one cycle, with empty stems removed. `song.midi`: `{ notes, parts, bars, duration }`.
  A note is `{ pitch, vel 0..1, start, end, part, drum }`, in seconds. 
  Audio-only songs arrive in the same shape from `listen.js`, with the parts it recognised: Vocals, Melody, Harmony, Bass, Drums (only those that are there).
  An unclear sound joins the closest part and a minor one is left out. `midi.heard` is true and each part also has `energy(t)` (0..1). Vocals arrive as `voice` from `toLines`, the others like any stems.
- `f`: `t`, `duration`, `info` (`title`, `credit`, `bpm`, `key`: show all four, read them every frame, any may be empty), `active` (notes sounding now), `visible(from, to)`, `bands` (64, 0..1), `wave`, `level` (0..1), `camera` (settings).
- **`draw` keeps no state between frames and uses no randomness or clock.** No counters, particles or easing carried over. Seeking, looping,
  the theme previews and the export all depend on it. Work out "how long since" from the note list instead (`countUntil`).
- **Support the camera.** In `prepare`, call `planCamera({ grow, targets, view, bars, duration })`; in `draw`, `cameraAt(plan.camera, f.camera, t, plan.beats)`
  gives `{ x, y, zoom, turn }`. That provides every shot type. `targets` are the moving things worth riding along with, one per stem, in `song.midi.parts` order.

- **Every theme has a light and a dark look.** `LOOKS` holds both, with the same names in each, and `wear(look)` is the first line of `prepare` and `draw`.
  `starts` is the one the idea was designed in. Choose the other by hand (the same place at night, or by day), never by inverting. No colour may be
  written outside `LOOKS`, and the look changes colours only, never layout. Write colours as `#rrggbb`. Drum things use `DRUMS`.
- **Use the shared title block.** `drawHeader` shows the title, credit, BPM, key and the board of current notes; `headerSize`, `boardOf` and `extraKeys` prepare it.
  Give it fitting lettering with `type`: a font and colour for the title, and one of `MARKS` in front of the stem names. Keep it slight, and always end the font list with `${FONT}`.
  Pass the theme's own colours and font.

`kit.js` has the parts to reuse: `toLines` (any song into up to 8 named lines, plus drums and the voice), `splitVoices`, `onsets`, `barAt`, `beatsOf`,
`spotsOf` (one mark per pitch, with its visits), `rideAlong` (camera targets from those marks), `drumKit` / `struck` (kick, snare, hat and how hard they were just hit), `mix` (two colours),
`chance` (the same luck every time), `speckle` (grain), `painted` (a costly picture made once, in `prepare`),
**safe area**: `SAFE` in kit.js is what Shorts, Reels and TikTok cover with their own buttons. `viewOf(head, w, h)` gives the room for the picture: lay a theme out on w x view.h as always,
the camera shrinks it to fit between the header and the captions. Paint backgrounds about 250 further out on every side.
**looking ahead**: a glide sets off `early(note)` seconds before its note and lands on it (`glideAt`), and a solo is complete on its first beat. Nothing may start moving only when the note starts.
**solo moments**: draw the stems with `spotlight(g, m.lines, line => …)` instead of a loop, and things of one stem with `[thing]`. While one stem plays alone, the others fade to 10%
and `line.stage` of the soloist goes up to 1.6. Multiply small extras by `beside(line.part)`. `solosOf` in kit.js holds the rule.
**order and lead**: `toLines` gives the stems from the bass to the highest lead, so place them left to right or bottom to top in that order. `line.stage(t)` (also on notes) is 0 to 1,
how much a stem leads right now: let its size follow it a little. Every theme starts empty at t = 0 and builds up in about a second. In the last second everything leaves the way it came: multiply sizes by `stays(t)` (1, then down to 0 at the end);
`render` melts the last moments into the first frame, so every loop is seamless. Notes never cover each other: give each stem its own lane. Old things leave the picture soon after their note,
**velocity and glides** (MIDI only; nothing happens for audio): `notePulse` already swells with velocity, `weight(note)` is how big a note's own mark is,
`cameFrom(note)` the pitch it slides in from or null, `glideAt(note, t)` how far, `glides(g, line, t, between(line), { head })` draws the trail (`head` is what travels along it),
**depth** (light from the top left): `lit`, `litX`, `orb` (fills that make a flat shape round), `softSpot` and `boxShadow` (cheap shadows), `haze` (glow),
`gloss` (shine on a ball already drawn), `cloud`; `lift`/`flat` is a true blurred shadow and costs about 2 ms each, so only for odd shapes,
`countUntil`, `makePath` / `tracePath` / `crossings`, `placeLabels`, `planCamera` / `cameraAt`, easing (`easeOut`, `easeInOut`, `popIn`), `fitText`, `wrapText`.
Add to it when a second scene needs something; leave one-off things in the scene.

## Turning an idea into a scene

1. **Find the rule.** A familiar thing, unrelated to music, that the song operates. Write the mapping as plain sentences at the top of
   the file: what is a part, a note, pitch, loudness, length, a chord, a drum hit, a bar? It should be explainable in one breath.
2. **Every note does something visible, and lands on its start time.** Things that travel leave early and *arrive* on the beat.
3. **Pitch must be readable at a glance.** Up is always higher, bigger jumps look bigger, and the note playing now is named and stands out.
   The first map was hard to follow because its lines ran in any direction.
4. **It accumulates.** The song should leave something behind, so the last frame is a picture worth saving.
5. **Keep it bounded.** The layout depends on the kind of music (parts, pitches), not its length. Five minutes must still fit.
6. **Commit to the real object's own design language** (its colours, type, conventions). Not a generic dark glow with neon.
7. **One or two small true details** (the train map has the boat showing progress, and arrows on the trains).
8. **Then take things away.** The first version was too busy. One effect per event, only the labels that matter, no counters or
   decoration that repeats what is already shown.
