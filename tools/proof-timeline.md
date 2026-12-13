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

## Single-run evidence, version 1

Historical `helworks-proof-timeline/1` files remain readable unchanged. They do not acquire
`singleRun` by conversion. New recordings preserve a separate **canonical full-run** document:

```json
{
  "format": "helworks-proof-run/1",
  "runId": "ps1-pause-20261209-unique",
  "platform": "ps1", "feature": "pause", "timeBase": "run",
  "durationS": 120, "fps": 30, "recordedUtc": "2026-12-09T12:00:00Z",
  "subject": { "emulatorSha256": "64 lowercase hex digits", "contentSha256": "64 lowercase hex digits", "renderer": "software" },
  "start": { "frame": null, "state": null },
  "master": { "path": "master.mp4", "sha256": "64 lowercase hex digits", "durationS": 120, "fps": 30 },
  "logs": [{ "path": "events.jsonl", "sha256": "64 lowercase hex digits" }],
  "criteria": {
    "id": "ps1-pause/1", "requiredChecks": ["scene.pause", "scene.code", "scene.pc", "scene.counter"],
    "identity": [{ "phase": "scene", "code": "scene.code", "pc": "scene.pc", "counter": "scene.counter" }]
  },
  "events": []
}
```

This is a structural example, not a complete qualification. The external policy must enumerate
every required feature criterion and phase. `subject` must also preserve all recorded environment,
firmware, server, disc packaging and renderer information; its entire object must match the receipt.
The first frame of the master is `t=0`. Capture must cover the launch and every check/cleanup.
Times arrange evidence; they never decide an emulated-state result.

Full-run events use the event types above, plus a unique nonempty `id`. Check events additionally
have `checkId` and, when the receipt check has `evidence`, the identical `evidence` object recorded
during the run. Events are sorted by `t`, preserving the producer's order for ties. Command events
must include acknowledgement `tEnd`; `waitedS`, if supplied, equals `tEnd-t`. A debug/status/read
request can use `note` with the three descriptions and its actual `t`/`tEnd`. State intervals are
positive, non-overlapping, and describe observed state, not an inferred result. Use `null` or omit
unknown frames. Unrecorded activity must not be invented to fill a gap.

Every log is UTF-8 JSONL. Each nonempty line is `{ "runId": "...", "event": { ... }, "raw": ... }`.
`raw` is free-form original request/response/observation material. Each canonical event must occur
exactly once with identical content across the logs, and every logged event must be in the canonical
timeline. Append order may differ from timeline order: an interval can be appended when it closes.
Record immutable event objects; do not append provisional and replacement versions with the same id.
Logs must be collected during the run, not reconstructed from captions or a second execution.

The full receipt has `format: "helworks-proof-receipt/1"`, the same `runId`, `platform`, `feature`,
`subject`, `master`, `logs`, `criteria`, a `runTimeline: {path,sha256}`, and `checks`:

```json
{ "id": "scene.code", "eventId": "check-42", "runId": "ps1-pause-20261209-unique", "ok": true,
  "evidence": { "kind": "code", "expectedSha256": "...", "actualSha256": "...", "bytesCompared": 4096 } }
```

Each receipt check matches exactly one canonical check event by `eventId`, `checkId`, `ok`, and
`evidence` (including its absence). Numerical evidence cannot be added or changed only in the receipt.
Every check event has a receipt entry. Any false check, even outside the published clip or outside
`requiredChecks`, prevents approval. Explicit `aborted`, `singleRun:false` or `captureVerified:false`
on the receipt also prevents approval. No `passed/total` shortcut exists. Each declared identity phase
requires three required checks with these evidence payloads:

- `code`: `expectedSha256`, `actualSha256` must match, `bytesCompared` must be a positive integer.
- `pc`: safe integer `value`, `codeStart`, `codeEnd`; `codeStart <= value < codeEnd`. Ranges are game
  executable code, never BIOS, import wait loops or emulator idle stubs. Preserve range provenance
  and raw observations with the recording.
- `counter`: safe integer `before`, `after`, where `after > before >= 0`; `beforeEventId` and
  `afterEventId` reference distinct ordered observations in the full run, before its identity check.
  Version 1 deliberately does not infer wraparound. Choose observations without counter overflow.

For `restartReplay`, declare `criteria.digitalButtons` and a required check for every button with
`evidence: {kind:"digital-button", button:"a", observedInGame:true}`. The external policy must contain
the complete platform button list, so deleting a button from the declaration cannot qualify.
Offline video analysis may be preserved separately in the receipt; it must not masquerade as an
in-run check at a fabricated timestamp and does not automatically fulfill a required check.

The clip manifest keeps its existing video fields and adds:

