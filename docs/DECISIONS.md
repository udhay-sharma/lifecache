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

| Photo                  | Import path   | Capture time                                               | Time-zone offset | GPS                                                        |
| ---------------------- | ------------- | ---------------------------------------------------------- | ---------------- | ---------------------------------------------------------- |
| Geotagged original     | Photo picker  | Matches Gallery to the minute                              | Unavailable      | Mismatch (returned 0,0)                                    |
| Geotagged original     | Media library | Matches the picker to the second and Gallery to the minute | Unavailable      | Coordinates returned, consistent with the Gallery location |
| Photo without a geotag | Photo picker  | Matches the media library to the second                    | Unavailable      | Unavailable (expected for the untagged control)            |
| Photo without a geotag | Media library | Matches the picker to the second                           | Unavailable      | Unavailable (expected for the untagged control)            |
| Messaging-app photo    | Photo picker  | Unavailable                                                | Unavailable      | Unavailable                                                |
| Messaging-app photo    | Media library | Unavailable                                                | Unavailable      | Unavailable                                                |

**Import path decision:** Use the date-filtered media-library list for Android photo import. It returned usable GPS for the geotagged original, preserved the capture time on both timed samples, and left missing fields blank on the controls. Recent photos remain available for manually selecting images without an indexed capture date. The photo picker remains available in the development comparison.

## Phase 3.4 inference decision — 4 Dec 2026

The track page requires a visible distinction between direct evidence and AI-generated inference and includes missing-event inference among its expected outputs. It leaves the qualifying algorithm unspecified. Eligibility of rules alone remains unconfirmed. The release plan therefore requires Phase 3.5 unless organizers clarify otherwise. Describe Phase 3.4 as deterministic on-device rules. [Official AD-05 track page](https://snh.hiringspectov.com/tracks/app-dev/)

The baseline considers adjacent observations in a single timed event. It requires recorded offsets, distinct confirmed places, a 5–60 minute gap, and at least one photo linked to the calendar venue by place. Time-only links on both ends leave the suggestion unsupported. Intervening timed evidence or a possible evidence conflict affecting either photo also leaves the gap open.

## Phase 3.5 transition model — 5 Dec 2026

The Android reconstruction runs a bundled decision tree, version 1.0.0. Node.js trains it with `ml-cart@2.1.1`. The phone evaluates the exported JSON in TypeScript and needs no network request. The Phase 3.4 checks for eligible source photos still apply before classification. An inferred move always has low confidence, the two photo links, and a time range bounded by their capture times.

The training set contains 24 hand-labelled synthetic examples, 12 supported and 12 weak. Inputs in order are elapsed minutes, distance in metres (−1 encodes unknown), and the number of photos matched to the calendar venue by place. The labels are 1 for a supported suggestion and 0 for insufficient support. Sample Day and the separate evaluation event were kept out of training.

The exported classifier matched 8 of 8 held-out synthetic labels, four of each class. Accuracy on real events is unmeasured. Reproduce the export check with `node scripts/train-transition-model.cjs --check`. On 5 Dec 2026 the project owner confirmed on Android that the single low-confidence 14:18–14:41 inference showed v1.0.0 and linked both original photos. Excluding the market photo yielded Insufficient evidence. Restoring it brought back the interval and venue flag on repeated checks.

## 2026-12-05 UI decisions (Phase 5)

- Visual direction: "Bold" layout with the "Mocha" palette (brown accent, rose for flagged items). Mockups in docs/design/.
- **Superseded on 7 Dec 2026.** Light mode only for this release. Dark mode would require replacing the static colour tokens in src/theme.ts with a theme hook in every component, so it is deferred.
- **Superseded on 7 Dec 2026.** Navigation changes from a plain stack to a bottom tab bar: Home, raised "+" (New reconstruction), Timeline, Settings. New reconstruction and Item Details stay in the root stack, so the tab bar is hidden on them.
- No new native libraries. All polish uses packages already installed (Reanimated, expo-haptics, expo-image, react-native-svg, Lucide, Paper).

## 2026-12-07 UI decisions (Phase 5 release)

Phase 5 supersedes the 5 Dec UI decisions for appearance, navigation and feedback.

- **Appearance.** Mocha dark and Teal light shipped. Settings offers System, Light and Dark with live switching. The app defaults to System on each launch.
- **Navigation.** The bottom bar has four flat, equal, labelled items — Home, New, Timeline and Settings. New opens New reconstruction in the root stack. Item Details also remains in the stack.
- **Haptics.** Feedback is limited to a completed build, Exclude and Delete confirmations, Restore, and an appearance change.
- **Settings.** Settings describes what LifeCache reads and offers Delete local data. Confirmation clears the session, drafts, place labels and app-owned previews. The phone’s original photos and calendar entries remain available.
