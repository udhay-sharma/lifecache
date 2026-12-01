# LifeCache Build Plan

[SPEC.md](SPEC.md) defines what the app should do. This plan defines what to build, how to check it, and when to commit it. Follow the new-repo setup at the end before starting Phase 1.

## Working loop

For **each subphase**, work in this order.

1. **Build** the items in that subphase.
2. **Test and verify** the listed results. Record anything that failed and fix it before marking the subphase complete.
3. **Commit locally and push to GitHub.** Review the diff, then verify that the commit appears on the correct GitHub branch.

Move to the next phase only after all its required subphases pass and their commits are visible on GitHub. Phase 5 contains optional work. If you defer it, record the reason and move on with the verified MVP. When an intentional behavior change comes up, update the relevant acceptance criterion in `SPEC.md` and this checklist before implementing it.

Use the physical Android phone for device checks. Reuse an existing development build while working on TypeScript and UI. Make another native build when a dependency or native configuration changes, and use a standalone preview APK for offline and release checks.

Once the Phase 1.1 scripts are in place, use these from the app root. Start running Jest as soon as the first fixture tests exist.

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test -- --runInBand
```

The official build window is **1–6 Dec 2026**. Check the exact submission cutoff in the portal and reserve time for the EAS queue, a fresh install, recording, and upload. [SNH rules](https://snh.hiringspectov.com/rules/)

## Phase 1 — App foundation

### 1.1 — Scaffold the real project

**Build**

- [ ] Create the LifeCache Expo SDK 58 project and connect its GitHub remote using the setup section below.
- [ ] Copy `SPEC.md` and `BUILD_PLAN.md` into `docs/`. Set the app name and a stable Android package ID distinct from the spike.
- [ ] Set up TypeScript, ESLint, and Jest with `jest-expo`. Use the Phase 1.1 commands in [Libraries and Install Commands](#libraries-and-install-commands). Define `lint` as `expo lint`, `typecheck` as `tsc --noEmit`, and `test` as `jest`.

**Verify**

- [ ] Check that `package.json` uses Expo SDK 58 and that the npm lockfile exists.
- [ ] Run `npm.cmd run lint` and `npm.cmd run typecheck`. Verify that `git remote -v` points to the new LifeCache repo and Git reports the new project as the repository root.

**Commit and push** — `chore: scaffold LifeCache Android app`

### 1.2 — Add the navigation and session shell

**Build**

- [ ] Define the Expo Router stack for Home, New Reconstruction, Timeline, and Item Details. Treat Building as a temporary state of the reconstruction.
- [ ] Install the Phase 1.2 UI libraries. Add `PaperProvider` to the root layout and use a shared theme for the ready-made components.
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
- [ ] Create separate fixed cases for overlapping calendar entries, ambiguous grouping, and contradictory photo observations.
- [ ] Add a sample-input adapter and tests for the fixture records. Use evidence IDs and source references that can flow through the same pipeline as real imports.

**Verify**

- [ ] Run fixture tests. Check that the station photo has one source identity across both selections, the two outing photos are 23 minutes apart, and the unrelated photo falls outside the event window.
- [ ] Check that sample images are available as local assets and that the sample path never requests personal data permissions.

**Commit and push** — `test: add labelled reconstruction fixtures`

**Phase gate:** The app shell works, the sample inputs are ready, and all three checkpoints are on GitHub.

## Phase 2 — Real import to inspectable timeline

### 2.1 — Read the calendar

**Build**

- [ ] Add `expo-calendar` and read timed occurrences that overlap the selected day.
- [ ] Show loading, counts, empty, denied, and retry states in the calendar card. Clear stale calendar results when the user changes dates.
- [ ] Run the Phase 2.1 Expo library install command below before the first development build. Link EAS to the real LifeCache project and build the development APK using the CLI installed for the spike.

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

- [ ] On the phone, pick a date, select real photos, add calendar entries, build the timeline, and open one item from each source.
- [ ] Confirm the real and sample flows call the same pipeline. Verify Back from details preserves the user's place, and Back during processing preserves the date and source selections.

**Commit and push** — `feat: show an inspectable timeline from imported records`

**Phase gate:** A real date-to-timeline flow works on the phone. Both source types are inspectable, and missing GPS has a usable fallback.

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

- [ ] Add **Scheduling conflict**, **Differs from schedule**, and **Possible evidence conflict** using the comparability rules in the spec.
- [ ] Link both records and explain the time, venue, or distance difference in Item Details.

**Verify**

- [ ] Run the fixed overlapping-calendar, distinct-confirmed-venue, and contradictory-observation cases. Check the label and source IDs for each.
- [ ] Check a photo with unknown location and two records too uncertain to compare. Those cases should remain inspectable without a venue or distance flag.

**Commit and push** — `feat: show both sources behind contradiction flags`

### 3.3 — Train and bundle the decision tree

**Build**

- [ ] Prepare separately labelled supported and weak transition examples. Keep Sample Day and the evaluation case out of training.
- [ ] Install `ml-cart` as a developer dependency using the Phase 3.3 command below. Train the tree in Node.js, export versioned JSON, and evaluate it in TypeScript on the phone.
- [ ] Check input eligibility, bound the possible move by the two photo times, and link both supporting records. Display **Insufficient evidence** when the tree abstains or support is missing.

**Verify**

- [ ] Confirm the TypeScript evaluator returns the same results as the exported classifier on a test set. Run the supported and unsupported cases.
- [ ] On the phone, Sample Day should show one low-confidence inferred transition from 14:18 to 14:41 with both photo links. In a fixture with just one supporting photo, verify **Insufficient evidence**.
- [ ] Record the model version, training dataset size, and anything still unverified. Keep the spec's **2 Dec** validation target visible.

**Commit and push** — `feat: evaluate a trained transition model on-device`

**Phase gate:** Each claim communicates what supports it. All three conflict types and both inference outcomes have passing checks.

## Phase 4 — Verify the complete MVP

### 4.1 — Finish Sample Day

**Build**

- [ ] Connect **Try an example day** to the complete pipeline. Carry the **Sample data** label through the result and its details.
- [ ] Make the sample usable on first launch with the bundled model and photos.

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

**Commit and push** — `fix: verify and harden import recovery states`

### 4.3 — Verify M1–M9 in the preview APK

**Build**

- [ ] Fix any remaining failure against the nine Must-haves. Record test evidence and the preview build ID.
- [ ] Time a reconstruction from 100 already-normalized photos plus a day's calendar entries. Record photo import and model time separately.

**Verify**

- [ ] Run lint, TypeScript checks, and the full Jest suite. Walk through M1–M9 in the installed APK with real inputs and the labelled sample.
- [ ] Rehearse with airplane mode on and ensure all assets and the model are available. Record the actual results and compare the measured evidence timeline time to the proposed two-second target.

**Commit and push** — `test: verify LifeCache MVP on the preview APK`

**Phase gate:** All Must-haves pass on Android. Preserve this verified commit before starting signature work.

## Phase 5 — Signature interaction and polish

### 5.1 — Exclude, rebuild, and restore

**Build**

- [ ] Temporarily exclude a source by ID, run the same pipeline on the remaining records, and compare the results.
- [ ] Add Restore and a **What changed?** explanation. Keep the original evidence available for inspection.

**Verify**

- [ ] Exclude the sample market photo. The venue flag clears for the active records and the inferred move becomes **Insufficient evidence**.
- [ ] Restore the photo and confirm both results return. Repeat the cycle and check that the timeline does not lose its place or show stale changes.

**Commit and push** — `feat: show what changes when evidence is excluded`

### 5.2 — Polish the core screens and demo

**Build**

- [ ] Apply the chosen palette and consistent icons. Improve thumbnails, action feedback, and timeline readability.
- [ ] Add a short highlight to changed timeline rows and support a static highlight with Reduce Motion.
- [ ] If time allows, implement one useful extra from the spec or verify a second hand-labelled day. Keep enough time for the final APK and presentation.

**Verify**

- [ ] Run the full real and sample walkthrough again. Use the UI with large text and Reduce Motion to check that meaning and actions stay visible.
- [ ] Verify any extra on its own and recheck the core flow. For evaluation, report only recorded counts and describe the small test set.

**Commit and push** — `style: polish reconstruction and evidence review`

**Phase gate:** The signature feature and chosen polish pass on the phone, or the deferred items are recorded and the verified Phase 4 build is ready for release.

## Phase 6 — Package and submit

### 6.1 — Prepare the release candidate and documentation

**Build**

- [ ] Finish the README with the app purpose, install steps, source workflow, inference explanation, and disclosure of models, libraries, and bundled data.
- [ ] Check the version, package ID, sample assets, and `preview` profile. Complete the required PPT in the five-section order and add the App Development checklist from the portal.

**Verify**

- [ ] Run lint, type checks, and tests. Review the public repo contents and confirm the deck reflects what actually ships.
- [ ] Confirm the version and source commit you intend to build. Record the commit after pushing.

**Commit and push** — `docs: prepare LifeCache submission and release candidate`

### 6.2 — Build, install, and publish the final APK

**Build**

- [ ] Build the signed `preview` APK from the clean release candidate commit. Record its EAS build ID and source commit.
- [ ] After the device checks pass, attach the exact APK to a GitHub Release tagged at the tested source commit. Keep the EAS install link as a backup.

**Verify**

- [ ] Install the downloaded APK on the test phone and run the real import, labelled sample, and shipped signature interaction without Metro. Check airplane mode and first launch.
- [ ] Open the GitHub Release while signed out, download the file, and verify it matches the tested APK. Compare file hashes if you download it again.

**Commit and push** — Record the APK link and device verification in the repo. Suggested message `docs: record verified Android release`.

### 6.3 — Record the demo and submit

**Build**

- [ ] Record a short real import followed by Sample Day, evidence inspection, and the Exclude/Restore moment if it shipped.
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
| **`expo-image`** | Thumbnail, cover, and evidence image rendering. |
| **`@react-native-community/datetimepicker`** | Android's system date picker. |

Install these together before building the first development APK.

```powershell
.\node_modules\.bin\expo.cmd install expo-dev-client expo-calendar expo-image-picker expo-image @react-native-community/datetimepicker
```

### Phase 3.3 — Model training

Train with `ml-cart` during development. The app evaluates the exported JSON tree in TypeScript.

```powershell
npm.cmd install --save-dev ml-cart
```

### Optional installs after the core flow

- **History and saved thumbnails.** If History enters scope, run `.\node_modules\.bin\expo.cmd install expo-sqlite expo-file-system`.
- **More involved motion.** If the built-in animation falls short, use the template's Reanimated setup if present. Otherwise run `.\node_modules\.bin\expo.cmd install react-native-reanimated react-native-worklets`. [Expo Reanimated](https://docs.expo.dev/versions/v58.0.0/sdk/reanimated/)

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

On GitHub, create an **empty** repo named `lifecache`. Leave the README, license, and gitignore options unchecked. In the new app folder, replace `YOUR_USERNAME` with your GitHub username and run the following. If Expo didn't initialize Git, run `git init -b main` first. [GitHub remote setup](https://docs.github.com/en/get-started/git-basics/managing-remote-repositories)

```powershell
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/lifecache.git
```

### 3. Verify and make the first push

Finish the **Phase 1.1** checks. Review the files you’re about to commit, then push them. Sign in to GitHub if prompted.

```powershell
git add .
git commit -m "chore: scaffold LifeCache Android app"
git push -u origin main
```

Refresh GitHub and check that the commit and both docs are visible. EAS setup starts in **Phase 2.1**, when there’s a calendar import to test on the phone.
