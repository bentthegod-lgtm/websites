# Short-form editor (Remotion)

Turns one clip plus one JSON config into a finished 9:16 short (1080×1920, 30 fps):

- the clip framed in the upper-middle, over a blurred and darkened copy of itself (or a gradient)
- a hook header that stays on screen the whole video: white box(es) on top, red pill underneath
- synced captions in bold uppercase with an outline and drop shadow, optional speaker tags (like `CLERK` or `DEALER`) and highlighted words in red or yellow
- quick cuts and reordering, cutaways (show another moment while the dialogue keeps playing), zoom punches, and optional background music that ducks under dialogue

All text stays inside the area that TikTok, Reels and Shorts don't cover with their buttons and captions.

![layout](docs/layout.png)

## Setup (once)

Install [Node.js](https://nodejs.org) 20.19 or newer, then in this folder:

```bash
npm install
```

The first render downloads a headless Chrome automatically.

## Make a video

1. Put your clip (and music, if any) in `public/media/`, for example `public/media/my-clip.mp4`.
2. Copy `projects/sample.json` to `projects/local/my-clip.json`. The `projects/local/` and `public/media/` folders are ignored by git, so your footage and scripts stay private.
3. Edit the config: set `video.src` to `"media/my-clip.mp4"`, write your title lines, and add captions.
4. Preview it, and scrub the timeline to check timing:

   ```bash
   npm run dev -- --props=projects/local/my-clip.json
   ```

5. Render the MP4:

   ```bash
   npm run render -- projects/local/my-clip.json
   ```

   This writes `out/my-clip.mp4`. To render only part of it for a quick check, add frames: `npm run render -- projects/local/my-clip.json out/test.mp4 --frames=0-150`.

`projects/sample.json` works as-is. It uses Remotion's public demo clip, so you can run `npm run dev` straight after installing to see the layout.

## How time works

**Every time in the config is in seconds of your original clip.** Captions, zooms and cutaways are attached to moments in the source. When you reorder or trim clips with `edit.cuts`, they move with their moment automatically, and you never recalculate timestamps.

To find a timestamp, play your clip in any player, or open the preview and read the time under the playhead before you add cuts.

## Config reference

Everything except `video.src` is optional. Leave a field out to use the default shown.

### `video`

| field | default | what it does |
|---|---|---|
| `src` | (required) | File in `public/` (`"media/clip.mp4"`) or an `https://` URL |
| `crop` | whole frame | `{ "x", "y", "width", "height" }` in source pixels: use only this part of the clip. Use it for clips that already have bars or burned-in text. |
| `volume` | `1` | Dialogue volume |

### `layout`

| field | default | what it does |
|---|---|---|
| `videoTop` | `470` | Top edge of the framed video on the 1080×1920 canvas |
| `videoWidth` / `videoHeight` | `1080` / `810` | Size of the video frame. The clip fills it like `object-fit: cover`. |
| `background.type` | `"blur"` | `"blur"` (blurred copy of the clip) or `"gradient"` |
| `background.blur` / `darken` | `46` / `0.45` | Blur radius in px, and how dark the fill is (0–1) |
| `background.gradient` | `["#1c1c22", "#050507"]` | Top and bottom colors for `"gradient"` |

### `title` (the persistent hook header)

| field | default | what it does |
|---|---|---|
| `line1` | `""` | Hook text in the white box. Long text wraps, and each line gets its own box. Use `\n` to choose the break. |
| `line2` | `""` | Twist or rule text in the red pill. Leave it empty to hide the pill. |
| `top` | `190` | Distance from the top of the canvas |
| `maxWidth` | `820` | Wrap width |
| `gap` | `10` | Space between the white box and the pill |
| `line1Style` | white bg, black text, 66px, weight 700 | `{ background, color, fontSize, fontWeight, paddingX, paddingY, radius }` |
| `line2Style` | `#D7191F` bg, white text, 42px, weight 800 | Same fields |

### `captions`

```json
"captions": {
  "speakers": { "CLERK": { "pillColor": "#E0262B", "boxed": true } },
  "items": [
    { "start": 3.2, "end": 4.4, "text": "IT'S A *FEATURE*." },
    { "start": 5.0, "end": 6.4, "text": "SEE, IT STILL HAS THE TAG.", "highlight": ["tag"] },
    { "start": 6.6, "end": 8.0, "text": "Sir, we don't sell mattresses.", "speaker": "CLERK" },
    { "start": 8.2, "end": 9.8, "text": "YEAH, I GOT YOU.", "highlight": [{ "word": "got", "color": "#FFD400" }] }
  ]
}
```

- `items[]`: `start`, `end` (source seconds) and `text`. Optional fields:
  - `speaker` shows that speaker's tag above the line
  - `highlight` takes extra words to color, as `"TAG"` or `{ "word": "TAG", "color": "#FFD400" }`
- `*word*` inside `text` colors that word with `style.highlightColor`. Punctuation outside the stars stays white.
- `speakers.<NAME>` fields:

  | field | default | what it does |
  |---|---|---|
  | `label` | the key | Text in the tag |
  | `pillColor` / `pillTextColor` | red / white | Tag colors |
  | `boxed` | `true` | `true` shows the line as sentence-case text in a dark box. `false` keeps the main caption look. |
  | `uppercase` | `false` | Uppercase the line |

- `srt`: an `.srt` file in `public/`, added to `items`. A line like `CLERK: Sir, no` sets the speaker, if `CLERK` is in `speakers`.
- `style`:

  | field | default |
  |---|---|
  | `top` | `1312` |
  | `maxWidth` | `840` (keep at or below this to stay clear of the side buttons) |
  | `fontSize` / `fontWeight` | `64` / `800` |
  | `color` / `highlightColor` | white / `#FF3B3B` |
  | `uppercase` | `true` |
  | `strokeColor` / `strokeWidth` | black / `3` |
  | `shadow` | `"0 4px 14px rgba(0,0,0,0.8)"` |
  | `condense` | `0.85` (narrows the letters for a condensed look; `1` turns it off) |
  | `popFrames` | `4` (pop-in length; `0` turns it off) |
  | `boxedFontSize` | `46` |

**No captions yet?** `scripts/transcribe.py` turns the speech into caption items, which you then paste in and fix up:

```bash
pip install faster-whisper
python3 scripts/transcribe.py public/media/my-clip.mp4 > captions.json
```

### `edit`

```json
"edit": {
  "cuts": [ { "from": 0, "to": 12.3 }, { "from": 36.5, "to": 38.4 }, { "from": 12.3, "to": 49.4 } ],
  "cutaways": [ { "at": 4.3, "from": 34.4, "duration": 1.0 } ],
  "zooms": [ { "at": 10.3, "duration": 0.85, "scale": 1.12, "originX": 35, "originY": 40 } ],
  "audioFadeFrames": 1
}
```

- **`cuts`** are source ranges played in this order, with their audio. Use them to drop dead air or jump to a later moment. A range can appear more than once, as in the example above: 36.5–38.4 plays early as a flash-forward, then again in context. If you leave `cuts` out, the whole clip plays.
- **`cutaways`** show other footage while the dialogue keeps playing, for example to show the thing someone is talking about while they talk about it. `at` is when the dialogue starts, `from` is where the cutaway footage starts, and `duration` is how long it shows. They're video only, and the captions stay.
- **`zooms`** are quick punch-ins. The zoom snaps in over 3 frames, holds for `duration`, then eases out. `originX` and `originY` are the focus point, in % of the video frame.
- **`audioFadeFrames`** is a tiny fade at each cut to prevent clicks.

### `music` (optional)

```json
"music": { "src": "media/beat.mp3", "volume": 0.3, "duckedVolume": 0.08, "fadeSeconds": 0.25, "startAt": 0, "loop": true }
```

Music plays at `volume` and drops to `duckedVolume` whenever a caption is on screen, so it ducks under dialogue, with `fadeSeconds` ramps. Captions less than 0.4s apart count as one stretch of talking, so the music doesn't pump between lines.

## Safe zones (1080×1920)

| area | kept clear |
|---|---|
| top | about 190px (status bar and Following/For You tabs). The title starts at 190. |
| bottom | about 470px (username, description and sound). Captions sit at about 1310–1450. |
| right | about 120px (like, comment and share buttons). Caption width is capped at 840, centered. |

## Files

```
projects/sample.json        example config (works out of the box)
projects/local/             your per-video configs (git-ignored)
public/media/               your clips and music (git-ignored)
public/fonts/               Inter, SIL Open Font License
src/schema.ts               config schema and defaults
src/ShortFormEdit.tsx       the composition
src/timeline.ts             source-time to output-frame mapping, zooms, ducking
src/components/             TitleStack, Caption, CroppedVideo
scripts/render.mjs          `npm run render`
scripts/transcribe.py       optional speech-to-captions helper
```

## License notes

Remotion is free for individuals and companies of up to 3 people. Larger companies need a [company license](https://www.remotion.dev/docs/license). Inter is under the SIL Open Font License (`public/fonts/LICENSE-Inter.txt`).
