# LifeCache

LifeCache is an Android app for reconstructing a day from selected photos and calendar entries. It builds a timeline on the phone and shows which records support each claim. It was built for [SNH-AD-05, Personal Experience Reconstruction Engine](https://snh.hiringspectov.com/tracks/app-dev/).

## Try the app

Install the signed Android APK when it is published to [GitHub Releases](https://github.com/udhay-sharma/lifecache/releases). The final APK and its device verification are pending.

1. Open **Try an example day** for the bundled **Saturday photo walk**, visibly labelled **Sample data**. It works offline.
2. To use your own sources, choose **New reconstruction**, pick a day, then tap **Calendar** and **Photos** to add the records you want. Permissions are requested when you choose a source.
3. Tap **Build timeline**. Open an item to inspect its sources and confidence. Use **Exclude from reconstruction** to rebuild without that source, then **Restore** to include it again.

In the example day, open **Market Square photo** to inspect the venue conflict. Excluding it leaves the possible move with insufficient evidence. Restoring it brings the move and its supporting records back.

## What the timeline shows

| Label | Meaning |
| --- | --- |
| **Scheduled** | The calendar records a planned event and its time. |
| **Direct evidence** | A selected photo can provide its recorded capture time and location, where available. |
| **AI guess** | A low-confidence possible move between two eligible photos. Item Details shows the time bounds and links to both observations. |
| **Conflict** | Records disagree, such as an overlapping calendar commitment or a photo at a different confirmed place. |
| **Uncertain / Unassigned** | The available records support multiple matches or provide too little information to assign a photo. |

LifeCache preserves a photo’s recorded time. If its time zone is missing, it uses the phone’s zone for alignment and says so. You can correct the offset in Item Details.

## On-device architecture

**Android source APIs → TypeScript normalization, grouping, confidence, and conflicts → transition evaluation → session-backed timeline**

- **App:** React Native, Expo SDK 58, Expo Router, and TypeScript. The interface uses React Native Paper, Lucide, and React Native SVG. Reanimated, React Native Animated, and Expo Haptics provide UI feedback.
- **Inputs:** Expo Calendar reads entries for the selected day. The Android photo flow uses Expo Media Library to browse selected-date or recent photos and reads capture metadata when available. Expo Image displays the previews.
- **Local state:** React session state holds the current reconstruction, source selections, exclusions, and confirmed place labels. Expo FileSystem stores one privacy-intro marker. There is no server, database, account, or upload for reconstruction. **Settings → Delete local data** clears the session and app-owned image previews. Your original photos and calendar entries stay on your device.
- **Bundled data:** The example day and conflict examples are synthetic. Sample images, fixture records, and the model are included with the app.

## Inference and validation

The app gates candidate moves using deterministic checks, including recorded times and distinct confirmed places. Eligible pairs go to an on-device decision tree using elapsed time, distance when available, and the number of confirmed calendar-place matches. It can leave a gap as **Insufficient evidence**.

Decision tree **v1.0.0** was trained on a small hand-labelled set of **24 synthetic examples** using `ml-cart` in Node.js. An exported JSON model is evaluated in TypeScript on the phone. It matched **8 of 8 held-out synthetic labels**. The separate Sample Day outing was also kept out of training. Accuracy on real events remains unmeasured.

## Run from source

From the LifeCache repo in PowerShell, with Node.js, npm, and a compatible LifeCache development build installed on your phone:

```powershell
npm.cmd ci
npm.cmd start -- --dev-client
```

Connect the development build to Metro. For a standalone Android APK, the EAS **submission** profile builds an internal-distribution APK without the preview verification buttons. See the [Expo APK guide](https://docs.expo.dev/build-reference/apk/).

```powershell
npm.cmd run lint
npm.cmd run typecheck
npm.cmd test -- --runInBand
node scripts/train-transition-model.cjs --check
```

[Product spec](docs/SPEC.md) · [Build plan](docs/BUILD_PLAN.md) · [Technical decisions](docs/DECISIONS.md) · [Presentation](docs/LifeCache-SNH-AD-05.pptx)
