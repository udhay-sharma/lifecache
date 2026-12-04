# LifeCache Decisions

## 2026-12-02

- Use the Reanimated and Worklets packages already supplied by the Expo SDK 58 template. Record the choice before the first development build.
- Use `com.udhay.lifecache` as the Android package ID. The earlier spike keeps its separate package ID.
- Use npm and `package-lock.json` as planned for this app.
- Keep rule-based inference as the Phase 3.4 baseline. The official AD-05 brief asks teams to distinguish direct evidence from AI-generated inference and does not specify whether rules alone qualify. Treat rules alone as insufficient for the release plan and require Phase 3.5 unless the organizers confirm otherwise. [Official AD-05 track page](https://snh.hiringspectov.com/tracks/app-dev/)
- Expo account usage on 2 Dec showed 15 of 15 Android builds available for the current cycle. Reserve capacity for development, preview, and final builds.
- Use Expo Router's native sheet for Item Details. The project owner confirmed the sheet on a physical Android phone on 2 Dec 2026. No native dependency was added for Item Details.

## 2026-12-03

### Phase 2.2b photo source comparison

- Use the SDK 58 legacy media-library API for this Android comparison. Its location reader uses Android's original-file API. The original-file read recovered GPS that the system picker did not provide. [Expo SDK 58 MediaLibrary (legacy)](https://docs.expo.dev/versions/v58.0.0/sdk/media-library-legacy/)
- Show photo readings only in the development app. Record whether each field matches, is missing as expected, is unavailable, or mismatches. Keep exact personal times, names, and coordinates out of this log.

| Photo | Import path | Capture time | Time-zone offset | GPS |
| --- | --- | --- | --- | --- |
| Geotagged original | Photo picker | Matches Gallery to the minute | Unavailable | Mismatch (returned 0,0) |
| Geotagged original | Media library | Matches the picker to the second and Gallery to the minute | Unavailable | Coordinates returned, consistent with the Gallery location |
| Photo without a geotag | Photo picker | Matches the media library to the second | Unavailable | Unavailable (expected for the untagged control) |
| Photo without a geotag | Media library | Matches the picker to the second | Unavailable | Unavailable (expected for the untagged control) |
| Messaging-app photo | Photo picker | Unavailable | Unavailable | Unavailable |
| Messaging-app photo | Media library | Unavailable | Unavailable | Unavailable |

**Import path decision:** Use the date-filtered media-library list for Android photo import. It returned usable GPS for the geotagged original, preserved the capture time on both timed samples, and left missing fields blank on the controls. Recent photos remain available for manually selecting images without an indexed capture date. The photo picker remains available in the development comparison.

## Phase 3.4 inference decision — 4 Dec 2026

The track page requires a visible distinction between direct evidence and AI-generated inference and includes missing-event inference among its expected outputs. It leaves the qualifying algorithm unspecified. Eligibility of rules alone remains unconfirmed. The release plan therefore requires Phase 3.5 unless organizers clarify otherwise. Describe Phase 3.4 as deterministic on-device rules. [Official AD-05 track page](https://snh.hiringspectov.com/tracks/app-dev/)

The baseline considers adjacent observations in a single timed event. It requires recorded offsets, distinct confirmed places, a 5–60 minute gap, and at least one photo linked to the calendar venue by place. Time-only links on both ends leave the suggestion unsupported. Intervening timed evidence or a possible evidence conflict affecting either photo also leaves the gap open.
