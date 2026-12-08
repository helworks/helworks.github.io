# Proof timeline format (`helworks-proof-timeline/1`)

Every proof clip under `data/proof/<column>/<platform>/` has a `timeline.json` beside it. It records
everything that was done while the clip was being recorded, in the clip's own time, so the site can
show viewers what was happening at each instant and so the run can be repeated.

Nothing in it may be invented. An event is written only if the recording run logged it. When a run did
not log the detail, the file says so in `completeness` and carries only what is known.

## File

```json
{
  "format": "helworks-proof-timeline/1",
  "platform": "psvita",
  "feature": "restartReplay",
  "video": { "file": "clip.mp4", "fallback": "clip-h264.mp4", "durationS": 28.6, "fps": 60 },
  "recordedUtc": "2026-12-08T15:51:08.453Z",
  "subject": {
    "adapter": "vita3k", "emulatorSha256": "…", "contentName": "current-rendering.vpk",
    "contentSha256": "…", "scene": "main menu", "renderer": "Vulkan (lavapipe)"
  },
  "start": { "frame": 332, "state": "frozen" },
  "completeness": "full",
  "completenessNote": null,
  "source": "manifest.json",
  "events": [ … ]
}
```

- `platform`, `feature`: same ids as the folder names.
- `video.durationS`: clip length in seconds. `video.fps`: clip frame rate.
- `subject`: what ran. Include every field the run recorded; omit the ones it did not.
- `start`: guest frame and state at `t = 0`, when known.
- `completeness`:
  - `"full"`: every command sent during the clip is in `events`;
  - `"partial"`: some commands are there, others were not logged (say which in `completenessNote`);
  - `"segments"`: only the coarse stretches of the clip are known (running / frozen / loading).
- `source`: `"manifest.json"` when converted from an older manifest, `"recording"` when written by the
  recording run itself.

## Events

`events` is sorted by `t`. Each event:

| Field | Meaning |
|---|---|
| `t` | seconds from the start of the clip when the command was sent (required) |
| `tEnd` | seconds when it finished, for anything that takes time |
| `waitedS` | how long the command took to be acknowledged |
| `frame` | guest frame number when it was sent; `null` if not known |
| `frameAfter` | guest frame number after it finished, when it changes |
| `type` | one of the types below (required) |

Types and their extra fields:

| `type` | Extra fields |
|---|---|
| `state` | `state`: `running`, `frozen`, `loading`, `restarting` — a stretch of the clip; use `tEnd` |
| `pause` | |
| `resume` | |
| `step` | `frames`: how many frames were advanced; `buttons`: held during the step (may be empty) |
| `input` | `action`: `press`, `release` or `hold`; `buttons`: list; `frames`: hold length when known |
| `save` | `sha256` of the saved state when known |
| `load` | `sha256` when known; `restoredBy` when the adapter says how (e.g. `restart`) |
| `restart` | |
| `seek` | `target`: frame asked for; `checkpoint`: frame of the checkpoint used; `framesRerun` |
| `check` | `ok`: true/false; `what`, `whatEn`, `whatEs`: plain-words description; `sha256` when it is a digest |
| `note` | `what`, `whatEn`, `whatEs` — anything else a viewer should know at that instant |

Button names are lower case: `up`, `down`, `left`, `right`, `a`, `b`, `x`, `y`, `start`, `select`,
`l`, `r`, or the platform's own name when none of these fits.

Times are seconds in the clip, not wall-clock times; when the source has UTC times, subtract the UTC
time of the clip's first frame.
