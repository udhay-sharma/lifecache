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
| M2 | Time alignment | Records with comparable times appear in chronological order. A photo with capture time but no offset retains its recorded time and shows that its time zone is unknown or user-confirmed. | Temporal event alignment |
| M3 | Event clustering | Given one photo within a single timed event, one outside all timed events, and one within two overlapping events with no reliable place match, the app shows them as a tentative match, **Unassigned**, and **Uncertain**, respectively. | Event clustering |
| M4 | Explainable confidence | Opening an item shows **High**, **Medium**, or **Low** confidence and at least one reason tied to the specific claim. A calendar entry shows evidence for the scheduled time. | Evidence confidence |
| M5 | Missing-event inference | Given two photos from the same outing with confirmed times and distinct locations at 14:18 and 14:41, and no record in between, the app shows one **Inferred** possible transition bounded by those times and linked to both photos. With only one supporting photo, the gap shows **Insufficient evidence**. | Missing-event inference |
| M6 | Contradiction handling | Given timed commitments that overlap for at least one minute, show **Scheduling conflict**. Given an associated photo from a confirmed place distinct from the scheduled venue, show **Differs from schedule**. Given two comparable observations that meet the conflict criterion in Architecture, show **Possible evidence conflict**. In each case, details show both records and explain the flag. | Contradiction handling |
| M7 | Timeline reconstruction | The user can open a reconstructed event for the chosen day, read it in order, and tap any item to inspect its source or inference details. The core flow runs offline with inputs already on the device. | Timeline reconstruction |
| M8 | Permission and import states | The app shows when it is loading, when a source is empty or access is denied, and when an import fails. The user can retry or review the records already available. | Supports ingestion and reconstruction |
| M9 | Try a sample day | In the installed APK, the user can open a clearly labelled sample day without granting photo or calendar access. Its fixed inputs include both source types, a duplicate, an unassigned record, a reproducible flag, and a gap with supporting evidence. Sample records pass through the same reconstruction logic as personal imports. | Supports verification of all seven outputs |

### Should-haves, in priority order

1. **Exclude, rebuild, and restore.** Let the user temporarily exclude one record from its details. Rebuild on-device and highlight any inference, confidence, or flag that changed, with a short reason. Restoring the record returns the previous result for the same inputs.
2. **Accuracy check on a hand-labelled test day.** Set aside a different day and record the expected groups, ambiguous items, and conflicts before running it. Report actual counts and the size of the test set.
3. **Confirm or reject an inference.** Record the user's response with its own provenance. A confirmed item displays **User confirmed**.
4. **Reusable place labels.** If the phone test verifies usable GPS, let the user name a place and reuse that name for nearby records when the match is unambiguous.

### Can-haves

- Paste a relevant message excerpt and confirm its message time. Keep it labelled as user-provided evidence.
- On-device text recognition for a selected message screenshot.
- Saved reconstructions accessible from Home.
- Search by event title or date.
- A compact timeline summary with counts for evidence, inferences, flags, and unassigned records.
- A delete-local-data action if reconstructions are saved.

### Non-goals for this build

- Accounts, cloud sync, server-side reconstruction, and cloud AI.
- iOS distribution, automatic SMS or chat-history access, continuous location tracking, and app-usage monitoring.

### Scope for the initial build

Build the complete photo-and-calendar flow and sample day using the core screens below. Give priority to reliable imports, readable evidence, and clear recovery states. After that flow works in the Android APK, prioritize Exclude/Restore. Consider additional screens or polish where they improve a specific part of the experience. Saving timelines and a History destination are optional.

### Demo success

On an installed Android APK, show a short real import and then reconstruct a labelled sample day. Open an item's sources and explain one inferred gap and one flagged issue. For the signature interaction, exclude a record that affects an inference or flag, show what changed, and restore it. Verify the flow in airplane mode with local inputs. A college presentation is one possible rehearsal scenario.

### Decisions for the initial build

