# LifeCache Build Plan

[SPEC.md](SPEC.md) defines what the app should do. This plan defines what to build, how to check it, and when to commit it. Follow the new-repo setup at the end before starting Phase 1.

## Working loop

For **each subphase**, work in this order.

1. **Build** the items in that subphase.
2. **Test and verify** the listed results. Record anything that failed and fix it before marking the subphase complete. Classify findings using step 4 before committing.
3. **Commit locally and push to GitHub.** Review the diff, then verify that the commit appears on the correct GitHub branch. The repo is public. Commit only synthetic or EXIF-stripped sample images. Before every push, check the diff for personal photos, calendar data, and location details.
4. **Classify findings and sync the spec.** Classify every finding as a code bug, spec gap, or new idea. Fix code bugs before marking the subphase complete. For a spec gap, update `SPEC.md` or `docs/DECISIONS.md` in the same commit as the code. Record new ideas separately. Spend 10 minutes at the end of each day syncing the spec and decision log with the day's work.

Move to the next phase only after all its required subphases pass and their commits are visible on GitHub. Phase 5 contains optional work. If you defer it, record the reason and move on with the verified MVP. When an intentional behavior change comes up, update the relevant acceptance criterion in `SPEC.md` and this checklist before implementing it.

Use the physical Android phone for device checks. Reuse an existing development build while working on TypeScript and UI. Make another native build when a dependency or native configuration changes, and use a standalone preview APK for offline and release checks.

