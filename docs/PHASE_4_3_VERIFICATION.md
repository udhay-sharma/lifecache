# Phase 4.3 Android verification

Preview build [a5051133-93ec-4989-9cfd-453b92525a13](https://expo.dev/accounts/udhay_sharma/projects/lifecache/builds/a5051133-93ec-4989-9cfd-453b92525a13) includes Phase 4.2 at `852dd90` plus the Phase 4.3 changes. Local lint and TypeScript exited with code 0. Jest ran 54 tests in 12 suites with zero failures. The bundled v1.0.0 model reproduced 8 of 8 held-out synthetic labels.

| Requirement | Handset observation to record | Current preview |
| --- | --- | --- |
| M1 Import | Read a real calendar event and original photo. Inspect both records. | One real calendar entry and two selected photo thumbnails shown. The owner confirmed the calendar details and original photo open. |
| M2 Time alignment | With an offset-free photo inside a calendar appointment, apply a different capture offset that moves the instant outside it. Inspect the updated association and reason, then restore the phone zone. | Before correction, the 00:24 photo tentatively matched the calendar entry using the phone time zone. After applying UTC+00:00, Item Details preserved the original 00:24 capture time, explained the selected offset, and reported no overlapping timed calendar entry. After restoring the phone time zone, the timeline again showed 00:24 as a tentative match under the 00:00–01:00 calendar entry. The corrected timeline clock was not captured in the screenshots. |
| M3 Grouping | Check Sample Day's tentative and unassigned photos, and the unlabelled photo between two possible events in the conflict example. | Real timeline shows a tentative match at 00:24 and an unassigned photo at 20:54. The owner confirmed the sample grouping and ambiguous association. |
| M4 Confidence | Open a plan and a photo. Check the reason and confidence for each claim. | The owner confirmed the confidence explanations in the preview. |
| M5 Gap inference | Inspect the 14:18–14:41 suggestion and both source photos. Exclude Market Square, inspect Insufficient evidence, and restore. | Real timeline shows Insufficient evidence with one photo in the event. The owner confirmed the sample inference, both photo links, and Exclude/Restore. |
| M6 Contradictions | Inspect both sources of the market venue flag, the overlapping commitments, and the same-camera conflict. Confirm a suggested calendar venue on a real geotagged photo. | The owner confirmed the venue flag, scheduling conflict, and possible evidence conflict and their supporting links. |
| M7 Timeline | Build from real records, open items and return. Repeat the sample flow offline. | Real timeline rendered with the scheduled calendar entry and photo evidence. The owner confirmed detail navigation and the offline sample. |
| M8 Recovery | Try an empty day, denied calendar permission, and cancelled photo selection. Keep usable selections and retry. | The owner confirmed the empty-day, denied-calendar, and cancelled-selection recovery flows. |
| M9 Sample | Launch offline with calendar and photo permissions denied. Check sample badges, images, scheduled event, one repeated photo counted once, and the earlier unassigned photo. | The owner confirmed the labelled sample opens offline with permissions denied and shows the bundled photos and expected results. |

## Timing record

Use a fresh launch for the first measurement. **Time a 100-photo example** starts after preparing the inputs and measures navigation through the first layout of the reconstructed timeline. Each run has 100 synthetic photo records and 10 calendar entries. Inference time is included in the timeline measurement. Model load measures the bundled JSON module read during startup. Real import duration measures selected asset metadata reads after confirming the selection and excludes time spent browsing. Use fresh selections when timing import.

| Measurement | Phone result |
| --- | --- |
| Device and Android version | Pending |
| Time to first timeline layout (target under 2,000 ms) | 694.4 ms, below target |
| Inference within this run | 5.95 ms |
| Bundled JSON model load | 0.04 ms |
| Photo selection read and number of newly selected real photos | 28.2 ms with two photos selected. Number newly read in this selection is unconfirmed. |