- Use `expo-image-picker` for selected photos. Build the core around capture timestamps and treat photo GPS as optional. Use a real scheduling conflict or a clearly labelled sample venue mismatch in the demo.
- Use a small trained decision tree on-device to decide whether the records support a possible transition. Train it separately from the demo and verify M5 in the installed APK.
- Use the fixed **Saturday photo walk** case below as the labelled Sample Day.
- Keep the active session in memory. Preserve a photo's recorded time when its time zone is unknown. Compare it with calendar times once its zone is known or confirmed by the user. History remains a later scope choice.

[Official LifeCache challenge](https://snh.hiringspectov.com/tracks/app-dev/)

## Tech Stack

Use **Expo SDK 58, React Native, and TypeScript** for the Android app. Start from the SDK version already tested in the phone spike.

### App and UI

| Component | Choice and purpose |
| --- | --- |
| **Project setup** | Node.js 24 LTS, npm, and Git in a single Expo app repo. Commit `package-lock.json` and use `expo install` for SDK-compatible native dependencies. |
| **Navigation** | Expo Router with one stack for Home, New Reconstruction, Timeline, and Item Details. Building is a temporary state in that flow. |
| **Layout and styling** | React Native `View`, `Text`, `Pressable`, and `StyleSheet`. Share theme values for colors, spacing, and type. Use `react-native-safe-area-context` around system bars. |
| **Ready-made components** | React Native Paper v5 for buttons, cards, chips, and feedback components. Apply the shared theme with `PaperProvider`. Compose timeline and evidence layouts with React Native primitives. |
| **Icons** | `lucide-react-native` with `react-native-svg` for Back, calendar, photos, and status icons. |
| **Date selector** | `@react-native-community/datetimepicker` for Android's native date picker. |
| **Images and lists** | `expo-image` for thumbnails, covers, and photo previews. Use React Native `FlatList` for the photo grid and timeline. |
| **Progress and motion** | React Native `ActivityIndicator` with the current stage label. Use `Animated` for the Exclude/Restore highlight, or use Reanimated if the template already provides it and it suits that interaction. Respect Reduce Motion. |

### Data and reconstruction

| Component | Choice and purpose |
| --- | --- |
| **Calendar import** | `expo-calendar`, verified on the spike phone. Request access when the user adds calendar records. |
| **Photo import** | Use `expo-image-picker` for user-selected photos. The spike verified capture time. Use GPS when the picker provides usable coordinates. |
| **Active session** | React Context with `useReducer` for the selected date, imported records, excluded IDs, loading state, and latest timeline across screens. |
| **Reconstruction** | Plain TypeScript modules for time alignment, grouping, confidence explanations, conflict checks, and evidence links. Real imports, Sample Day, and Exclude/Restore use the same pipeline. |
| **Sample Day** | Bundled fixture records and local photo assets. Load them through the sample adapter so the example is available offline. |
| **Missing-event inference** | Train a small decision tree with `ml-cart` in Node.js and export the learned tree as bundled JSON. Evaluate the tree on the phone in TypeScript. [CART library and model export](https://mljs.github.io/decision-tree-cart/) |
| **Storage and backend** | Keep the active session in memory in an account-free app that processes evidence on-device. If History ships, use `expo-sqlite` for saved reconstructions and `expo-file-system` for the thumbnails that need to survive a restart. |

### Testing, builds, and distribution

- Use TypeScript checks, ESLint, and Jest with `jest-expo` for pipeline tests. Verify permissions, metadata, and the offline demo on a physical Android phone.
- Use EAS cloud builds with the `development` profile and `expo-dev-client` for iteration. Build the signed Android APK with the `preview` profile configured for internal distribution.
- Attach the verified APK to a GitHub Release and use its download link for submission. Keep the EAS install link as a backup. Test access while signed out, then install and open that exact APK on a phone. [Expo internal distribution](https://docs.expo.dev/build/internal-distribution/) · [GitHub Releases](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository)

## Architecture

### App structure

- **Android app.** Expo SDK 58, React Native, TypeScript, and Expo Router. Screens handle the date, import selection, timeline, and evidence details. EAS builds the APK for a physical Android phone.
- **Source adapters.** Photo and calendar adapters handle permissions and format-specific reads. The sample adapter supplies labelled records in the same input format. All three feed the same reconstruction pipeline on-device.
- **Reconstruction.** Keep normalization, matching, confidence explanations, and conflict checks in TypeScript modules independent of the screens and Android permission APIs. Run missing-event inference behind a small interface that can return a suggestion with source IDs or an uncertain gap.
- **Session and storage.** Keep the current day, imported records, excluded IDs, and latest result in React Context with `useReducer`. If History enters scope, use SQLite for saved reconstructions and evidence links, and copy retained thumbnails to app storage so reopening a saved item can display its preview after a restart. Use stable evidence IDs so details and Restore can locate their sources.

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
| **Normalized time** | Point or interval, known offset or zone when available, normalized time when it can be determined, and a reason for any uncertainty. A photo with a missing offset retains its original recorded time. |
| **Event group** | Title or label, time range, and IDs of the records associated with it. Unassigned and uncertain records remain inspectable. |
| **Timeline item** | Claim, time or range, label, confidence reason, and IDs of the records it depends on. A flag links to both sides. An inference links to its supporting evidence. |

These links form the experience graph. The timeline is the chronological view of that graph, and Item Details lets the user follow the links.

### Reconstruction behavior

1. **Read and normalize.** The photo adapter starts with `expo-image-picker`; the calendar adapter uses `expo-calendar`. Import each selection once. Preserve raw values and count known duplicates as one piece of evidence.
2. **Align time.** Query calendar entries that overlap the selected local day. Align timestamps with known offsets or a user-confirmed zone. Keep an uncertain photo time visible if its placement could affect the order or grouping.
3. **Group records.** Use the timed calendar windows and confirmed place matches defined below. Prefer a unique place match among overlapping candidates. Leave unresolved matches **Uncertain** and records with no supported match **Unassigned**. All-day entries provide context.
4. **Explain and flag.** Give each claim **High**, **Medium**, or **Low** confidence with a reason. Keep numeric thresholds internal. Compare a calendar venue with a recorded location only if both resolve to known place IDs. Preserve raw venue text and coordinates separately from any user-confirmed place name.
5. **Infer a gap.** Check that the candidate has two active observations, comparable times, distinct known places, and a supported link to the same event. The trained tree decides whether an eligible pair supports a possible transition. Bound the suggested step by the observations, cite both records, and label it **Inferred**. Show **Insufficient evidence** when a pair is ineligible or the tree abstains.
6. **Exclude and restore.** Keep the imported records intact. Rebuild from the active set and compare the timeline with the previous result. Highlight meaningful changes to groups, inferences, confidence, or flags. Use the same rebuild path for Exclude and Restore. Within a session, key reusable results by the import revision, excluded IDs, and reconstruction configuration, including the model version.

### Initial reconstruction rules

Keep these defaults in one reconstruction configuration file once the app is scaffolded. These are starting values for the sample and test cases. Validate them on a separate hand-labelled day before relying on them in the demo.

| Rule | Initial behavior |
| --- | --- |
| **Calendar match** | A comparable photo time is a candidate when it falls in the timed event's start-inclusive, end-exclusive interval. Start with zero minutes of padding. A single time-only match stays tentative. |
| **Duplicates** | Merge repeats of the same source record ID or photos with identical content hashes when available. A time difference of up to 2 seconds and identical dimensions can suggest a possible duplicate. Preserve both records until identity or identical content is established. |
| **Place match** | Compare known place IDs, using confirmed aliases to map venue text. If GPS is usable, a user-confirmed place can start with a 75 m matching radius. Multiple matches or uncertain coordinates leave the place unresolved. |
| **Conflict** | Flag timed calendar commitments with at least 1 minute of overlap. For photo evidence conflicts, flag comparable observations from the same device with reliable times and coordinates more than 2 km apart within 60 seconds. Treat it as a possible conflict and expose the measurements used. |
| **Transition candidate** | Pass eligible observations in the same event to the model when they are 5–60 minutes apart and have distinct confirmed locations. If the tree supports the transition, keep it within the recorded time bounds. Leave the gap open if a source is missing or the observations conflict. |
| **Confidence** | **High** means a source directly records the claim, such as the calendar's scheduled start. **Medium** means compatible source details support a match. **Low** means the support is indirect or limited, such as a time-only match or a suggested transition. |

### Inference model

- **Inputs.** Elapsed minutes, distance when known, and the strength of the link between each observation and its event. Represent unknown features explicitly. The model sees distances and timing rather than sample names or record IDs.
- **Output.** A shallow classification tree chooses **Possible transition** or **Insufficient evidence** from the features. The app renders the typed result with the original source links and a **Low** confidence explanation for a suggested move. The explanation describes evidence support, with no exact route or departure time.
- **Training.** Train outside the app on hand-labelled cases that include both supported transitions and eligible but weak cases. Record the labels, feature order, and model version so training can be reproduced. Export the tree with `ml-cart`, and test that its TypeScript evaluator agrees with the exported classifier.
- **Acceptance.** Hold out Sample Day and a separate test case from training. In the installed APK, verify the two-photo inference, the one-photo abstention, and offline operation. Report the data size and actual results from any completed evaluation. Treat the training cases as labelled examples of evidence support.

### Checks to run early

| Check | What to verify |
| --- | --- |
| **Photo import and GPS** | Check a geotagged original and a photo without a geotag through the final picker in an installed APK. Check capture time, offset, and coordinates separately. Use time-based grouping for records without usable GPS. A media-library import experiment can come later if needed. |
| **Inference** | Verify the trained model by 2 Dec on the supported and unsupported cases. Keep the timeline usable whenever the inference step abstains. |
| **Place matching and confidence** | Keep time, distance, and evidence criteria in one configuration. Check the starting thresholds on a separate hand-labelled day. Add reusable place labels only if they help the verified location flow. |
| **Persistence** | Prove one complete in-memory session. If History enters scope, verify saved evidence links and thumbnails after restart. |

## Screens and UI

Use the supplied Home, New reconstruction, and Building reference as the visual starting point. Keep the warm neutral background, white cards, near-black primary action, large headings, and generous spacing. This design extends that reference with the timeline and evidence details.

| View | What users see | Behavior to verify |
| --- | --- | --- |
| **Home** | The LifeCache name, a short explanation, a prominent **New reconstruction** action, and a quieter **Try an example day** card labelled **Sample data**. Show **Processed on this device** once. | Opening Home leaves permission prompts until the user chooses a source. The example runs with the bundled inputs and opens its labelled timeline. |
| **New reconstruction** | A date selector, a calendar card with the number of entries, a photo card with real thumbnails and a selection count, and **Build timeline** at the bottom. | Source cards show whether access is needed, loading, empty, denied, or ready. Users can edit their selection before building. Enable **Build timeline** when a date and at least one usable record are ready. If only one source is available, explain which source is missing and let users inspect the available records. |
| **Building your timeline** | A loading state with the current stage, such as **Aligning times**, **Grouping events**, or **Checking differences and inferring gaps**. Completed stages can have a checkmark. | Show this state only while work is running. Go straight to the timeline when ready. Use stage labels or an indeterminate indicator when an overall percentage is unknown. On failure, offer retry with the same inputs. Back returns to the selection and an earlier build result cannot reopen it later. |
| **Timeline** | The chosen date and grouped events. Each time-ordered row has a timestamp, a short title, and a text label such as **Scheduled**, **Evidence**, or **Inferred**. Show flags inline and give unassigned records a small section. Use a thumbnail where it identifies the source and an optional cover photo if one is useful. | Every row opens details. The sample remains visibly labelled. An empty or partial result explains what data was usable and offers a way back to the inputs. |
| **Item details** | The original photo or calendar entry, its recorded time, and a short **Why?** explanation. A flagged item shows both records. An inference shows its supporting records and confidence. | Back returns to the same place in the timeline. When Exclude/Restore ships, preserve that position during a rebuild and show **What changed?** next to the affected rows. |

### Visual and interaction details

- **Make the first action clear.** Give **New reconstruction** stronger emphasis than the example card. Use real sample artwork where useful and omit a top-bar icon until it has an action.
- **Replace placeholder squares with one icon set.** Use Lucide icons for Back, date, calendar, photos, and completed stages. Give icon-only buttons accessible labels.
- **Use status text that helps the user act.** Show **3 entries found** or **4 photos selected** when ready. Use **Grant access** or **Open Settings** when there is a permission action. Keep the action bar above Android system controls and let content scroll on smaller screens.
- **Show real feedback.** Use image placeholders with the same dimensions as the thumbnails. Give the Build button immediate pressed or loading feedback. Keep **Building** tied to the work underway and report elapsed time only when it is measured.
- **Keep motion focused.** Start with standard stack transitions and a gentle thumbnail fade. The signature polish is a brief highlight on timeline rows changed by Exclude/Restore, paired with a text explanation. Keep the explanation and static highlight available with Reduce Motion.
- **Keep the UI accessible.** Use at least 48 dp touch targets, readable contrast, and text alongside colored badges. Check that larger Android text sizes wrap without hiding actions. [Android accessibility guidance](https://developer.android.com/guide/topics/ui/accessibility/apps)

Use one Expo Router stack for the initial flow, with Building as a transient state of the reconstruction flow. Defer tabs, drawers, and separate settings screens until there is a user task that needs them. Use React Native Paper for shared controls, `StyleSheet` and safe areas for layout, `expo-image` for thumbnails, and `FlatList` for longer lists. Add a dedicated animation library only when the interaction needs it or the Expo template already supplies it. See [library install commands](BUILD_PLAN.md#libraries-and-install-commands).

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
- Run the demo in the final `preview` APK with airplane mode on. Verify the model and sample data are bundled and available on first launch.
- On a separate hand-labelled day, record actual grouping, uncertain-item, and conflict results. Use those counts in the demo or submission notes if the check is complete.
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

Verify **Possible evidence conflict** separately with two sample observations from the same camera, 3 km apart and 30 seconds apart, with known times and coordinates. Verify **Scheduling conflict** separately with two timed calendar entries that overlap by 10 minutes.

## Edge Cases

| Case | Expected handling |
| --- | --- |
| Photo with no capture time or offset | Keep the photo inspectable. Show what is missing and flag uncertain placement when it affects the result. |
| Photo near midnight or in another time zone | Use the known or confirmed zone for ordering. Include calendar events that overlap the selected day even when they start before midnight. |
| Duplicate or burst photos | Count verified copies once. Preserve distinct shots with similar metadata. |
| All-day or recurring calendar entry | Keep all-day entries as context. Use each timed occurrence's actual start and end. |
| Missing location or overlapping events | Keep time-based grouping available. Show competing matches as uncertain when location cannot distinguish them. |
| Selected-photo access or media-location access denied | Use the photos the user can access. Continue with available timestamps and show location as unavailable. |
| Empty day or partial import failure | Show the current state and retain successfully imported records for review or retry. |
| User backs out during reconstruction | Return to the selected day and sources. Ignore any completion from the abandoned run. |
| Only supporting record excluded | Rebuild and mark the affected gap **Insufficient evidence** when the remaining records cannot support it. |
| Large photo batch or restart | Keep import progress visible. Validate the timing target below. If History ships, verify that saved metadata and thumbnails reopen after restart. If the original is inaccessible, show the stored preview and mark the original unavailable. |

## Testing and Performance

- Use Jest with `jest-expo` to test normalization, grouping decisions, duplicate handling, confidence reasons, each conflict type, inference output validation, and the exclude/restore result. Run the fixed sample inputs through the same pipeline in tests and in the APK.
- Test on a physical Android phone for denied permissions, original photo metadata, local sample playback, and airplane-mode reconstruction. Use the preview APK for the release checklist.
- Walk through the first launch, a real import, the permission-denied path, the sample day, and the return from item details. Check layout with larger text and motion reduced.
- **Proposed performance target.** From 100 already-normalized photo records and one day's calendar entries, aim to show the evidence timeline within 2 seconds on the test phone's preview APK. Measure photo import and any model load or inference separately. Report the actual timings and device.

## Privacy and Permissions

- Ask for photo or calendar access when the user chooses to add that source. Explain optional photo-location access in the import flow and support denied or limited access.
- Process personal data on-device. Keep the active reconstruction in memory. If History ships, explain what photo previews and records it retains on the device and offer deletion for app-owned saved data.
- Clearly label sample records. Excluding a source changes its participation in the current reconstruction.

## Submission Checklist

- [ ] Attach the signed Android preview APK to a GitHub Release and keep the EAS install link as a backup. Verify the release download while signed out and install that exact APK.
- [ ] Record a demo video showing the real import, labelled sample, and signature interaction if it ships.
- [ ] Prepare the PPT in the portal's five-section order and include the App Development checklist below.
- [ ] Provide an accessible source repo, README, and architecture overview.
- [ ] Disclose the inference method, any models, significant third-party technology, and sample or evaluation data used.
- [ ] Confirm the official submission fields and test each link as a viewer.

### Required PPT format

Follow the submission portal's five-section order, then add its **App Development checklist**. Describe the version that actually ships and use measured results for any performance or accuracy claim.

| Section | What to include for LifeCache |
| --- | --- |
| **01 Basic Information** | Full name as registered, track **App Development**, Project ID from the submission portal, and title **LifeCache**. |
| **02 Problem & Context** | The problem of reconstructing an event from scattered records, the target users, and why it matters. Map the project to **SNH-AD-05 — LifeCache: Personal Experience Reconstruction Engine**. |
| **03 Solution Overview** | A workflow diagram from photo and calendar inputs to the timeline, key frameworks and inference technology actually used, and what was built during the hackathon. |
| **04 App Development** | Show the mobile flow from **LifeCache → Android photo and calendar APIs → on-device reconstruction → session state or saved storage**. Explain the key mobile functions and the local, account-free architecture. Name SQLite only if saved storage ships. |
| **05 Impact & Demo Summary** | Explain the value of reconstructing a day and seeing why each conclusion was made. Show the real import, the labelled sample, and the Exclude/Restore before-and-after if it ships. Point out the change judges should notice. |

**App Development checklist.** Platform, framework, backend and APIs, database, authentication, device capabilities and APIs, architecture, and deployment/build details. State the actual Android, Expo/React Native, and EAS setup. Identify which data stays in session state or local storage, and describe any model used. Use the App Development checklist from the portal.

## Parking Lot

- Existing voice notes with trustworthy capture times.
- Additional document imports, export, dark mode, and haptics.

## Change Log

| Date | Change | Reason |
| --- | --- | --- |
| 2026-12-01 | Promoted the sample day to M9, made M5 testable, and put a real import first in the demo. | Make the APK easy to judge and still test the same fixed cases. |
| 2026-12-01 | Logged React state for the active session, with SQLite and retained thumbnails conditional on History. Moved pasted messages to Can-haves. | Keep local persistence and extra source work tied to build scope. |
| 2026-12-01 | Added the reference-led screens, progress and navigation behavior, and the required PPT format. | Make the core flow clear before adding extra screens and cover the portal's submission requirements. |
| 2026-12-01 | Added the component-by-component tech stack and APK distribution approach. | Record the agreed tools and distinguish the choices pending device validation or History scope. |
| 2026-12-01 | Chose the system photo picker, a trained on-device decision tree, and fixed Sample Day inputs. | Start the build with a verified photo import baseline, a narrow inference method, and repeatable demo expectations. |