Once the Phase 1.1 scripts are in place, use these from the app root. Start running Jest as soon as the first fixture tests exist.

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test -- --runInBand
```

The official build window is **1–6 Dec 2026**. Check the exact submission cutoff in the portal and reserve time for the EAS queue, a fresh install, recording, and upload. [SNH rules](https://snh.hiringspectov.com/rules/)

## Day map

| Date | Work |
| --- | --- |
| **2 Dec** | Phase 1. After 1.1, run the Phase 1.2 native installs and the Phase 2.1 native setup, then start the development build. Finish the Phase 1 shell and fixtures while it queues, then finish and verify 2.1. |
| **3 Dec** | 2.2, 2.2b, 2.2c if the GPS test passes, then 2.3 and 2.4. |
| **4 Dec** | 3.1, 3.2, 3.3, and 3.4. Complete 3.5 if required by the Phase 1.1 AD-05 check. Otherwise, consider it only if there is time left within its time box. |
| **5 Dec** | Phase 4 verification, the deck draft, and the Phase 5 polish that fits. |
| **6 Dec** | Phase 6 final APK, GitHub Release, demo video, and submission. Aim to finish well before the portal cutoff. |

## Phase 1 — App foundation

### 1.1 — Scaffold the real project

**Build**

- [ ] Create the LifeCache Expo SDK 58 project and connect its GitHub remote using the setup section below.
- [ ] Copy `SPEC.md` and `BUILD_PLAN.md` into `docs/`. Set the app name and a stable Android package ID distinct from the spike.
- [ ] Save the screen reference images into `docs/design/` and link them from `SPEC.md`.
- [ ] After scaffolding, check `package.json` for Reanimated and choose built-in `Animated` or Reanimated before the first development build. If Reanimated is chosen and missing, add it to the first native install block. Record the choice in `docs/DECISIONS.md`.
- [ ] Read the official AD-05 wording on the track page and record in `docs/DECISIONS.md` whether rule-based inference satisfies it. If rule-based inference does not satisfy it, Phase 3.5 becomes required. [Official AD-05 track page](https://snh.hiringspectov.com/tracks/app-dev/)
- [ ] Set up TypeScript, ESLint, and Jest with `jest-expo`. Use the Phase 1.1 commands in [Libraries and Install Commands](#libraries-and-install-commands). Define `lint` as `expo lint`, `typecheck` as `tsc --noEmit`, and `test` as `jest`.
- [ ] Check the EAS plan for enough remaining build capacity for at least three Android builds: development, preview, and final. Budget an estimated 15–25 minutes in the queue for each build.

**Verify**

- [ ] Check that `package.json` uses Expo SDK 58 and that the npm lockfile exists.
- [ ] Run `npm.cmd run lint` and `npm.cmd run typecheck`. Verify that `git remote -v` points to the new LifeCache repo and Git reports the new project as the repository root.

**Commit and push** — `chore: scaffold LifeCache Android app`

### 1.2 — Add the navigation and session shell

**Build**

- [ ] Define the Expo Router stack for Home, New Reconstruction, Timeline, and Item Details. Treat Building as a temporary state of the reconstruction.
- [ ] Install the Phase 1.2 UI libraries. Add `PaperProvider` to the root layout and use a shared theme for the ready-made components.
- [ ] Configure the React Native Paper theme from `theme.ts` with roundness 14, flat or outlined cards, and status colors as extra tokens. Hand-build `TimelineRow`, `Badge`, `SourceCard`, and `Banner` with React Native primitives.
- [ ] Spend 15 minutes testing Expo Router's native sheet presentation for Item Details on the phone. Use it if it works. Otherwise, make Item Details a full-screen route. Add no new native library and record the choice in `docs/DECISIONS.md`.
- [ ] Build Home with **New reconstruction** and **Try an example day**. Add the date and source cards to New Reconstruction.
- [ ] Create shared React Context and reducer state for a selected day, imported records, and reconstruction status.

**Verify**

- [ ] Check that each Home action opens the intended flow. A local Expo web preview can check this UI-only shell. Phase 2 verifies the actual imports on Android. Calendar and photo prompts wait until the user chooses the relevant source.
- [ ] Verify that a Paper button and card render with the shared theme and a Lucide icon.
- [ ] Verify the Back behavior and selected-date state. Keep placeholder states honest until the imports and timeline are implemented.

**Commit and push** — `feat: add reconstruction navigation and session state`

### 1.3 — Prepare the fixed test and demo inputs

**Build**

- [ ] Create bundled records and local photo assets for **Saturday photo walk** using the fixed times, places, and source IDs from the spec. Include the unrelated photo and repeat of the station photo.
- [ ] Use only synthetic or EXIF-stripped sample images and synthetic fixture metadata. Keep the photos and calendar entries used for real-device testing out of the public repo.
- [ ] Create separate fixed cases for overlapping calendar entries, ambiguous grouping, and contradictory photo observations.
- [ ] Add a sample-input adapter and tests for the fixture records. Use evidence IDs and source references that can flow through the same pipeline as real imports.

**Verify**

- [ ] Run fixture tests. Check that the station photo has one source identity across both selections, the two outing photos are 23 minutes apart, and the unrelated photo falls outside the event window.
- [ ] Check that sample images are available as local assets and that the sample path never requests personal data permissions.
- [ ] Before pushing, review the diff for personal photos, calendar data, and location details. Check that bundled images meet the sample-image rule.

**Commit and push** — `test: add labelled reconstruction fixtures`

**Phase gate:** The app shell works, the sample inputs are ready, and all three checkpoints are on GitHub.

## Phase 2 — Real import to inspectable timeline

### 2.1 — Read the calendar

**Build**

- [ ] Add `expo-calendar` and read timed occurrences that overlap the selected day.
- [ ] Show loading, counts, empty, denied, and retry states in the calendar card. Clear stale calendar results when the user changes dates.
- [ ] Install all planned native libraries from Phases 1.2 and 2.1 before starting the first development build to avoid a second 20–25-minute EAS build for missing dependencies.
- [ ] Configure the `expo-media-library` plugin with `"isAccessMediaLocationEnabled": true` and `"granularPermissions": ["photo"]` for the Android GPS comparison. [Expo SDK 58 media-library config](https://docs.expo.dev/versions/v58.0.0/sdk/media-library-legacy/#configurable-properties)
- [ ] Link EAS to the real LifeCache project and build the development APK using the CLI installed for the spike. Start the build after 1.1 once the native installs and config above are in place.

```powershell
$eas = "$env:TEMP\lifecache-eas-cli\node_modules\.bin\eas.cmd"
& $eas build:configure --platform android
& $eas build --platform android --profile development
```

Choose the real LifeCache project when prompted. In `eas.json`, check that `development` has `"developmentClient": true` and `preview` has `"distribution": "internal"`. After installing the development APK, start Metro with `npm.cmd start -- --dev-client`. [EAS setup](https://docs.expo.dev/build/setup/) · [Using a development build](https://docs.expo.dev/develop/development-builds/use-development-builds/)

**Verify**

- [ ] Install the development APK and open it with the Expo dev server. Use a timed event with known start and end times, an all-day entry, and an event that crosses midnight.
- [ ] Compare the imported records to Android Calendar. Deny access once and check that the page remains usable. Grant access and retry.

**Commit and push** — `feat: import calendar records for a selected day`

### 2.2 — Pick photos and preserve their metadata

**Build**

- [ ] Use `expo-image-picker` for multiple image selection with EXIF. Show the selection count and thumbnails.
- [ ] Preserve the recorded capture time and any offset or GPS returned. Show missing information clearly and handle picker cancellation.

**Verify**

- [ ] Pick a geotagged original and a photo without a geotag. Compare capture times with Gallery, then record whether the picker provides the offset and GPS for each.
- [ ] If GPS is absent, verify that the photos still import and remain available for time-based reconstruction. Cancel the picker once and check that the previous selection remains intact.

**Commit and push** — `feat: import photo evidence and preserve metadata`

### 2.2b — Compare photo import paths for GPS

**Build**

- [ ] Keep the photo adapter swappable in one file. Return the same record format from `expo-image-picker` and `expo-media-library` so the reconstruction pipeline stays independent of the import path.
- [ ] Read the same geotagged original through both paths. Confirm the original shows a location in Android Gallery. For the media-library test, grant media-location access and choose **Allow all** for photo access.
- [ ] Repeat both imports with a photo that has no location and a photo received through a messaging app.

**Verify**

- [ ] On the installed Android build, log capture time, time-zone offset, and GPS locally for each photo through each path. Mark missing fields explicitly and check that the app supplies no coordinates of its own.
- [ ] Record a pass/fail table in `docs/DECISIONS.md` by photo, import path, and metadata field. For an untagged photo, passing means leaving the absent field blank. Keep raw personal metadata out of the log that goes into Git.
- [ ] Apply and record the decision. If the picker reliably returns usable GPS, keep it. If only the media library does, use a date-filtered photo list. If neither does, use time-based reconstruction and overlapping calendar entries for the real-data **Scheduling conflict** demo.

**Commit and push** — `test: compare photo import paths for GPS`

### 2.2c — Add reusable place labels if the GPS test passes

**Build**

- [ ] If the selected path returns usable GPS, let the user confirm a place name and reuse it when nearby photos match one known place. Keep a stable place ID, confirmed name and aliases, coordinates, and matching radius. Preserve raw venue text and coordinates.
- [ ] Compare place IDs only when both the photo and calendar venue resolve to confirmed places. If the GPS test fails, skip place-label work and show **Differs from schedule** in Sample Day only.
- [ ] If this subphase ships, offer **Name this place** in Item Details for a photo with coordinates. Suggest venue text from overlapping calendar events so one tap confirms the place name and venue alias for the current session.

**Verify**

- [ ] If enabled, check that two aliases for the same place resolve to one ID and that a nearby photo reuses the confirmed place. Leave missing or ambiguous locations unresolved.
- [ ] If enabled, open Item Details for a photo with coordinates that overlaps a calendar event with venue text. Check that **Name this place** offers the venue text and that one tap saves the name and alias under the same place ID for the current session.
- [ ] If skipped, record the reason in `docs/DECISIONS.md`. In Phase 3.2, check that real records use the time-based fallback and Sample Day still shows its scripted venue difference.

**Commit and push** — If built, `feat: reuse confirmed place labels for photo evidence`. If skipped, include the decision in the 2.2b checkpoint.

### 2.3 — Normalize, align, and group records

**Build**

- [ ] Convert both real sources and Sample Day inputs to the shared record format. Keep the raw source values and stable IDs.
- [ ] Align comparable times, carry unknown zones explicitly, and apply the duplicate and event-matching rules in the spec.
- [ ] Return grouped, **Uncertain**, and **Unassigned** records to the UI.

**Verify**

- [ ] Run tests for ordering, missing offset, repeated source IDs, distinct burst shots, and event-window boundaries.
- [ ] Use the labelled fixtures to verify a supported match, a photo outside every event, and a photo that could fit two events. Compare the result to the expected group for each record.

**Commit and push** — `feat: align times and group mixed evidence`

### 2.4 — Show the timeline and open its sources

**Build**

- [ ] Connect Build Timeline to the pipeline. Show a real processing state when needed, then open the result.
- [ ] Render grouped and unassigned items with timestamps and source labels. Open the original photo or calendar details from a tappable row.
- [ ] Preserve the input selections on Back. If the user leaves during reconstruction, prevent an abandoned result from opening later.

**Verify**

- [ ] On the phone, pick a date, import real photos through the selected path, add calendar entries, build the timeline, and open one item from each source.
- [ ] Confirm the real and sample flows call the same pipeline. Verify Back from details preserves the user's place, and Back during processing preserves the date and source selections.

**Commit and push** — `feat: show an inspectable timeline from imported records`

**Phase gate:** A real date-to-timeline flow works on the phone. Both source types are inspectable, the photo-path decision is recorded, and missing GPS has a usable fallback.

## Phase 3 — Confidence, conflicts, and on-device inference

### 3.1 — Add confidence and the Why explanation

**Build**

- [ ] Generate **High**, **Medium**, or **Low** confidence and a short reason for each claim.
- [ ] Show why a time-only match is tentative. Distinguish a **Scheduled** item from an observation.

**Verify**

- [ ] Check a calendar item, a directly recorded photo timestamp, and a weak association. Each reason must describe the specific claim and cite its sources.
- [ ] Run the confidence tests and open those three examples on the phone.

**Commit and push** — `feat: explain timeline confidence from source evidence`

### 3.2 — Recognize and explain contradictions

**Build**

- [ ] Add **Scheduling conflict**, **Differs from schedule**, and **Possible evidence conflict** using the comparability rules in the spec. If neither photo path passes the GPS test, show **Differs from schedule** only in Sample Day.
- [ ] Link both records and explain the time, venue, or distance difference in Item Details.

**Verify**

- [ ] Run the fixed overlapping-calendar, distinct-confirmed-venue, and contradictory-observation cases. Check the label and source IDs for each.
- [ ] Check a photo with unknown location and two records too uncertain to compare. Those cases should remain inspectable without a venue or distance flag.
- [ ] Verify the real-data venue comparison when Phase 2.2c is enabled. Otherwise, check the real scheduling conflict and the sample-only venue difference.

**Commit and push** — `feat: show both sources behind contradiction flags`

### 3.3 — Exclude, rebuild, and restore

**Build**

- [ ] Tag the Phase 3.2 checkpoint `stable-before-exclude` and start this work on a branch.

```powershell
git tag stable-before-exclude
git switch -c feat/exclude-restore
```

- [ ] Temporarily exclude a source by ID, run the same pipeline on the remaining records, and compare the results.
- [ ] Add Restore and a **What changed?** explanation. Keep the original evidence available for inspection.
- [ ] Make reconstruction a pure function of the active records for a fixed configuration. Restore removes the ID from the exclusion set and requests the same computation. Cache by the sorted set of excluded IDs within the current session. Invalidate the cache if inputs or reconstruction configuration change.

**Verify**

- [ ] Exclude the sample market photo. The venue flag clears for the active records, and **What changed?** identifies the affected flag.
- [ ] Restore the photo and confirm the flag returns. Repeat the cycle and check that the timeline does not lose its place or show stale changes.
- [ ] Once 3.4 lands, re-verify that excluding the market photo changes the inferred move to **Insufficient evidence** and restoring it brings the move back.

**Commit and push** — `feat: show what changes when evidence is excluded`. Push the branch and `stable-before-exclude` tag. Merge the checked branch into `main` and verify that the checkpoint is visible before starting 3.4.

### 3.4 — Infer missing events with rules first

**Build**

- [ ] Implement deterministic transition rules behind the inference interface used by the pipeline. Check input eligibility, bound a possible move by the two photo times, and link both supporting records in the **Inferred** result. Return **Insufficient evidence** when support is missing.
- [ ] Re-read the official AD-05 challenge and record in `docs/DECISIONS.md` whether rule-based inference satisfies its wording. The brief calls for AI-generated inference and leaves the qualifying methods unspecified. Record any uncertainty and describe the implemented method accurately in the submission. [Official AD-05 track page](https://snh.hiringspectov.com/tracks/app-dev/)

**Verify**

- [ ] Run the supported and unsupported cases. In Sample Day on the phone, check for one low-confidence inferred transition bounded by 14:18 and 14:41 with links to both photos. In a fixture with just one supporting photo, check for **Insufficient evidence**.
- [ ] Repeat the Phase 3.3 Exclude/Restore cycle and verify both the flag and the inference change as expected.

**Commit and push** — `feat: infer evidence-linked transitions with rules`

### 3.5 — Train and bundle the decision tree if required or time allows

Allow up to three hours for this subphase. If the Phase 1.1 AD-05 check makes it required, complete it before moving to Phase 4. Otherwise, attempt it only if time remains and keep the Phase 3.4 rules if the tree does not pass its checks within that time.

**Build**

- [ ] Prepare separately labelled supported and weak transition examples. Keep Sample Day and the evaluation case out of training.
- [ ] Install `ml-cart` as a developer dependency using the optional install command below. Train the tree in Node.js, export versioned JSON, and evaluate it in TypeScript on the phone behind the same inference interface.
- [ ] Check input eligibility, bound the possible move by the two photo times, and link both supporting records. Display **Insufficient evidence** when the tree abstains or support is missing.

**Verify**

- [ ] Confirm the TypeScript evaluator returns the same results as the exported classifier on a test set. Run the supported and unsupported cases.
- [ ] On the phone, Sample Day should show one low-confidence inferred transition from 14:18 to 14:41 with both photo links. In a fixture with just one supporting photo, verify **Insufficient evidence**.
- [ ] Re-run Exclude/Restore with the selected inference method. Record the model version, training dataset size, and anything still unverified.

**Commit and push** — If the tree passes within the time box, `feat: evaluate a trained transition model on-device`.

**Phase gate:** Each claim communicates what supports it. All three conflict types, both inference outcomes, and Exclude/Restore have passing checks. Use the Phase 1.1 decision in `docs/DECISIONS.md` to determine whether Phase 3.5 must pass before advancing to Phase 4.

## Phase 4 — Verify the complete MVP

### 4.1 — Finish Sample Day

**Build**

- [ ] Connect **Try an example day** to the complete pipeline. Carry the **Sample data** label through the result and its details.
- [ ] Make the sample usable on first launch with bundled photos and the selected inference method. Bundle the model if the decision tree ships.

Build the standalone APK for this check. Use this same command again for the final APK in Phase 6. [Expo APK guide](https://docs.expo.dev/build-reference/apk/)

```powershell
& "$env:TEMP\lifecache-eas-cli\node_modules\.bin\eas.cmd" build --platform android --profile preview
```

**Verify**

- [ ] On a clean preview install with airplane mode enabled, open the sample without granting calendar or photo access.
- [ ] Verify the scheduled item, photos, single duplicate count, unassigned photo, venue flag, inferred transition, and all source links against the spec.

**Commit and push** — `feat: ship the offline labelled sample day`

### 4.2 — Test failures and accessibility

**Build**

- [ ] Finish loading, empty, permission-denied, partial-import, and failed-rebuild states. Give each one an appropriate next action.
- [ ] Fix any layout or navigation issue found during phone testing.

**Verify**

- [ ] Try a day with no records, calendar denial, cancelled photo selection, a missing time zone, and a failed or abandoned import. Check that usable records and selections survive recovery.
- [ ] Re-run the real date-to-timeline flow. Check Android Back, larger text, contrast, and accessible names for icon-only controls.
- [ ] Check that the UI shows no raw IDs, debug labels, or developer wording. Check that times appear as **10:21** and places appear by name when known.

**Commit and push** — `fix: verify and harden import recovery states`

### 4.3 — Verify M1–M9 in the preview APK

**Build**

- [ ] Fix any remaining failure against the nine Must-haves. Record test evidence and the preview build ID.
- [ ] Time a reconstruction from 100 already-normalized photos plus a day's calendar entries. Record photo import and inference time separately. Include model load time if the decision tree ships.

**Verify**

- [ ] Run lint, TypeScript checks, and the full Jest suite. Walk through M1–M9 in the installed APK with real inputs and the labelled sample. Run Exclude/Restore with the selected inference method.
- [ ] Rehearse with airplane mode on and ensure all assets and the selected inference method are available. Record the actual results and compare the measured evidence timeline time to the proposed two-second target.

**Commit and push** — `test: verify LifeCache MVP on the preview APK`

### 4.4 — Draft the submission deck

**Build**

- [ ] Draft the PPT in the portal's five-section order: Basic Information, Problem & Context, Solution Overview, Track-specific guidance, and Impact & Demo Summary.
- [ ] Start the portal's App Development checklist. Cover platform, framework, backend and APIs, database, authentication, device capabilities and APIs, architecture, and deployment/build details.
- [ ] Show the workflow from photos and calendar through on-device reconstruction to the timeline. If the decision tree ships, include “trained on a small hand-labelled set”, the model version, and the dataset size.

**Verify**

- [ ] Compare the slide order and checklist with the portal. Check that the architecture, selected inference method, and demo flow reflect the preview. Mark any remaining release details for Phase 6.1.

**Commit and push** — `docs: draft the LifeCache submission deck`

**Phase gate:** All Must-haves and Exclude/Restore pass on Android. The deck draft and App Development checklist are started. Preserve this verified commit before starting optional polish.

## Phase 5 — Signature interaction and polish

### 5.1 — Polish Exclude/Restore feedback

**Build**

- [ ] Add a short highlight to changed timeline rows and support a static highlight with Reduce Motion.
- [ ] Refine the **What changed?** wording so the user can tell which evidence changed each flag or inference.

**Verify**

- [ ] Exclude and restore the sample market photo. Check that the highlight and explanation point to the affected rows and that the timeline keeps its scroll position.
- [ ] Enable Reduce Motion and repeat the cycle. Check that the static highlight and wording still communicate the change.

**Commit and push** — `style: polish exclude and restore feedback`

### 5.2 — Polish the core screens and demo

**Build**

- [ ] Apply the chosen palette and consistent icons. Improve thumbnails, action feedback, and timeline readability.
- [ ] If time allows, fade in timeline rows with a short stagger and draw the vertical line downward. Slide in the **Rebuilt without 1 photo** banner and reverse the slide on **Restore**. Show a skeleton shimmer while importing thumbnails and tick off Building stages as they finish. If `expo-haptics` is installed, add light haptics on **Build timeline**, **Exclude**, and **Restore**. With Reduce Motion on, omit these animations and haptics, show static placeholders and stage checkmarks, and use a static changed-row highlight.
- [x] Configure the LifeCache Route icon and the light and dark native splash. Generate the PNGs with `node scripts/generate-brand-assets.mjs` from `assets/branding/route.svg`. Verify the assets on a fresh native build.
- [x] Show a scrollable privacy intro before Home on the first launch. Save only an app-private seen marker with Expo FileSystem. Keep the intro reachable from Settings and request permissions only from the import controls.
- [ ] Add a Settings screen with a plain list of what the app reads and a **Delete local data** action. Clear the current reconstruction, place labels, and any temporary previews or cached reconstruction results that LifeCache owns. Leave the phone's original photos and calendar entries available.
- [ ] If time allows, verify a second hand-labelled day. Keep enough time for the final APK and presentation.

**Verify**

- [ ] Run the full real and sample walkthrough again. Use the UI with large text and Reduce Motion to check that meaning and actions stay visible.
- [ ] Check the privacy intro on first launch and after restart. Confirm both buttons dismiss it and that Settings can reopen it in both themes. After deleting local data, check that the active session and any app-owned retained data are cleared, the originals still open in Android Gallery and Calendar, and Sample Day still opens. Confirm the launcher icon and splash on the final APK in 6.2.
- [ ] Verify any extra on its own and recheck the core flow. For evaluation, report only recorded counts and describe the small test set.

**Commit and push** — `style: polish reconstruction and evidence review`

**Phase gate:** The chosen polish passes the applicable phone checks, or the deferred items are recorded and the verified Phase 4 build is ready for release.

## Phase 6 — Package and submit

### 6.1 — Prepare the release candidate and documentation

**Build**

- [ ] Finish the README with the app purpose, install steps, source workflow, inference explanation, and disclosure of models, libraries, and bundled data.
- [ ] Check the version, package ID, sample assets, and `preview` profile. Complete the required PPT in the five-section order and add the App Development checklist from the portal.
- [ ] If the decision tree ships, include “trained on a small hand-labelled set”, the model version, and the dataset size in the README and deck.

**Verify**

- [ ] Run lint, type checks, and tests. Review the public repo contents and confirm the deck reflects what actually ships.
- [ ] Confirm the version and source commit you intend to build. Record the commit after pushing.

**Commit and push** — `docs: prepare LifeCache submission and release candidate`

### 6.2 — Build, install, and publish the final APK

**Build**

- [ ] Build the signed `preview` APK from the clean release candidate commit. Record its EAS build ID and source commit.
- [ ] After the device checks pass, attach the exact APK to a GitHub Release tagged at the tested source commit. Keep the EAS install link as a backup.

**Verify**

- [ ] Install the downloaded APK on the test phone and run the real import, labelled sample, and Exclude/Restore without Metro. Check airplane mode and first launch. If Phase 5.2 shipped, check the launcher icon, splash, privacy intro, and Settings.
- [ ] Open the GitHub Release while signed out, download the file, and verify it matches the tested APK. Compare file hashes if you download it again.

**Commit and push** — Record the APK link and device verification in the repo. Suggested message `docs: record verified Android release`.

### 6.3 — Record the demo and submit

**Build**

- [ ] Record a short real import followed by Sample Day, evidence inspection, and the Exclude/Restore moment.
- [ ] Fill the portal with the APK, source repo, demo, PPT, and any other required fields. Use the Project ID assigned in the portal.

**Verify**

- [ ] Play the video and open the PPT as a viewer. Open every submitted link while signed out and confirm the APK link points to the tested download.
- [ ] Check that sample data and any measurements are accurately labelled. Save the portal confirmation after submitting.

**Commit and push** — Record the final public demo and release links in the README or this checklist. Keep personal registration details in the portal.

**Phase gate:** The portal confirms submission and each submitted link has been checked from a viewer's perspective.

## Libraries and Install Commands

Run each block from the **real LifeCache folder** after creating it. The Expo SDK 58 template supplies React Native, TypeScript, and Expo Router. Use the project's `expo.cmd` for SDK-matched libraries and `npm.cmd` for the other packages.

### Phase 1.1 — Tests and checks

Use Jest and `jest-expo` for the reconstruction tests. Use the template's ESLint setup with `npm.cmd run lint`. Configure the Jest preset as `jest-expo`. [Expo testing setup](https://docs.expo.dev/develop/unit-testing/)

```powershell
.\node_modules\.bin\expo.cmd install jest-expo jest @types/jest "--" --dev
```

### Phase 1.2 — UI and ready-made components

| Library | What it provides |
| --- | --- |
| **React Native Paper v5** | Ready-made buttons, cards, chips, and feedback components. Wrap the stack in `PaperProvider` and apply the LifeCache theme. |
| **Lucide and `react-native-svg`** | Consistent calendar, image, navigation, and status icons. Pass Lucide icons as render functions where Paper components accept an icon. |
| **`react-native-safe-area-context`** | Safe spacing around Android system bars. |
| **React Native built-ins** | `StyleSheet` for layout, `FlatList` for the grid and timeline, and `Animated` for a short Exclude/Restore highlight. |

If the Phase 1.1 choice is Reanimated and it is missing, add `react-native-reanimated react-native-worklets` to the `expo.cmd install` line in this first native install block. [Expo Reanimated](https://docs.expo.dev/versions/v58.0.0/sdk/reanimated/)

```powershell
.\node_modules\.bin\expo.cmd install react-native-safe-area-context react-native-svg
npm.cmd install react-native-paper@5 lucide-react-native
```

Use Paper for common controls. Compose the LifeCache timeline and evidence rows with the React Native layout primitives. [Paper setup](https://oss.callstack.com/react-native-paper/docs/guides/getting-started) · [Paper icons](https://oss.callstack.com/react-native-paper/docs/guides/icons)

### Phase 2.1 — Expo libraries for the first Android build

| Library | What it provides |
| --- | --- |
| **`expo-dev-client`** | The installed development app used with Metro. |
| **`expo-calendar`** | Calendar entries for the selected day. |
| **`expo-image-picker`** | Android photo selection and available EXIF metadata. |
| **`expo-media-library`** | A second route for the GPS comparison and the date-filtered Android photo list if that route is selected. |
| **`expo-image`** | Thumbnail, cover, and evidence image rendering. |
| **`expo-haptics`** | Optional tactile feedback for key actions. |
| **`@react-native-community/datetimepicker`** | Android's system date picker. |

Install these and the Phase 1.2 native libraries before building the first development APK. Enable `isAccessMediaLocationEnabled` in the `expo-media-library` config plugin for Android before that build. [Expo SDK 58 media-library config](https://docs.expo.dev/versions/v58.0.0/sdk/media-library-legacy/#configurable-properties)

```powershell
.\node_modules\.bin\expo.cmd install expo-dev-client expo-calendar expo-image-picker expo-media-library expo-image expo-haptics @react-native-community/datetimepicker
```

### Conditional installs after the core flow

- **Phase 3.5 model training.** If attempting the time-boxed decision tree, train with `ml-cart` during development. The app evaluates the exported JSON tree in TypeScript.

```powershell
npm.cmd install --save-dev ml-cart
```

## New Repo and Setup

### 1. Create the LifeCache app

Open PowerShell in the folder where you want the new `lifecache` folder to live, such as `C:\Users\usdub`. The first command installs the Expo scaffolder in a temporary folder. The second runs it directly. [Expo SDK 58 setup](https://expo.dev/changelog/sdk-58)

```powershell
npm.cmd install --prefix "$env:TEMP\lifecache-setup" create-expo-app@5.0.0
& "$env:TEMP\lifecache-setup\node_modules\.bin\create-expo-app.cmd" lifecache --template default@sdk-58
cd lifecache
```

Open the new folder in VS Code. Create a `docs` folder inside it and copy `SPEC.md` and `BUILD_PLAN.md` there.

### 2. Connect the GitHub repo

On GitHub, create an **empty public** repo named `lifecache`. Leave the README, license, and gitignore options unchecked. In the new app folder, replace `YOUR_USERNAME` with your GitHub username and run the following. If Expo didn't initialize Git, run `git init -b main` first. [GitHub remote setup](https://docs.github.com/en/get-started/git-basics/managing-remote-repositories)

```powershell
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/lifecache.git
```

### 3. Verify and make the first push

Finish the **Phase 1.1** checks. Review the files you’re about to commit and check the diff for personal photos, calendar data, and location details, then push them. Sign in to GitHub if prompted.

```powershell
git add .
git commit -m "chore: scaffold LifeCache Android app"
git push -u origin main
```

Refresh GitHub and check that the commit and both docs are visible. Run the native setup from **Phase 2.1** after 1.1 so the development build can queue while you finish the Phase 1 shell and fixtures.
