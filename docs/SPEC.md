# LifeCache Specification

## Product Requirements Document

**Project:** LifeCache (SNH-AD-05), Android hackathon prototype  
**Status:** Product, architecture, UI, and submission spec for build planning

### Problem and target user

When people try to remember what happened during a past event, the clues are scattered across records. A calendar holds the plan, while photos capture moments from the day. Piecing those records together takes time, and some details remain uncertain.

The first version is for Android users who want to reconstruct a past event from photos and calendar entries already on their phone. LifeCache shows what was scheduled, what the records directly support, what it inferred, and where the available information differs.

### Main user flow

1. **Home.** Start a new reconstruction or try the labelled sample day.
2. **New reconstruction.** Pick a day, add calendar entries, and select a batch of photos. The batch can include photos from different events. Review the source counts and tap **Build timeline**.
3. **Building and timeline.** LifeCache aligns times, groups related records, and shows the results. Keep unclear associations visible and leave unrelated records unassigned.
4. **Item details.** Tap any item to inspect its source records, confidence reason, and relevant uncertainty. For a flagged item, both records are visible.
5. **Evidence review.** The signature Should-have lets the user temporarily exclude or restore a source and see which conclusions changed.

### Labels and evidence

| Label | Meaning |
| --- | --- |
| **Scheduled** | The calendar recorded a plan, such as a start time or venue. |
| **Evidence** | A source directly records an observation, such as a photo's capture timestamp. |
| **Inferred** | LifeCache suggests a missing step, with a confidence reason and links to the supporting records. |
| **Uncertain** | The available records leave a timestamp, claim, or event association ambiguous. |
| **Insufficient evidence** | A gap remains open because too few usable records support an inference. |
| **Scheduling conflict** | Two timed calendar commitments overlap. The flag describes the plans. |
| **Differs from schedule** | An observation appears to differ from a comparable scheduled time or place. |
| **Possible evidence conflict** | Comparable observations appear incompatible. Both records remain visible. |
| **Unassigned** | A record has no supported event match and is still inspectable. |
| **Excluded** | The user temporarily left this source out of the reconstruction. |
| **User confirmed** | The user explicitly confirmed the suggested step. The confirmation has its own provenance. |
| **Sample data** | The reconstruction uses the built-in sample records. |

A photo's raw coordinates, a calendar's venue text, and a user-provided place name retain their separate origins. Show coordinates in details when available and the place name is unknown. Time-based reconstruction remains available when location is missing.

### Must-haves and acceptance criteria

| ID | Requirement | Acceptance criterion | Official output |
| --- | --- | --- | --- |
| M1 | On-device photo and calendar ingestion | With a selected day and permission granted, the user can import original photos and calendar entries. Each record preserves the relevant metadata and a way to inspect its source. | Multimodal data ingestion |
| M2 | Time alignment | Records with comparable times appear in chronological order. Given a photo with a capture time and no offset, the app preserves the recorded time, uses the phone's time zone for alignment, labels it **Assumed time zone**, and lowers confidence in the aligned time and claims that depend on it. When the user changes the zone in Item Details, the app realigns the photo, recomputes affected claims, and updates the reason. | Temporal event alignment |
| M3 | Event clustering | Given one photo within a single timed event, one outside all timed events, and one within two overlapping events with no reliable place match, the app shows them as a tentative match, **Unassigned**, and **Uncertain**, respectively. | Event clustering |
| M4 | Explainable confidence | Opening an item shows **High**, **Medium**, or **Low** confidence and at least one reason tied to the specific claim. Every timeline item, including **Unassigned** items, shows a one-sentence reason, such as “No event overlaps this time”. A calendar entry shows evidence for the scheduled time. | Evidence confidence |
| M5 | Missing-event inference | Given two photos from the same outing with confirmed times and distinct locations at 14:18 and 14:41, and no record in between, the app shows one **Inferred** possible transition bounded by those times and linked to both photos. With only one supporting photo, the gap shows **Insufficient evidence**. | Missing-event inference |
| M6 | Contradiction handling | Given timed commitments that overlap for at least one minute, show **Scheduling conflict**. Given an associated photo from a confirmed place distinct from the scheduled venue, show **Differs from schedule**. For real data, this venue check requires a working GPS import path and reusable place labels that resolve both places. If either is unavailable, check **Differs from schedule** on Sample Day only and show **Scheduling conflict** in the real-data demo. Given two comparable observations that meet the conflict criterion in Architecture, show **Possible evidence conflict**. In each case, details show both records and explain the flag. If Phase 2.2c ships, given a photo with coordinates and an overlapping calendar event with venue text, confirming a suggestion under **Name this place** in Item Details saves both the place name and the venue alias under one place ID for the current session. | Contradiction handling |
| M7 | Timeline reconstruction | The user can open a reconstructed event for the chosen day, read it in order, and tap any item to inspect its source or inference details. The core flow runs offline with inputs already on the device. | Timeline reconstruction |
| M8 | Permission and import states | The app shows when it is loading, when a source is empty or access is denied, and when an import fails. The user can retry or review the records already available. | Supports ingestion and reconstruction |
| M9 | Try a sample day | In the installed APK, the user can open a clearly labelled sample day without granting photo or calendar access. Its fixed inputs include both source types, a duplicate, an unassigned record, a reproducible flag, and a gap with supporting evidence. Sample records pass through the same reconstruction logic as personal imports. | Supports verification of all seven outputs |

