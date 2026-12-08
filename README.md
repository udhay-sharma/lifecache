# LifeCache

**Rebuild a past day from the photos and calendar already on your phone, entirely on-device.**

LifeCache is an Android app that aligns calendar entries and photos on a timeline, explains how confident it is in each claim, flags where the records disagree, suggests missing steps, and lets you exclude any source to see what changes.

Reconstruction works offline. Photos and calendar entries are processed on your phone and never uploaded.

---

## Download the app

[Download the LifeCache v1.0.0 Android APK](https://github.com/udhay-sharma/lifecache/releases/tag/v1.0.0)

[Watch the demo](https://youtu.be/LgETAhgpQdk?si=ypVg3EleuNsx70iP)

**Install in 3 steps**

1. Open the release page on your Android phone and download the APK under **Assets**.
2. Open the APK and install it. If Android asks, allow installation from your browser or file manager.
3. Open **LifeCache**. No account or internet connection is needed to use it.

**Try it in 30 seconds.** Tap **Try an example day**, then open **Market Square photo**, marked **Differs from schedule**. Tap **Exclude from reconstruction**. The flag clears and the suggested move becomes **Insufficient evidence**. Tap **Restore photo** to bring both back.

---

## The problem

When you try to remember what happened on a past day, the clues are scattered. The calendar holds the plan, and photos hold moments from the day. Piecing them together takes time, and some details stay uncertain.

LifeCache reads those records on your phone and shows four things separately: what was **scheduled**, what the records **directly support**, what it **inferred**, and where the information **differs**.

## What it does

**Main flow:** Home, then New reconstruction (pick a day, add calendar entries, select photos), then Build timeline, then Timeline, then Item details.

Timeline labels distinguish scheduled plans, direct evidence, AI-generated inferences, and disagreements without relying on colour.

| Label                              | Meaning                                                                                           |
| ---------------------------------- | ------------------------------------------------------------------------------------------------- |
| **Scheduled**                      | The calendar recorded a plan, such as a start time or venue.                                      |
| **Direct evidence**                | A source directly records an observation, such as a photo's capture time.                         |
| **AI guess**                       | LifeCache suggests a missing step, with a confidence reason and links to both supporting records. |
| **Uncertain**                      | The records leave a time, claim or event association ambiguous.                                   |
| **Insufficient evidence**          | A gap stays open because too little usable evidence supports an inference.                        |
| **Scheduling conflict**            | Two timed calendar entries overlap.                                                               |
| **Differs from schedule**          | An observation appears to differ from a comparable scheduled place or time.                       |
| **Possible evidence conflict**     | Two comparable observations appear physically incompatible. Both stay visible.                    |
| **Unassigned**                     | A record has no supported event match but is still inspectable.                                   |
| **Excluded**                       | You temporarily left this source out of the reconstruction.                                       |
| **Sample data**                    | The reconstruction uses the built-in sample records.                                              |

**Signature feature: Exclude and Restore.** Open a photo or calendar entry from the Timeline and tap **Exclude from reconstruction**. LifeCache rebuilds from the remaining records and shows what changed, such as a cleared conflict or a move that lost its supporting evidence. The restore button adds the source back and rebuilds again.

**Also included:** a labelled **Sample Day** that works offline with no permissions, light and dark themes (System / Light / Dark), a short privacy intro before any permission prompt, and a Settings screen that lists what the app reads and offers **Delete local data**.

### Core capabilities

| Capability                | Where it lives in the app                                                 |
| ------------------------- | ------------------------------------------------------------------------- |
| Multimodal data ingestion | Calendar and photo import with preserved metadata and openable sources    |
| Temporal event alignment  | Chronological timeline, time-zone handling and correction in Item details |
| Event clustering          | Tentative matches, Uncertain, and Unassigned groups                       |
| Evidence confidence       | High / Medium / Low with a one-sentence reason on every item              |
| Missing-event inference   | AI guess for a possible move, or Insufficient evidence                    |
| Contradiction handling    | Three conflict types with both records shown                              |
| Timeline reconstruction   | Inspectable timeline that runs offline                                    |

---

## How it works

```mermaid
flowchart LR
  A[Calendar entries] --> N[Normalize records]
  B[Photos and metadata] --> N
  S[Sample Day fixtures] --> N
  N --> E[Active record set]
  E --> T[Align times]
  T --> G[Group into events]
  G --> C[Confidence, conflicts and inferred gaps]
  C --> L[Timeline and item details]
  L -- "Exclude or Restore" --> E
```

Real imports, the Sample Day and Exclude/Restore all go through the **same pipeline**, written as plain TypeScript modules that are independent of the screens and Android permission APIs.

### Reconstruction rules

These rules describe how LifeCache groups records, identifies conflicts, and checks whether it can suggest a move.

| Rule                       | Behaviour                                                                                                                                                                                                                       |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Calendar match             | A photo is a candidate when its time falls inside a timed event (start inclusive, end exclusive). A single time-only match stays tentative.                                                                                     |
| Duplicates                 | The same source record or identical content counts once. Distinct burst shots stay distinct.                                                                                                                                    |
| Place match                | Venue text and photo coordinates are compared only when both resolve to known places. Unresolved places are never flagged.                                                                                                      |
| Scheduling conflict        | Timed calendar entries that overlap by at least 1 minute.                                                                                                                                                                       |
| Possible evidence conflict | Two observations with reliable times and coordinates. After subtracting a 100 m position-error margin, an implied speed above 200 km/h is flagged.                                                                              |
| Transition candidate       | Two observations in the same event, 5 to 60 minutes apart, with distinct confirmed locations.                                                                                                                                   |
| Confidence                 | **High**: a source directly records the claim. **Medium**: compatible details support a match. **Low**: support is indirect, such as a time-only match or a suggested transition.                                               |
| Time zones                 | A photo with a capture time but no offset keeps its recorded time, uses the phone's zone, shows **Time zone not recorded**, and gets lower confidence. Correcting the zone in Item details recomputes everything that depends on it. |

### Inference method

LifeCache checks whether two photos provide enough evidence to suggest a move. A small decision tree runs on the phone and helps decide whether to show an **AI guess** or **Insufficient evidence**. Each suggested move links to the two supporting photos.

The tree was trained on 24 hand-labelled cases and matched all 8 held-out labels. This check measures agreement with those labels. Run `node scripts/train-transition-model.cjs --check` to verify the bundled model and reproduce the check.

---

## Privacy

- Everything is processed on the phone. Nothing is uploaded and no internet connection is needed.
- Photo and calendar access is requested only when you choose that source. Denied or limited access is handled, and the app keeps working with what it can read.
- Reconstruction data lives in memory and starts fresh on every app launch. A small local marker remembers whether you have seen the privacy intro.
- **Settings → Delete local data** clears the current reconstruction, session-only place labels and any temporary previews or cached results the app owns. Your original photos and calendar entries are never touched.
- The Sample Day never asks for any permission.

## Tech stack

| Area           | Choice                                                                                               |
| -------------- | ---------------------------------------------------------------------------------------------------- |
| App            | Expo SDK 58, React Native, TypeScript, Expo Router                                                   |
| UI             | React Native Paper v5, hand-built timeline components, `lucide-react-native` with `react-native-svg` |
| Calendar       | `expo-calendar`                                                                                      |
| Photos         | `expo-media-library` and `expo-image-picker`          |
| Images         | `expo-image`                                                                                         |
| Dates          | `@react-native-community/datetimepicker`                                                             |
| Feedback       | `expo-haptics`, React Native `Animated` (respects Reduce Motion)                                     |
| State          | React Context with `useReducer` for in-memory reconstruction state                                                      |
| Reconstruction | TypeScript rules with a bundled decision tree trained using `ml-cart`                               |
| Tests          | Jest with `jest-expo`, ESLint, `tsc --noEmit`                                                        |
| Builds         | EAS Build (development, preview, and submission profiles)                                  |

The installed app needs no backend, account, or cloud service.

## Run from source

Requirements: Node.js 24 LTS, npm, Git, an Android phone, and an [EAS](https://docs.expo.dev/build/introduction/) account to build the development client.

```bash
git clone https://github.com/udhay-sharma/lifecache.git
cd lifecache
npm ci

npm run lint
npm run typecheck
npm test -- --runInBand
```

To run on a device, build a development client once and start Metro:

```bash
eas build --platform android --profile development
npx expo start --dev-client
```

To build the submission APK with the developer verification control hidden:

```bash
eas build --platform android --profile submission
```

On Windows PowerShell, use `npm.cmd` in place of `npm`.

## Testing and verification

- Latest checks passed: lint, typecheck, and all **12 Jest suites (54 tests)**.
- Jest tests cover time normalization, grouping, duplicate handling, confidence reasons, each conflict type, inference output and the Exclude/Restore result, using the fixed sample inputs.
- Device checks were run on a physical Android phone (Samsung Galaxy A35) with the preview APK, including airplane mode, the permission-denied paths, the Sample Day and a real import.

## Sample data and disclosure

- The **Sample Day** ("Saturday photo walk", 21 Nov 2026) is fully synthetic: prepared calendar and photo records with fixed times and places, plus bundled sample artwork. No personal photos, calendar data or location details are committed to this public repo.
- Sample records go through the same reconstruction pipeline as real imports and are always labelled **Sample data**.
- **Model:** one on-device decision tree for possible moves. **Training and evaluation:** hand-labelled cases in [transition-cases.json](scripts/transition-cases.json), with 24 training cases and 8 held-out cases. **Cloud inference services:** none.
- Significant third-party technology is limited to the open-source libraries listed above.

## Author

Built by Udhay Sharma. [GitHub](https://github.com/udhay-sharma)