```json
{
  "runId": "ps1-pause-20261209-unique", "singleRun": true, "timelineSource": "recording",
  "video": "clip.mp4", "videoFallback": "clip-h264.mp4",
  "clipWindow": { "startS": 30, "endS": 50 },
  "master": { "path": "master.mp4", "sha256": "...", "durationS": 120, "fps": 30 },
  "logs": [{ "path": "events.jsonl", "sha256": "..." }],
  "runTimeline": { "path": "run-timeline.json", "sha256": "..." },
  "receipt": { "path": "receipt-full.json", "sha256": "..." },
  "clips": [
    { "path": "clip.mp4", "sha256": "...", "durationS": 20, "fps": 30 },
    { "path": "clip-h264.mp4", "sha256": "...", "durationS": 20, "fps": 30 }
  ]
}
```

All reference paths in all these documents resolve relative to the **manifest directory**, including
references inside a receipt/timeline located elsewhere. Local `../` paths allow evidence preserved
in the sibling `docs` tree. Absolute paths and URLs are rejected. SHA-256 covers the original bytes,
not normalized JSON. Ordering avoids cycles: master/logs → full timeline → full receipt → manifest
→ published timeline. Preserve master, logs, full timeline and full receipt permanently.

`projectRunTimeline(run, manifest)` in `tools/proof-run.mjs` returns the published player format with
`runId`, `singleRun:true`, `timeBase:"clip"`, `clipWindow` and all evidence references. Each published
event has `sourceEventId` instead of `id`; the full `evidence` payload remains in the canonical source
and log, not the player event. It keeps points in `[startS,endS)` and shifts their times;
commands ending exactly at `endS` are kept. It clips only state intervals. Cutting through any other
pending interval is rejected. A clipped state loses `frame` at a clipped start and `frameAfter` at a
clipped end, since those original observations no longer describe its boundaries. No synthetic
command or check is inserted. Source data is unchanged. Times are rounded to nanoseconds after
subtraction. `completeness:"full"` describes the selected interval; full checks remain in the source.

`validateRunBundle({manifest,timeline,receipt?,baseDir,policy?,mediaProbe?})` returns
`{errors,singleRun,policyValidated,fullApproval}`. It reads/hashes referenced bytes, checks all log
events and receipt checks, regenerates the projection for deep equality, and validates identity.
The optional `receipt` object must equal the hashed receipt if supplied. Default media inspection is
`ffprobe`; media duration is checked against the declaration and window with tolerance of one master
capture frame, and frame rate is checked too. `mediaProbe(file)` may replace ffprobe only with another
trusted inspector returning `{durationS,fps}`; never feed it manifest values. Tests use an explicit
stub for tiny synthetic media, not a production bypass.
For Matroska masters that retain epoch timestamps, the inspector measures the relative span rather
than treating the absolute container end timestamp as a duration; explicit stream duration takes
precedence when available.

`singleRun` in the result reports technical consistency of declared checks; **it does not certify
feature coverage**. `fullApproval` also requires a trusted external `policy` with `platform`, `feature`
and exactly the declared `id`, `requiredChecks`, `identity`, `digitalButtons` (arrays order-sensitive).
Do not obtain the policy by copying the submitted receipt: the coordinator reviews the independent
feature requirements first. With no policy, `policyValidated` and `fullApproval` are false even if
`errors` is empty. Hashes link evidence but do not authenticate capture or prove truthful raw inputs;
code-range provenance and visual continuity still require qualification/audit of the producer.

The existing audit command is read-only:

```sh
node tools/make-proof-timelines.mjs --check
node tools/make-proof-timelines.mjs --check --policy /path/to/reviewed-policies.json
node --test --test-isolation=none tools/proof-run.test.mjs
```

`--policy` accepts one policy object or an array, selected by platform/feature. Missing policies for
new evidence fail when the flag is supplied. Without it, the CLI explicitly reports
`FEATURE POLICY NOT VERIFIED` for technically valid new bundles. Old files keep their existing
format checks and are never labeled single-run. Single-run files are never regenerated by this
tool, even when their recording flag was removed; use the pure projection API to prepare a new
artifact for review. This change does not alter the site's UI, receipts, or `unlock.mjs` behavior.

An optional check field, requirement, binds an existing recorded check to a presentation rule. The validator restricts its value to that feature's rule IDs (for Pause: pause, freeze, resume). It must label evidence already present; it must not invent a check or a timestamp. Public excerpts may retain audited provenance hashes in manifest.qualification while full qualification artifacts remain preserved privately.

## Timed captions (in manifest.json)

The player shows two kinds of caption from `manifest.json`: the static `caption` / `captionEn` / `captionEs`
paragraph under the event list, and an optional timed list `captions`:

```json
"captions": [ { "t": 3.215, "pt": "…", "en": "…", "es": "…" }, { "t": 3.3, "tEnd": 10.7, "pt": "…", "en": "…", "es": "…" } ]
```

`t` and `tEnd` are seconds in clip time. A caption is shown while the playhead is inside its stretch: from `t` to
`tEnd`, or to the next caption's `t` when `tEnd` is absent. Captions explain what the event list cannot (for example
which of several pause lines is the scored one, or that the picture on screen is stale after a seek that re-runs
nothing). They are presentation only: they are not evidence, and the static caption must still be sufficient on its
own for a reader who never plays the video.