### Should-haves, in priority order

1. **Exclude, rebuild, and restore.** Scheduled in Phase 3.3 and required for the demo. Let the user temporarily exclude one record from its details. Rebuild on-device and explain any inference, confidence, or flag that changed. For a fixed configuration, results are a pure function of the active records. Restore removes the exclusion and requests the same computation, with results cached by the set of excluded IDs for the current inputs. **Given** both outing photos are active, **when** the user excludes the market photo, **then** the venue flag clears and the inferred move becomes **Insufficient evidence**. **When** the user restores the market photo, **then** both the flag and the inferred move return.
2. **Accuracy check on a hand-labelled test day.** Scheduled in Phase 5.2 if time allows. Set aside a different day and record the expected groups, ambiguous items, and conflicts before running it. Report actual counts and the size of the test set.
3. **Reusable place labels.** Scheduled in Phase 2.2c if the GPS test passes. Let the user name a place and reuse that name for nearby records in the same app session when the match is unambiguous.

### Can-haves

- Paste a relevant message excerpt and confirm its message time. Keep it labelled as user-provided evidence.
- On-device text recognition for a selected message screenshot.
- Saved reconstructions accessible from Home.
- Search by event title or date.
- A compact timeline summary with counts for evidence, inferences, flags, and unassigned records.
- **Phase 5.2 polish.** Add a short privacy intro before permission prompts, a Settings screen that plainly lists what the app reads and offers **Delete local data**, and a LifeCache app icon and splash screen.

### Non-goals for this build

- Accounts, cloud sync, server-side reconstruction, and cloud AI.
- iOS distribution, automatic SMS or chat-history access, continuous location tracking, and app-usage monitoring.

### Scope for the initial build

Build the complete photo-and-calendar flow and sample day using the core screens below. Give priority to reliable imports, readable evidence, and clear recovery states. Build Exclude/Restore in Phase 3.3 and include it in the demo. Add reusable place labels in Phase 2.2c if the GPS test passes. Consider Phase 5 polish after the core flow passes the Android APK checks. Saved reconstructions, History, and message excerpts stay outside this build.

### Demo success

On an installed Android APK, show a short real import and then reconstruct a labelled sample day. Open an item's sources and explain one inferred gap and one flagged issue. If the GPS path or reusable place labels are unavailable, show **Scheduling conflict** with real data and **Differs from schedule** on Sample Day. Show the required Exclude/Restore sequence with the market photo. Explain why excluding it clears the venue flag and leaves **Insufficient evidence** for the move, then restore it and show both results returning. Verify the flow in airplane mode with local inputs. A college presentation is one possible rehearsal scenario.

### Decisions for the initial build

- Choose the photo import path in Phase 2.2b by comparing `expo-image-picker` and `expo-media-library` on the installed Android build. Keep the picker if it reliably returns usable GPS. If only the media library does, use a date-filtered photo list. If neither does, use time-based reconstruction and overlapping calendar entries for the real-data **Scheduling conflict** demo. Keep the photo adapter swappable in one file.
- Start with rule-based inference behind the shared inference interface. Phase 3.5 has a three-hour time box.
- On 2 Dec, check the official AD-05 wording on the track page and record in `docs/DECISIONS.md` whether rule-based inference satisfies it. If rules alone do not satisfy it, Phase 3.5 becomes required. Otherwise, Phase 3.5 stays optional.
- Use the fixed **Saturday photo walk** case below as the labelled Sample Day.
- Keep the active session and confirmed place labels in memory. For a photo with capture time and no offset, preserve the recorded time, assume the phone's time zone, show **Assumed time zone**, and lower confidence in claims that depend on that alignment. Let the user change the zone in Item Details and recompute affected results.

[Official LifeCache challenge](https://snh.hiringspectov.com/tracks/app-dev/)

## Tech Stack

Use **Expo SDK 58, React Native, and TypeScript** for the Android app. Start from the SDK version used in the phone spike.

### App and UI

| Component | Choice and purpose |
| --- | --- |
| **Project setup** | Node.js 24 LTS, npm, and Git in a single Expo app repo. Commit `package-lock.json` and use `expo install` for SDK-compatible native dependencies. |
| **Navigation** | Expo Router with one stack for Home, New Reconstruction, and Timeline. Item Details uses Expo Router's native sheet presentation if a 15-minute Phase 1.2 test passes on the phone. Otherwise, it opens as a normal full-screen route. Use the existing stack with no new native library. Building is a temporary state in that flow. Settings is a screen added in Phase 5.2 if that polish ships. |
| **Layout and styling** | React Native `View`, `Text`, `Pressable`, and `StyleSheet`. Share theme values for colors, spacing, and type. Use `react-native-safe-area-context` around system bars. |
| **Ready-made components** | React Native Paper v5 for buttons, cards, chips, and feedback components. Apply the shared theme with `PaperProvider`. Compose timeline and evidence layouts with React Native primitives. |
| **Icons** | `lucide-react-native` with `react-native-svg` for Back, calendar, photos, and status icons. |
| **Date selector** | `@react-native-community/datetimepicker` for Android's native date picker. |
| **Images and lists** | `expo-image` for thumbnails, covers, and photo previews. Use React Native `FlatList` for the photo grid and timeline. |
| **Progress and motion** | React Native `ActivityIndicator` with the current stage label. Choose between React Native's built-in `Animated` and Reanimated right after scaffolding in Phase 1.1. Set up the chosen option before the first development build so the motion setup needs no second native build. Respect Reduce Motion. |
| **Haptics** | Install `expo-haptics` before the first development build. Tactile feedback remains optional polish. |

### Data and reconstruction

| Component | Choice and purpose |
| --- | --- |
| **Calendar import** | `expo-calendar`. Request access when the user adds calendar records. |
| **Photo import** | Compare `expo-image-picker` and `expo-media-library` in Phase 2.2b. Enable Android media-location access in the media-library config plugin for the test. Keep the two implementations behind a one-file photo adapter and select the path using the agreed GPS decision rule. |
| **Active session** | React Context with `useReducer` for the selected date, imported records, excluded IDs, loading state, and latest timeline across screens. |
| **Reconstruction** | Plain TypeScript modules for time alignment, grouping, confidence explanations, conflict checks, and evidence links. Real imports, Sample Day, and Exclude/Restore use the same pipeline. |
| **Sample Day** | Bundled fixture records and local photo assets. Load them through the sample adapter so the example is available offline. |
| **Missing-event inference** | Use deterministic rules on-device first. If the Phase 3.5 tree ships, train it with `ml-cart` in Node.js, export it as bundled JSON, and evaluate it in TypeScript through the same interface. [CART library and model export](https://mljs.github.io/decision-tree-cart/) |
| **Storage and backend** | Keep the active session and any confirmed place labels in memory in an account-free app that processes evidence on-device. Place labels can be reused during the current session and are cleared on app restart or by **Delete local data**. |

Expo SDK 58 documents a new media-library API and a legacy API. Choose one deliberately for the experiment and record the choice in `docs/DECISIONS.md`. [MediaLibrary](https://docs.expo.dev/versions/v58.0.0/sdk/media-library/) · [MediaLibrary (legacy)](https://docs.expo.dev/versions/v58.0.0/sdk/media-library-legacy/)

### Testing, builds, and distribution

- Use TypeScript checks, ESLint, and Jest with `jest-expo` for pipeline tests. Verify permissions, metadata, and the offline demo on a physical Android phone.
- Use EAS cloud builds with the `development` profile and `expo-dev-client` for iteration. Build the signed Android APK with the `preview` profile configured for internal distribution.
- Attach the verified APK to a GitHub Release and use its download link for submission. Keep the EAS install link as a backup. Test access while signed out, then install and open that exact APK on a phone. [Expo internal distribution](https://docs.expo.dev/build/internal-distribution/) · [GitHub Releases](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository)

## Architecture

### App structure

- **Android app.** Expo SDK 58, React Native, TypeScript, and Expo Router. Screens handle the date, import selection, timeline, and evidence details. Item Details is a route in the existing stack. Use Expo Router's native sheet presentation if the 15-minute Phase 1.2 phone test passes and the normal full-screen presentation otherwise. EAS builds the APK for a physical Android phone.
- **Source adapters.** Photo and calendar adapters handle permissions and format-specific reads. The sample adapter supplies labelled records in the same input format. All three feed the same reconstruction pipeline on-device.
- **Reconstruction.** Keep normalization, matching, confidence explanations, and conflict checks in TypeScript modules independent of the screens and Android permission APIs. Run missing-event inference behind a small interface that can return a suggestion with source IDs or an uncertain gap.
- **Session and storage.** Keep the current day, imported records, excluded IDs, and latest result in React Context with `useReducer`. If the GPS test passes, keep confirmed place labels in the same in-memory session so they can be reused during that session. Use stable evidence IDs so details and Restore can locate their sources.

```mermaid
flowchart TD
    A["Choose a day and sources"] --> B["Read photo and calendar records"]
    S["Try a sample day"] --> C["Normalize source records"]
    B --> C
    C --> D["Align times and group related records"]
    D --> E["Assess confidence, flag conflicts, and infer gaps"]
    E --> F["Timeline and item details"]
    F -->|Exclude or restore a record| G["Update the active record set"]
    G --> D
```

### Evidence model

| Record | What it stores |
| --- | --- |
| **Source record** | Stable ID, source type, source reference, original title or timestamp, raw venue text or coordinates when available, and permission or metadata gaps relevant to that record. |
| **Normalized time** | Point or interval, normalized time when it can be determined, source offset or the phone or user-selected zone applied for alignment, and a reason for any uncertainty. A photo with a missing offset retains its original recorded time and indicates when the phone's zone was assumed. |
| **Event group** | Title or label, time range, and IDs of the records associated with it. Unassigned and uncertain records remain inspectable. |
| **Timeline item** | Claim, time or range, label, confidence reason, and IDs of the records it depends on. A flag links to both sides. An inference links to its supporting evidence. |

These links form the experience graph. The timeline is the chronological view of that graph, and Item Details lets the user follow the links.

### Reconstruction behavior

1. **Read and normalize.** Use the photo path chosen in Phase 2.2b. The calendar adapter uses `expo-calendar`. Import each selection once. Preserve raw values and count known duplicates as one piece of evidence.
2. **Align time.** Query calendar entries that overlap the selected local day. Align timestamps using a known offset or a zone the user supplies. If a photo has a capture time with no offset or known zone, apply the phone's time zone at import, preserve the recorded time, show **Assumed time zone**, and lower confidence in the aligned time and dependent claims. A zone change in Item Details triggers realignment and reconstruction. Keep an uncertain photo time visible if its placement could affect the order or grouping.
3. **Group records.** Use the timed calendar windows and confirmed place matches defined below. Prefer a unique place match among overlapping candidates. Leave unresolved matches **Uncertain** and records with no supported match **Unassigned**. All-day entries provide context.
4. **Explain and flag.** Give each claim **High**, **Medium**, or **Low** confidence with a one-sentence reason, including unassigned records. Keep numeric confidence scoring internal and expose conflict measurements in details. Compare a calendar venue with a recorded location only if both resolve to known place IDs. Preserve raw venue text and coordinates separately from any user-confirmed place name.
5. **Infer a gap.** Check that the candidate has two active observations, comparable times, distinct known places, and a supported link to the same event. Start with deterministic rules behind the shared inference interface. If the trained tree ships, use that same interface to decide whether an eligible pair supports a possible transition. Bound the suggested step by the observations, cite both records, and label it **Inferred**. Show **Insufficient evidence** when a pair is ineligible or the selected method abstains.
6. **Exclude and restore.** Keep the imported records intact. Rebuild from the active set and compare the timeline with the previous result. Explain meaningful changes to groups, inferences, confidence, or flags. For fixed inputs and configuration, reconstruction is a pure function of the active records. Exclude and Restore request the same computation using the updated set of excluded IDs. Cache by that set within an input revision and invalidate the cache when inputs or reconstruction configuration change.

### Initial reconstruction rules

Keep these defaults in one reconstruction configuration file once the app is scaffolded. These are starting values for the sample and test cases. Check them on the separate hand-labelled day if the Phase 5.2 accuracy check runs.

| Rule | Initial behavior |
| --- | --- |
| **Calendar match** | A comparable photo time is a candidate when it falls in the timed event's start-inclusive, end-exclusive interval. Zero minutes of padding is a tunable starting value. On the hand-labelled day, check the boundary case where a photo taken one minute after an event ends is **Unassigned** if no other event matches. A single time-only match stays tentative. |
| **Duplicates** | Merge repeats of the same stable source record ID or photos with identical content hashes if available. When a stable ID and content hash are unavailable, flag a possible duplicate only when the capture times differ by at most 2 seconds and both the dimensions and file sizes are identical. Keep both records until identity or identical content is established. |
| **Place match** | Compare known place IDs, using confirmed aliases to map venue text. If GPS is usable, a user-confirmed place can start with a 75 m matching radius and can be reused in the current session. Multiple matches or uncertain coordinates leave the place unresolved. |
| **Conflict** | Flag timed calendar commitments with at least 1 minute of overlap. For **Possible evidence conflict**, compare observations from the same device only when both have reliable times and coordinates and a positive elapsed time. Subtract a 100 m position-error margin from the measured distance, with a minimum adjusted distance of zero. Divide by elapsed time and flag when the implied speed exceeds 200 km/h. The margin and speed threshold are tunable starting values. Expose distance, elapsed time, the margin, and the implied speed in details. |
| **Transition candidate** | Pass eligible observations in the same event to the selected inference method when they are 5–60 minutes apart and have distinct confirmed locations. If the method supports the transition, keep it within the recorded time bounds. Leave the gap open if a source is missing or the observations conflict. |
| **Confidence** | **High** means a source directly records the claim, such as the calendar's scheduled start. **Medium** means compatible source details support a match. **Low** means the support is indirect or limited, such as a time-only match or a suggested transition. Lower confidence when the claim relies on an assumed time zone. |

### Inference model

The first implementation uses deterministic rules behind the shared inference interface. It returns either an **Inferred** possible transition linked to both supporting records or **Insufficient evidence**. The following model work applies when Phase 3.5 runs, with a three-hour time box. The official wording check determines whether Phase 3.5 is required.

- **Inputs.** Elapsed minutes, distance when known, and the strength of the link between each observation and its event. Represent unknown features explicitly. The model sees distances and timing rather than sample names or record IDs.
- **Output.** A shallow classification tree chooses **Possible transition** or **Insufficient evidence** from the features. The app renders the typed result with the original source links and a **Low** confidence explanation for a suggested move. The explanation describes evidence support, with no exact route or departure time.
- **Training.** Train outside the app on hand-labelled cases that include both supported transitions and eligible but weak cases. Record the labels, feature order, and model version so training can be reproduced. Export the tree with `ml-cart`, and test that its TypeScript evaluator agrees with the exported classifier.
- **Acceptance.** Hold out Sample Day and a separate test case from training. In the installed APK, verify the two-photo inference, the one-photo abstention, and offline operation. Report the data size and actual results from any completed evaluation. Treat the training cases as labelled examples of evidence support.

### Checks to run early

| Check | What to verify |
| --- | --- |
| **Photo import and GPS** | In Phase 2.2b, compare `expo-image-picker` and `expo-media-library` on the installed APK with the same geotagged original, a photo without a geotag, and a photo received through a messaging app. Grant the media-library path media-location access and choose **Allow all** for the comparison. Record pass/fail for capture time, offset, and coordinates in `docs/DECISIONS.md` without including personal metadata. Use time-based grouping for records without usable GPS. |
| **Inference** | Verify the rules in Phase 3.4 on the supported and unsupported cases, including Exclude/Restore. If Phase 3.5 runs, repeat the cases with the tree and verify its evaluator within the time box. Keep the timeline usable whenever the inference step abstains. |
| **Place matching and confidence** | Keep time, distance, and evidence criteria in one configuration. Check the starting thresholds on a separate hand-labelled day if the Phase 5.2 accuracy check runs. Add reusable place labels in Phase 2.2c only if the GPS test passes. |
| **Persistence** | Check one complete in-memory session. If place labels are enabled, check reuse during the session and clearing on app restart. If Settings ships, check clearing via **Delete local data**. |

## Screens and UI

Use the supplied Home, New reconstruction, and Building reference as the visual starting point. Keep the warm neutral background, white cards, near-black primary action, large headings, and generous spacing. This design extends that reference with the timeline and evidence details.

Screen reference images are stored in `docs/design/`. [Home, New reconstruction, and Building reference](design/reconstruction-reference.png)

| View | What users see | Behavior to verify |
| --- | --- | --- |
| **Home** | The LifeCache name, a short explanation, a prominent **New reconstruction** action, and a quieter **Try an example day** card labelled **Sample data**. Show **Processed on this device** once. | Opening Home leaves permission prompts until the user chooses a source. The example runs with the bundled inputs and opens its labelled timeline. |
| **New reconstruction** | A date selector, a calendar card with the number of entries, a photo card with real thumbnails and a selection count, and **Build timeline** at the bottom. | Source cards show whether access is needed, loading, empty, denied, or ready. Users can edit their selection before building. Keep **Build timeline** enabled. If tapped before a date and at least one usable record are ready, explain what is missing. If only one source is available, explain which source is missing and let users inspect the available records. |
| **Building your timeline** | A loading state with the current stage, such as **Aligning times**, **Grouping events**, or **Checking differences and inferring gaps**. Completed stages can have a checkmark. | Show this state only while work is running. Go straight to the timeline when ready. Use stage labels or an indeterminate indicator when an overall percentage is unknown. On failure, offer retry with the same inputs. Back returns to the selection and an earlier build result cannot reopen it later. |
| **Timeline** | The chosen date and grouped events. Each time-ordered row has a timestamp, a short title, a text label such as **Scheduled**, **Evidence**, or **Inferred**, and a one-sentence reason. Show flags inline and give unassigned records a small section. Use a thumbnail where it identifies the source and an optional cover photo if one is useful. | Every row opens details. The sample remains visibly labelled. An empty or partial result explains what data was usable and offers a way back to the inputs. |
| **Item details** | The claim, status badge, a short **Why?** explanation, original sources, and confidence, shown in the native sheet if the 15-minute Phase 1.2 phone test passes or on a normal full-screen route otherwise. A flagged item shows both records. An inference shows its supporting records and confidence. A photo with an assumed zone offers a zone correction. If Phase 2.2c ships, a photo with coordinates offers **Name this place** with one-tap suggestions from overlapping calendar events' venue text. Confirming a suggestion sets the place name and its calendar venue alias together for the current session. | Returning from Item Details takes the user back to the same place in the timeline. Preserve that position during Exclude/Restore and show **What changed?** next to the affected rows. |
| **Settings (Phase 5.2)** | A plain list of what the selected import paths read, plus **View privacy intro** and **Delete local data**. | Clearing local data resets the active session, session-only place labels, and app-owned temporary previews and cached results. The original Android photos and calendar entries remain accessible, and Sample Day still opens. |

### Visual design

| Element | Starting design |
| --- | --- |
| **Direction** | Calm, private, and trustworthy, with warm neutrals. Extend the supplied Home, New reconstruction, and Building screens. Start with the light theme and defer the dark theme. |
| **Theme** | Keep all colors, spacing, and typography in `theme.ts`. Build the React Native Paper theme from that file with roundness 14 and keep custom status colors in adjacent tokens so palette changes require no component edits. |
| **Components** | Use flat or outlined Paper cards with zero Material elevation. Hand-build `TimelineRow`, `Badge`, `SourceCard`, and `Banner` with React Native primitives. |
| **Type** | System font, sizes 28, 20, 16, 14, and 12, with weights 400 and 500. |
| **Spacing and shape** | Spacing scale of 4, 8, 12, 16, 24, and 32. Card radius 14, pill-shaped badges, and touch targets of at least 48 dp. |
| **Background and surface** | Background `#F7F6F3`. Card surface `#FFFFFF`. Border `#E4E2DC`. |
| **Text and primary action** | Primary text `#15171A` and secondary text `#6B6F76`. Primary button background `#15171A` with text `#FFFFFF`. |
| **Scheduled** | Badge text `#3F4650` on `#ECEEF1`. Hollow node with a solid `#8A8F98` outline. |
| **Evidence** | Badge text `#14583A` on `#E3F3EA`. Solid line and filled node in `#1F7A4D`. |
| **Inferred** | Badge text `#43359A` on `#ECE9FB`. Dashed node outline and dashed line segment in `#5B4BC4`. |
| **Differs from schedule / Scheduling conflict** | Badge text `#7A4C00` on `#FBEFD5`. Amber filled node `#B26A00`. |
| **Possible evidence conflict** | Badge text `#7A1F18` on `#FBE9E7`. Red filled node `#B3261E`. |
| **Insufficient evidence / Excluded / Sample data** | Badge text `#3F4650` on `#ECEEF1`. Use a gray dashed node and line for **Insufficient evidence** and **Excluded**, and dim excluded rows while keeping their text readable. |

- Give every status a text label and use node shapes and line styles to convey certainty alongside color. Treat the palette as tunable. Before release, check that every badge's text reaches at least 4.5:1 contrast against its background, including on dimmed rows.
- In Item Details, show the claim, badge, one sentence under **Why this is flagged** for flags or **Why?** for other items, the original source cards, and a **High**, **Medium**, or **Low** confidence meter with its reason. Show **Exclude from reconstruction** as the single reconstruction action for a source that can be excluded. If its time zone was assumed, provide the zone correction alongside the recorded time.
- After exclusion, show a banner such as **Rebuilt without 1 photo**. List what changed and offer **Restore**. In Phase 5.1, add a short changed-row highlight and use a static highlight under Reduce Motion.
- Keep **Build timeline** enabled. An early tap explains what the user needs to add or select.
- Keep motion brief, around 150–300 ms. Tie it to the appearance of results, press feedback, the native sheet spring when the sheet is enabled, or the changed-row highlight. Respect Reduce Motion.

### Visual and interaction details

- **Make the first action clear.** Give **New reconstruction** stronger emphasis than the example card. Use real sample artwork where useful and omit a top-bar icon until it has an action.
- **Replace placeholder squares with one icon set.** Use Lucide icons for Back, date, calendar, photos, and completed stages. Give icon-only buttons accessible labels.
- **Use status text that helps the user act.** Show **3 entries found** or **4 photos selected** when ready. Use **Grant access** or **Open Settings** when there is a permission action. Keep the action bar above Android system controls and let content scroll on smaller screens.
- **Show real feedback.** Use image placeholders with the same dimensions as the thumbnails. Give the Build button immediate pressed or loading feedback. Keep **Building** tied to the work underway and report elapsed time only when it is measured.
- **Keep motion focused.** Start with standard stack transitions and a gentle thumbnail fade. The signature polish is a brief highlight on timeline rows changed by Exclude/Restore, paired with a text explanation. Keep the explanation and static highlight available with Reduce Motion.
- **Use plain language on screen.** Keep raw IDs, debug labels, and developer wording out of the UI. Format times like **10:21** and show places by name when known.
- **Optional Phase 5 polish.** Fade in timeline rows with a short stagger and draw the vertical line downward. Slide in the **Rebuilt without 1 photo** banner and reverse the slide on **Restore**. Show a skeleton shimmer while importing thumbnails. Tick off Building stages in order as each finishes. If `expo-haptics` is installed, use light haptics on **Build timeline**, **Exclude**, and **Restore**. With Reduce Motion on, omit these animations and haptics, show static placeholders and stage checkmarks, and use a static changed-row highlight.
- **Keep the UI accessible.** Use at least 48 dp touch targets, readable contrast, and text alongside colored badges. Check that larger Android text sizes wrap without hiding actions. [Android accessibility guidance](https://developer.android.com/guide/topics/ui/accessibility/apps)

Use one Expo Router stack for the initial flow, with Building as a transient state of the reconstruction flow. Defer tabs and drawers. If Phase 5.2 ships, add Settings to the same stack and show a short privacy intro before any source permission prompt. Use React Native Paper for shared controls, `StyleSheet` and safe areas for layout, `expo-image` for thumbnails, and `FlatList` for longer lists. Choose the motion library in Phase 1.1 before the first development build. See [library install commands](BUILD_PLAN.md#libraries-and-install-commands).

## Demo Flow

### What the judge sees

| Step | Action | Visible result |
| --- | --- | --- |
| 1. Real import | Spend 20–30 seconds in the signed Android preview APK picking a day, importing original photos and a calendar entry, and opening one source from the result. | The judge sees the app read real records and present their provenance. |
| 2. Sample reconstruction | Tap **Try a sample day** and show the **Saturday photo walk** reconstruction. | The **Sample data** label is visible. LifeCache groups the relevant inputs and leaves an unrelated photo unassigned. |
| 3. Inspect | Open the venue mismatch and then the inferred move. | The calendar scheduled Station Square until 14:45. A sample photo records Market Square at 14:41. The inference suggests a possible move between the 14:18 Station Square photo and the 14:41 market photo. Details show the records and what they support. |
| 4. Challenge | Tap **Exclude from reconstruction** on the market photo. | The venue mismatch is no longer flagged in the active timeline. The possible move becomes **Insufficient evidence**. **What changed?** identifies the affected items and the record they depended on. |
| 5. Restore | Tap **Restore**. | The original venue flag and inferred move return. |

### What to prepare and verify

- Bundle the fixed sample below, including its prepared metadata and local photo assets. Keep it visibly labelled **Sample data**.
- Rehearse one real import through Android photos and calendar. Use overlapping calendar commitments for the real **Scheduling conflict** example and the labelled sample for venue comparison, inference, and exclusion.
- Run the demo in the final `preview` APK with airplane mode on. Verify the selected inference method and sample data are available on first launch. If the tree ships, check that its model is bundled.
- If the Phase 5.2 accuracy check runs, record actual grouping, uncertain-item, and conflict results on a separate hand-labelled day. Use those counts in the demo or submission notes if the check is complete.
- Open the APK, repo, and demo video links as a viewer before submission.

### Fixed sample day

**Saturday photo walk** uses prepared records for **21 Nov 2026**, with times in **IST (UTC+05:30)**. Use sample coordinates of `12.9716, 77.5946` for Station Square and `12.9797, 77.5946` for Market Square, about 900 m apart. Give the two outing photos their explicit sample place IDs so the demo works independently of the phone picker's GPS behavior.

| Input | Recorded details | Expected result |
| --- | --- | --- |
| Calendar plan | Photo walk, 14:00–14:45, Station Square | **Scheduled** event and grouping anchor |
| Station photo | 14:18, Station Square | **Evidence** supporting the anchor |
| Market photo | 14:41, Market Square | Associated by time with the walk, with **Differs from schedule** |
| Earlier photo | 12:10, place unknown | **Unassigned** |
| Repeat of the station photo | Second selection of the same source photo | Count the station photo once |

With both outing photos active, expect one low-confidence **Inferred** possible transition from 14:18 to 14:41. Excluding the market photo removes its venue flag from the active timeline and changes the inference to **Insufficient evidence**. Restoring it brings back both results.

Verify **Possible evidence conflict** separately with two sample observations from the same camera, 3 km apart and 30 seconds apart, with known times and coordinates. The implied speed is about 360 km/h before the position-error margin and 348 km/h after subtracting 100 m. Verify **Scheduling conflict** separately with two timed calendar entries that overlap by 10 minutes.

## Edge Cases

| Case | Expected handling |
| --- | --- |
| Photo with no capture time or offset | Keep a photo with no capture time inspectable and show that the time is missing. When capture time is present but the offset is missing, use the phone's time zone, show **Assumed time zone**, lower confidence in the aligned time and dependent claims, and allow zone correction in Item Details. |
| Photo near midnight or in another time zone | Use the known, assumed, or user-selected zone for ordering and recompute after a zone correction. Include calendar events that overlap the selected day even when they start before midnight. |
| Duplicate or burst photos | Count verified copies once. Preserve distinct shots with similar metadata. |
| All-day or recurring calendar entry | Keep all-day entries as context. Use each timed occurrence's actual start and end. |
| Missing location or overlapping events | Keep time-based grouping available. Show competing matches as uncertain when location cannot distinguish them. |
| Selected-photo access or media-location access denied | Use the photos the user can access. Continue with available timestamps and show location as unavailable. |
| Empty day or partial import failure | Show the current state and retain successfully imported records for review or retry. |
| User backs out during reconstruction | Return to the selected day and sources. Ignore any completion from the abandoned run. |
| Only supporting record excluded | Rebuild and mark the affected gap **Insufficient evidence** when the remaining records cannot support it. |
| Large photo batch or restart | Keep import progress visible. Validate the timing target below. On app restart, start a fresh session and make Sample Day available. |

## Testing and Performance

- Use Jest with `jest-expo` to test normalization, grouping decisions, duplicate handling, confidence reasons, each conflict type, inference output validation, and the exclude/restore result. Run the fixed sample inputs through the same pipeline in tests and in the APK.
- Test on a physical Android phone for denied permissions, original photo metadata, local sample playback, and airplane-mode reconstruction. Use the preview APK for the release checklist.
- Walk through the first launch, a real import, the permission-denied path, the sample day, and the return from item details. Check layout with larger text and motion reduced.
- **Proposed performance target.** From 100 already-normalized photo records and one day's calendar entries, aim to show the evidence timeline within 2 seconds on the test phone's preview APK. Measure photo import and inference separately. Measure model load separately if the tree ships. Report the actual timings and device.

## Privacy and Permissions

- Ask for photo or calendar access when the user chooses to add that source. Explain optional photo-location access in the import flow and support denied or limited access. Show a scrollable privacy intro before Home on first launch. **Get started** and **Skip** save a device-local seen marker. **View privacy intro** in Settings reopens it.
- Process personal data on-device. Keep the active reconstruction and any confirmed place labels in memory for the current session. If Settings ships, list what the app reads and offer **Delete local data**. Clear the current reconstruction, confirmed place labels, and app-owned temporary previews and cached results. Leave Android's original photos and calendar entries available. Keep the intro-seen marker when deleting local reconstruction data.
- Clearly label sample records. Excluding a source changes its participation in the current reconstruction.
- The repo is public. Commit only synthetic or EXIF-stripped sample images. Before every push, check the diff for personal photos, calendar data, and location details.

## Submission Checklist

- [ ] Attach the signed Android preview APK to a GitHub Release and keep the EAS install link as a backup. Verify the release download while signed out and install that exact APK.
- [ ] Record a demo video showing the real import, labelled sample, and Exclude/Restore.
- [ ] Draft the PPT in the portal's five-section order and start the portal's App Development checklist in Phase 4. Complete both for submission.
- [ ] Provide an accessible source repo, README, and architecture overview.
- [ ] Disclose the inference method, any models, significant third-party technology, and sample or evaluation data used. If the tree ships, say “trained on a small hand-labelled set” in both the README and deck, and include the model version and dataset size.
- [ ] Verify the seven **Official output** names in M1–M7 against the track page.
- [ ] Confirm the official submission fields and test each link as a viewer.

### Required PPT format

Follow the submission portal's five-section order, then add its **App Development checklist**. Describe the version that actually ships and use measured results for any performance or accuracy claim.

| Section | What to include for LifeCache |
| --- | --- |
| **01 Basic Information** | Full name as registered, track **App Development**, Project ID from the submission portal, and title **LifeCache**. |
| **02 Problem & Context** | The problem of reconstructing an event from scattered records, the target users, and why it matters. Map the project to **SNH-AD-05 — LifeCache: Personal Experience Reconstruction Engine**. |
| **03 Solution Overview** | A workflow diagram from photo and calendar inputs to the timeline, key frameworks and inference technology actually used, and what was built during the hackathon. |
| **04 App Development** | Show the mobile flow from **LifeCache → Android photo and calendar APIs → on-device reconstruction → session state**. Explain the key mobile functions and the local, account-free architecture. |
| **05 Impact & Demo Summary** | Explain the value of reconstructing a day and seeing why each conclusion was made. Show the real import, the labelled sample, and the Exclude/Restore before-and-after. Point out the change judges should notice. |

**App Development checklist.** Platform, framework, backend and APIs, database, authentication, device capabilities and APIs, architecture, and deployment/build details. State the actual Android, Expo/React Native, and EAS setup. Identify which data stays in session state, and describe any model used. Use the App Development checklist from the portal.

## Parking Lot

- Existing voice notes with trustworthy capture times.
- Additional document imports and export.
- **Confirm or reject an inference.** Record the user's response with its own provenance. A confirmed item displays **User confirmed**.

### After the hackathon

- Publish a privacy policy at a public link.
- Prepare store screenshots.
- Plan for the Google Play closed-test requirement for new personal developer accounts. [Play Console testing requirements](https://support.google.com/googleplay/android-developer/answer/14151465)

## Change Log

| Date | Change | Reason |
| --- | --- | --- |
| 2026-12-01 | Promoted the sample day to M9, made M5 testable, and put a real import first in the demo. | Make the APK easy to judge and still test the same fixed cases. |
| 2026-12-01 | Logged React state for the active session, with SQLite and retained thumbnails conditional on History. Moved pasted messages to Can-haves. | Keep local persistence and extra source work tied to build scope. |
| 2026-12-01 | Added the reference-led screens, progress and navigation behavior, and the required PPT format. | Make the core flow clear before adding extra screens and cover the portal's submission requirements. |
| 2026-12-01 | Added the component-by-component tech stack and APK distribution approach. | Record the agreed tools and distinguish the choices pending device validation or History scope. |
| 2026-12-01 | Chose the system photo picker, a trained on-device decision tree, and fixed Sample Day inputs. | Start the build with a narrow inference method and repeatable demo expectations. |
| 2026-12-02 | Synced the spec with the revised build plan. Made Exclude/Restore a demo requirement, adopted rules-first inference, scheduled the two-path GPS test, and scoped reusable place labels to the current session. Added time-zone correction, duplicate and speed-conflict rules, timeline explanations, visual design, privacy polish, and submission checks. | Make the core reconstruction behavior testable and align the demo and optional polish with the build schedule. |
| 2026-12-02 | Added the Item Details presentation fallback and session-only place naming, dated the AD-05 check that determines whether Phase 3.5 is required, and clarified haptics scope. | Keep the native UI and inference work tied to the phone test and the challenge wording. |
| 2026-12-02 | Specified Paper styling and custom components, moved the motion choice to Phase 1.1, added UI copy rules and optional motion polish, linked the screen reference, and listed post-hackathon work. | Keep the MVP and the later polish clear before the first Android build. |
| 2026-12-07 | Recorded Phase 5 delivery of Mocha dark and Teal light, System / Light / Dark in Settings, four equal labelled navigation items, confirmation haptics, and Delete local data. Removed dark mode and haptics from deferred work. | Align the release scope with the implemented app. |
| 2026-12-08 | Added the first-launch privacy intro and the Settings entry to reopen it. | Keep the privacy explanation available before source access. |
| 2026-12-08 | Added the Route launcher icon, adaptive and themed icon layers, and light and dark native splash assets. | Match the LifeCache mark at launch and dismiss the splash when the first screen is laid out. |
